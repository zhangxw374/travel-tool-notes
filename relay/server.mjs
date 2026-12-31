// Railway-hosted CORS relay for the static travel planner.
// It forwards only text-chat routes to MintCN and keeps no API keys.
import http from 'node:http';

const UPSTREAM = process.env.RELAY_UPSTREAM || 'https://mintcn.macaron.xin';
const ALLOWED_ORIGINS = new Set(['https://zhangxw374.github.io']);
const ROUTES = new Map([
  ['/v1/chat/completions', 'POST'],
  ['/v1/messages', 'POST'],
  ['/v1/models', 'GET'],
]);
const MAX_BODY_BYTES = 1_000_000;
const PORT = Number(process.env.PORT) || 8080;
const MAX_SEARCH_QUERY_CHARS = 200;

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

function decodeHtml(value) {
  return String(value || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, number) => String.fromCodePoint(Number(number)))
    .replace(/&#x([0-9a-f]+);/gi, (_, number) => String.fromCodePoint(parseInt(number, 16)))
    .replace(/\s+/g, ' ')
    .trim();
}

function targetUrl(href) {
  try {
    const absolute = String(href || '').startsWith('//') ? `https:${href}` : String(href || '');
    const parsed = new URL(absolute);
    if (/(^|\.)duckduckgo\.com$/i.test(parsed.hostname) && parsed.pathname.startsWith('/l/')) {
      const target = parsed.searchParams.get('uddg');
      if (target) return target;
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

function parseDuckDuckGoLite(html) {
  const anchors = [...String(html || '').matchAll(/<a\b([^>]*class=['"]result-link['"][^>]*)>([\s\S]*?)<\/a>/gi)];
  const snippets = [...String(html || '').matchAll(/<td[^>]*class=['"]result-snippet['"][^>]*>([\s\S]*?)<\/td>/gi)]
    .map((match) => decodeHtml(match[1]));
  const results = [];
  const count = Math.min(anchors.length, snippets.length, 6);
  for (let index = 0; index < count; index += 1) {
    const attrs = anchors[index][1];
    const title = decodeHtml(anchors[index][2]);
    const href = attrs.match(/href=['"]([^'"]+)['"]/i)?.[1] || '';
    const url = targetUrl(href);
    if (!title || !url) continue;
    results.push({ title, url, snippet: snippets[index] || '' });
  }
  return results;
}

function searchSnippet(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, 320);
}

async function searchWikipedia(query) {
  const langs = /[\u3400-\u9fff]/.test(query) ? ['zh', 'en'] : ['en', 'zh'];
  for (const lang of langs) {
    try {
      const params = new URLSearchParams({
        action: 'query',
        generator: 'search',
        gsrsearch: query,
        gsrlimit: '5',
        prop: 'extracts|info',
        exintro: '1',
        explaintext: '1',
        inprop: 'url',
        format: 'json',
        origin: '*',
      });
      const response = await fetch(`https://${lang}.wikipedia.org/w/api.php?${params.toString()}`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; TravelToolNotes/1.0; +https://zhangxw374.github.io/travel-tool-notes/)',
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) continue;
      const data = await response.json();
      const pages = data?.query?.pages && typeof data.query.pages === 'object'
        ? Object.values(data.query.pages)
        : [];
      const results = pages
        .sort((left, right) => Number(left?.index || 0) - Number(right?.index || 0))
        .slice(0, 5)
        .map((page) => ({
          title: String(page?.title || ''),
          url: String(page?.fullurl || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(page?.title || '')}`),
          snippet: searchSnippet(page?.extract || ''),
        }))
        .filter((item) => item.title && item.url);
      if (results.length) return { source: `Wikipedia (${lang})`, results };
    } catch {
      // Try the next language / fall back to an upstream error.
    }
  }
  return null;
}

async function handleSearch(req, res, url, cors) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: { message: 'Method not allowed' } }, cors);
  const query = String(url.searchParams.get('q') || '').trim();
  if (!query) return sendJson(res, 400, { error: { message: 'Missing search query' } }, cors);
  if (query.length > MAX_SEARCH_QUERY_CHARS) {
    return sendJson(res, 400, { error: { message: 'Search query too long' } }, cors);
  }
  let source = 'DuckDuckGo Lite';
  let results = [];
  try {
    const upstream = await fetch(`https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(query)}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; TravelToolNotes/1.0; +https://zhangxw374.github.io/travel-tool-notes/)',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
    });
    if (upstream.ok) {
      const html = await upstream.text();
      results = parseDuckDuckGoLite(html);
    }
  } catch {
    results = [];
  }
  if (!results.length) {
    const fallback = await searchWikipedia(query);
    if (fallback) {
      source = fallback.source;
      results = fallback.results;
    }
  }
  if (!results.length) {
    return sendJson(res, 502, { error: { message: '联网搜索暂时不可用，可能被上游限制。' } }, cors);
  }
  return sendJson(res, 200, {
    ok: true,
    query,
    source,
    results,
  }, cors);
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
  if (url.pathname === '/api/search') return handleSearch(req, res, url, cors);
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

  const headers = { Accept: req.headers.accept || 'application/json' };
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
  const upstreamController = new AbortController();
  const abortUpstream = () => {
    if (!res.writableEnded) upstreamController.abort();
  };
  res.on('close', abortUpstream);
  try {
    upstream = await fetch(`${UPSTREAM}${url.pathname}`, {
      method: req.method,
      headers,
      body,
      redirect: 'manual',
      signal: upstreamController.signal,
    });
  } catch (error) {
    res.off('close', abortUpstream);
    if (error?.name === 'AbortError') return;
    return sendJson(res, 502, { error: { message: 'Could not reach MintCN through the relay', type: 'upstream_error' } }, cors);
  }

  const responseHeaders = {
    ...cors,
    'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Accel-Buffering': 'no',
  };
  const retryAfter = upstream.headers.get('retry-after');
  if (retryAfter) responseHeaders['Retry-After'] = retryAfter;
  res.writeHead(upstream.status, responseHeaders);
  res.flushHeaders?.();
  if (!upstream.body) {
    res.end();
    return;
  }
  try {
    for await (const chunk of upstream.body) {
      if (res.destroyed) break;
      if (!res.write(chunk)) {
        await new Promise((resolve) => {
          const resume = () => {
            res.off('drain', resume);
            res.off('close', resume);
            resolve();
          };
          res.once('drain', resume);
          res.once('close', resume);
        });
      }
    }
  } catch (error) {
    if (error?.name !== 'AbortError' && !res.destroyed) {
      // Headers are already sent, so the only safe signal is ending the body.
    }
  } finally {
    res.off('close', abortUpstream);
    if (!res.writableEnded) res.end();
  }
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
