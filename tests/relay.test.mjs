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

function postChunked(port, pathname, chunks, headers) {
  return new Promise((resolve, reject) => {
    let responseSeen = false;
    const request = http.request({
      host: '127.0.0.1',
      port,
      path: pathname,
      method: 'POST',
      headers,
      agent: false,
    }, (response) => {
      responseSeen = true;
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { body += chunk; });
      response.on('end', () => resolve({
        status: response.statusCode,
        headers: response.headers,
        body,
      }));
      response.on('error', reject);
      response.on('aborted', () => reject(new Error('response aborted')));
    });
    request.on('error', (error) => {
      if (!responseSeen) reject(error);
    });
    for (const chunk of chunks) request.write(chunk);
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

test('relay rate limits chat routes per socket and ignores rotated XFF by default', async (t) => {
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
    RELAY_TRUST_PROXY: '0',
  });
  const headers = {
    Origin: 'http://127.0.0.1:8787',
    Authorization: 'Bearer test-key',
  };
  const statuses = [];
  for (let index = 0; index < 3; index += 1) {
    const response = await fetch(`${relay.url}/v1/models`, {
      headers: { ...headers, 'x-forwarded-for': `203.0.113.${50 + index}` },
    });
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

test('relay accepts configured production origins and keeps localhost development origins', async (t) => {
  const relay = await startRelay(t, {
    RELAY_ALLOWED_ORIGINS: 'https://travel.example',
  });
  const preflight = (origin) => fetch(`${relay.url}/v1/chat/completions`, {
    method: 'OPTIONS',
    headers: {
      Origin: origin,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'authorization, content-type',
    },
  });

  const configured = await preflight('https://travel.example');
  assert.equal(configured.status, 204);
  assert.equal(configured.headers.get('access-control-allow-origin'), 'https://travel.example');

  const previousDefault = await preflight('https://zhangxw374.github.io');
  assert.equal(previousDefault.status, 403);
  await previousDefault.text();

  for (const origin of ['http://127.0.0.1:8787', 'http://localhost:8787']) {
    const local = await preflight(origin);
    assert.equal(local.status, 204);
    assert.equal(local.headers.get('access-control-allow-origin'), origin);
  }
});

test('relay uses configured trusted proxy hops and ignores caller-prepended XFF entries', async (t) => {
  let upstreamRequests = 0;
  const mock = await startMock((_request, response) => {
    upstreamRequests += 1;
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end('{"data":[]}');
  });
  t.after(() => mock.close());
  const relay = await startRelay(t, {
    RELAY_UPSTREAM: mock.url,
    RELAY_CHAT_RATE_LIMIT: '1',
    RELAY_RATE_WINDOW_MS: '60000',
    RELAY_TRUST_PROXY: '1',
  });
  const get = (forwarded) => fetch(`${relay.url}/v1/models`, {
    headers: {
      Origin: 'http://127.0.0.1:8787',
      Authorization: 'Bearer test-key',
      'x-forwarded-for': forwarded,
    },
  });

  const first = await get('198.51.100.10, 203.0.113.50');
  assert.equal(first.status, 200);
  const sameTrustedClient = await get('198.51.100.11, 203.0.113.50');
  assert.equal(sameTrustedClient.status, 429);
  await sameTrustedClient.text();
  const differentTrustedClient = await get('198.51.100.11, 203.0.113.51');
  assert.equal(differentTrustedClient.status, 200);
  assert.equal(upstreamRequests, 2);
});

test('relay rejects oversized chunked request bodies with HTTP 413', async (t) => {
  let upstreamRequests = 0;
  const mock = await startMock((_request, response) => {
    upstreamRequests += 1;
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end('{"ok":true}');
  });
  t.after(() => mock.close());
  const relay = await startRelay(t, {
    RELAY_UPSTREAM: mock.url,
    RELAY_MAX_BODY_BYTES: '1024',
  });
  const headers = {
    Origin: 'http://127.0.0.1:8787',
    Authorization: 'Bearer test-key',
    'Content-Type': 'application/json',
  };
  const oversized = await postChunked(relay.port, '/v1/chat/completions', [
    Buffer.alloc(600, 97),
    Buffer.alloc(600, 98),
  ], headers);
  assert.equal(oversized.status, 413);
  assert.equal(oversized.headers.connection, 'close');
  assert.match(oversized.body, /Request body too large/);
  assert.equal(upstreamRequests, 0);

  const small = await postChunked(relay.port, '/v1/chat/completions', [
    Buffer.from('{"model":"test"}'),
  ], headers);
  assert.equal(small.status, 200);
  assert.equal(upstreamRequests, 1);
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
