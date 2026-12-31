// Railway-hosted CORS relay for the static travel planner.
// It forwards only text-chat routes to MintCN and keeps no API keys.
import http from 'node:http';

const UPSTREAM = 'https://mintcn.macaron.xin';
const ALLOWED_ORIGINS = new Set(['https://zhangxw374.github.io']);
const ROUTES = new Map([
  ['/v1/chat/completions', 'POST'],
  ['/v1/messages', 'POST'],
  ['/v1/models', 'GET'],
]);
const MAX_BODY_BYTES = 1_000_000;
const PORT = Number(process.env.PORT) || 8080;

function isAllowedOrigin(origin) {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, x-api-key, anthropic-version, anthropic-dangerous-direct-browser-access',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

function sendJson(res, status, data, cors = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    ...cors,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://relay.local');
  const origin = req.headers.origin || '';
  const allowed = isAllowedOrigin(origin);
  const cors = allowed ? corsHeaders(origin) : {};

  if (req.method === 'GET' && url.pathname === '/health') {
    return sendJson(res, 200, { ok: true, service: 'travel-tool-notes-mintcn-relay', upstream: UPSTREAM }, cors);
  }

  if (req.method === 'OPTIONS') {
    if (!allowed) return sendJson(res, 403, { error: { message: 'Origin not allowed' } });
    res.writeHead(204, cors);
    res.end();
    return;
  }

  if (!allowed) return sendJson(res, 403, { error: { message: 'Origin not allowed' } });
  if (!ROUTES.has(url.pathname)) return sendJson(res, 404, { error: { message: 'Not found' } }, cors);
  if (req.method !== ROUTES.get(url.pathname)) {
    return sendJson(res, 405, { error: { message: 'Method not allowed' } }, cors);
  }

  const authorization = req.headers.authorization;
  const xApiKey = req.headers['x-api-key'];
  if (!authorization && !xApiKey) {
    return sendJson(res, 401, {
      code: 'API_KEY_REQUIRED',
      message: 'Provide your MintCN API key in the Authorization or x-api-key header.',
    }, cors);
  }

  const headers = { Accept: 'application/json' };
  if (authorization) headers.Authorization = authorization;
  if (xApiKey) headers['x-api-key'] = xApiKey;
  if (req.headers['anthropic-version']) headers['anthropic-version'] = req.headers['anthropic-version'];

  let body;
  if (req.method === 'POST') {
    const declaredLength = Number(req.headers['content-length'] || 0);
    if (declaredLength > MAX_BODY_BYTES) {
      return sendJson(res, 413, { error: { message: 'Request body too large' } }, cors);
    }
    const chunks = [];
    let total = 0;
    for await (const chunk of req) {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        req.destroy();
        return;
      }
      chunks.push(chunk);
    }
    body = Buffer.concat(chunks);
    headers['Content-Type'] = req.headers['content-type'] || 'application/json';
  }

  let upstream;
  try {
    upstream = await fetch(`${UPSTREAM}${url.pathname}`, {
      method: req.method,
      headers,
      body,
      redirect: 'manual',
    });
  } catch {
    return sendJson(res, 502, { error: { message: 'Could not reach MintCN through the relay', type: 'upstream_error' } }, cors);
  }

  const text = await upstream.text();
  const responseHeaders = {
    ...cors,
    'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(text),
  };
  const retryAfter = upstream.headers.get('retry-after');
  if (retryAfter) responseHeaders['Retry-After'] = retryAfter;
  res.writeHead(upstream.status, responseHeaders);
  res.end(text);
}

const server = http.createServer((req, res) => {
  handle(req, res).catch(() => {
    if (res.headersSent) {
      res.end();
      return;
    }
    sendJson(res, 500, { error: { message: 'Relay error' } });
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`MintCN relay listening on port ${PORT}`);
});
