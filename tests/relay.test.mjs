import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import test from 'node:test';

const root = path.resolve(import.meta.dirname, '..');

function startMock(handler) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(handler);
    server.on('clientError', (_error, socket) => socket.destroy());
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        server,
        url: `http://127.0.0.1:${address.port}`,
        close: () => new Promise((done) => {
          server.close(done);
          server.closeAllConnections?.();
        }),
      });
    });
    server.once('error', reject);
  });
}

function startRelay(t, env) {
  const child = spawn(process.execPath, ['relay/server.mjs'], {
    cwd: root,
    env: { ...process.env, PORT: '0', ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  t.after(async () => {
    if (child.exitCode !== null) return;
    child.kill('SIGTERM');
    await new Promise((resolve) => child.once('exit', resolve));
  });
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  return new Promise((resolve, reject) => {
    let stdout = '';
    const timer = setTimeout(() => reject(new Error(`relay did not start: ${stderr}`)), 5000);
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
      const match = stdout.match(/listening on port (\d+)/);
      if (!match) return;
      clearTimeout(timer);
      const port = Number(match[1]);
      resolve({ child, port, url: `http://127.0.0.1:${port}` });
    });
    child.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`relay exited before listening (${code}): ${stderr}`));
    });
  });
}

function getWithHost(port, pathname, host) {
  return new Promise((resolve, reject) => {
    const request = http.request({
      host: '127.0.0.1',
      port,
      path: pathname,
      method: 'GET',
      headers: { Host: host, Origin: 'https://zhangxw374.github.io' },
    }, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { body += chunk; });
      response.on('end', () => resolve({ status: response.statusCode, body }));
    });
    request.on('error', reject);
    request.end();
  });
}

test('relay rejects an unexpected Host and does not expose upstream in health', async (t) => {
  const queries = [];
  const mock = await startMock((request, response) => {
    queries.push(request.url);
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end('{"data":[]}');
  });
  t.after(() => mock.close());
  const relay = await startRelay(t, { RELAY_UPSTREAM: mock.url });

  const health = await fetch(`${relay.url}/health`, {
    headers: { Origin: 'https://zhangxw374.github.io' },
  });
  assert.equal(health.status, 200);
  const healthBody = await health.json();
  assert.equal(healthBody.ok, true);
  assert.equal('upstream' in healthBody, false);

  const forbidden = await getWithHost(relay.port, '/health', 'evil.example');
  assert.equal(forbidden.status, 403);
  assert.match(forbidden.body, /Host not allowed/);
  assert.deepEqual(queries, []);
});

test('relay rate limits chat routes per client before contacting upstream', async (t) => {
  let upstreamRequests = 0;
  const mock = await startMock((_request, response) => {
    upstreamRequests += 1;
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end('{"data":[]}');
  });
  t.after(() => mock.close());
  const relay = await startRelay(t, {
    RELAY_UPSTREAM: mock.url,
    RELAY_CHAT_RATE_LIMIT: '2',
    RELAY_RATE_WINDOW_MS: '60000',
  });
  const headers = {
    Origin: 'http://127.0.0.1:8787',
    Authorization: 'Bearer test-key',
    'x-forwarded-for': '203.0.113.50',
  };
  const statuses = [];
  for (let index = 0; index < 3; index += 1) {
    const response = await fetch(`${relay.url}/v1/models`, { headers });
    statuses.push(response.status);
    if (index === 2) {
      assert.equal(response.status, 429);
      assert.ok(Number(response.headers.get('retry-after')) >= 1);
      assert.match(await response.text(), /Too many requests/);
    }
  }
  assert.deepEqual(statuses, [200, 200, 429]);
  assert.equal(upstreamRequests, 2);
});

test('relay returns 504 when upstream headers do not arrive in time', async (t) => {
  const mock = await startMock((_request, response) => {
    setTimeout(() => {
      if (response.destroyed) return;
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end('{"data":[]}');
    }, 500);
  });
  t.after(() => mock.close());
  const relay = await startRelay(t, {
    RELAY_UPSTREAM: mock.url,
    RELAY_UPSTREAM_TIMEOUT_MS: '120',
  });
  const started = Date.now();
  const response = await fetch(`${relay.url}/v1/models`, {
    headers: {
      Origin: 'http://127.0.0.1:8787',
      Authorization: 'Bearer test-key',
    },
  });
  const body = await response.json();
  assert.equal(response.status, 504);
  assert.equal(body.error.type, 'upstream_timeout');
  assert.ok(Date.now() - started < 1000);
});
