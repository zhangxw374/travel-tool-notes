// Railway-hosted CORS relay for the static travel planner.
// It forwards chat routes to MintCN and proxies public search/weather/route lookups.
// It keeps no API keys.
import http from 'node:http';
import {
  clientAddress,
  createRateLimiter,
  isAllowedRelayHost,
  parseHostAllowlist,
  parseOriginAllowlist,
  parseTrustProxyHops,
} from './guard.mjs';

const UPSTREAM = process.env.RELAY_UPSTREAM || 'https://mintcn.macaron.xin';
const ALLOWED_ORIGINS = parseOriginAllowlist(process.env.RELAY_ALLOWED_ORIGINS, ['https://zhangxw374.github.io']);
const DEFAULT_ALLOWED_HOSTS = ['preview-1723e70eb5eef967.up.railway.app'];
const ALLOWED_HOSTS = parseHostAllowlist(process.env.RELAY_ALLOWED_HOSTS, DEFAULT_ALLOWED_HOSTS);
const ROUTES = new Map([
  ['/v1/chat/completions', 'POST'],
  ['/v1/messages', 'POST'],
  ['/v1/models', 'GET'],
]);
const MAX_BODY_BYTES = positiveInteger(process.env.RELAY_MAX_BODY_BYTES, 8_000_000);
const TRUST_PROXY_HOPS = parseTrustProxyHops(process.env.RELAY_TRUST_PROXY);
const requestedPort = Number(process.env.PORT);
const PORT = Number.isInteger(requestedPort) && requestedPort >= 0 && requestedPort <= 65535 ? requestedPort : 8080;
const UPSTREAM_TIMEOUT_MS = positiveInteger(process.env.RELAY_UPSTREAM_TIMEOUT_MS, 60000);
const RATE_WINDOW_MS = positiveInteger(process.env.RELAY_RATE_WINDOW_MS, 60000);
const PUBLIC_API_PATHS = new Set(['/api/search', '/api/weather', '/api/map/route']);
const GITHUB_API_PATHS = new Set(['/api/github/device/start', '/api/github/device/poll']);
const rateLimiters = {
  public: createRateLimiter({ limit: positiveInteger(process.env.RELAY_PUBLIC_RATE_LIMIT, 30), windowMs: RATE_WINDOW_MS }),
  github: createRateLimiter({ limit: positiveInteger(process.env.RELAY_GITHUB_RATE_LIMIT, 20), windowMs: RATE_WINDOW_MS }),
  chat: createRateLimiter({ limit: positiveInteger(process.env.RELAY_CHAT_RATE_LIMIT, 60), windowMs: RATE_WINDOW_MS }),
};
const MAX_SEARCH_QUERY_CHARS = 200;
const NOMINATIM_USER_AGENT = 'TravelToolNotes/1.0 (https://zhangxw374.github.io/travel-tool-notes/)';
const WEATHER_CACHE_TTL_MS = 10 * 60 * 1000;
const ROUTE_CACHE_TTL_MS = 20 * 60 * 1000;
const weatherCache = new Map();
const geocodeCache = new Map();
const routeCache = new Map();

function positiveInteger(value, fallback) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function rateLimitGroup(pathname) {
  if (PUBLIC_API_PATHS.has(pathname)) return 'public';
  if (GITHUB_API_PATHS.has(pathname)) return 'github';
  if (ROUTES.has(pathname)) return 'chat';
  return null;
}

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

function rejectOversizedRequest(req, res, cors) {
  const close = () => {
    if (req.destroyed) return;
    req.on('error', () => {});
    req.destroy();
  };
  res.once('finish', close);
  res.once('close', close);
  if (!res.headersSent) {
    sendJson(res, 413, { error: { message: 'Request body too large' } }, { ...cors, Connection: 'close' });
  }
}

function readRequestBody(req, res, cors, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    const cleanup = () => {
      req.off('data', onData);
      req.off('end', onEnd);
      req.off('error', onError);
      req.off('aborted', onAborted);
    };
    const onData = (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > maxBytes) {
        settled = true;
        req.pause();
        cleanup();
        rejectOversizedRequest(req, res, cors);
        resolve(null);
        return;
      }
      chunks.push(chunk);
    };
    const onEnd = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(Buffer.concat(chunks));
    };
    const onError = (error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };
    const onAborted = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('Request aborted'));
    };
    req.on('data', onData);
    req.on('end', onEnd);
    req.on('error', onError);
    req.on('aborted', onAborted);
  });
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

function cacheGet(cache, key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function cacheSet(cache, key, value, ttlMs) {
  if (cache.size > 300) cache.clear();
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function weatherText(code) {
  const value = Number(code);
  if (value === 0) return '晴朗';
  if (value === 1) return '大致晴朗';
  if (value === 2) return '局部多云';
  if (value === 3) return '阴天';
  if (value === 45 || value === 48) return '雾';
  if ([51, 53, 55].includes(value)) return '毛毛雨';
  if ([56, 57].includes(value)) return '冻毛毛雨';
  if ([61, 63, 65].includes(value)) return '雨';
  if ([66, 67].includes(value)) return '冻雨';
  if ([71, 73, 75].includes(value)) return '雪';
  if (value === 77) return '米雪';
  if ([80, 81, 82].includes(value)) return '阵雨';
  if ([85, 86].includes(value)) return '阵雪';
  if (value === 95) return '雷暴';
  if (value === 96 || value === 99) return '雷暴伴冰雹';
  return '未知天气';
}

function shortPlace(place) {
  return {
    name: String(place?.name || ''),
    latitude: Number(place?.latitude),
    longitude: Number(place?.longitude),
    timezone: String(place?.timezone || ''),
    country: String(place?.country || ''),
    admin1: String(place?.admin1 || ''),
  };
}

async function handleWeather(req, res, url, cors) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: { message: 'Method not allowed' } }, cors);
  const location = String(url.searchParams.get('location') || '').trim().slice(0, 120);
  if (!location) return sendJson(res, 400, { error: { message: '请提供 location（城市或地区名）。' } }, cors);
  let days = Number.parseInt(url.searchParams.get('days') || '3', 10);
  if (!Number.isFinite(days) || days < 1) days = 3;
  if (days > 7) days = 7;
  const key = `${location.toLowerCase()}|${days}`;
  const cached = cacheGet(weatherCache, key);
  if (cached) return sendJson(res, 200, cached, cors);
  try {
    const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=3&language=zh&format=json`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!geoResponse.ok) throw new Error(`Geocoding HTTP ${geoResponse.status}`);
    const geoData = await geoResponse.json();
    const candidates = Array.isArray(geoData?.results) ? geoData.results : [];
    if (!candidates.length) {
      return sendJson(res, 404, { error: { message: '没有找到这个地点，请尝试更具体的城市、地区或英文名称。' } }, cors);
    }
    const place = candidates[0];
    const forecastParams = new URLSearchParams({
      latitude: String(place.latitude),
      longitude: String(place.longitude),
      current: 'temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
      timezone: 'auto',
      forecast_days: String(days),
    });
    const forecastResponse = await fetch(`https://api.open-meteo.com/v1/forecast?${forecastParams.toString()}`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!forecastResponse.ok) throw new Error(`Forecast HTTP ${forecastResponse.status}`);
    const forecast = await forecastResponse.json();
    const daily = forecast?.daily && Array.isArray(forecast.daily.time)
      ? forecast.daily.time.map((date, index) => ({
        date: String(date),
        weatherCode: forecast.daily.weather_code?.[index] ?? null,
        weather: weatherText(forecast.daily.weather_code?.[index]),
        maxC: forecast.daily.temperature_2m_max?.[index] ?? null,
        minC: forecast.daily.temperature_2m_min?.[index] ?? null,
        precipitationProbability: forecast.daily.precipitation_probability_max?.[index] ?? null,
      }))
      : [];
    const current = forecast?.current && typeof forecast.current === 'object'
      ? {
        time: forecast.current.time || '',
        temperatureC: forecast.current.temperature_2m ?? null,
        apparentC: forecast.current.apparent_temperature ?? null,
        precipitationMm: forecast.current.precipitation ?? null,
        weatherCode: forecast.current.weather_code ?? null,
        weather: weatherText(forecast.current.weather_code),
        windKmh: forecast.current.wind_speed_10m ?? null,
      }
      : null;
    const payload = {
      ok: true,
      query: location,
      source: 'Open-Meteo',
      location: {
        ...shortPlace(place),
        display: [place.name, place.admin1, place.country].filter(Boolean).join(' · '),
      },
      candidates: candidates.map(shortPlace),
      current,
      daily,
      note: '天气来自 Open-Meteo 的当前观测和短期预报，最长 7 天；不是实时预警，出行前请以当地气象部门为准。',
      fetchedAt: new Date().toISOString(),
    };
    cacheSet(weatherCache, key, payload, WEATHER_CACHE_TTL_MS);
    return sendJson(res, 200, payload, cors);
  } catch {
    return sendJson(res, 502, { error: { message: '天气查询暂时不可用，请稍后重试。' } }, cors);
  }
}

function coordinatePair(value) {
  const match = String(value || '').trim().match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,，]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (!match) return null;
  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  return { name: `坐标 ${latitude}, ${longitude}`, latitude, longitude, timezone: '', country: '', admin1: '' };
}

async function geocodeRoutePlace(query) {
  const coordinates = coordinatePair(query);
  if (coordinates) return { ...coordinates, geocoder: 'coordinates' };
  const key = query.toLowerCase();
  const cached = cacheGet(geocodeCache, key);
  if (cached) return cached;
  let place = null;
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}&accept-language=zh-CN,zh;q=0.9,en;q=0.8`, {
      headers: {
        'User-Agent': NOMINATIM_USER_AGENT,
        Accept: 'application/json',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      },
      signal: AbortSignal.timeout(12000),
    });
    if (response.ok) {
      const results = await response.json();
      const item = Array.isArray(results) ? results[0] : null;
      if (item) {
        place = {
          name: String(item.display_name || item.name || query),
          latitude: Number(item.lat),
          longitude: Number(item.lon),
          timezone: '',
          country: '',
          admin1: '',
          geocoder: 'Nominatim / OpenStreetMap',
        };
      }
    }
  } catch {
    place = null;
  }
  if (!place) {
    try {
      const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=zh&format=json`, {
        signal: AbortSignal.timeout(10000),
      });
      if (response.ok) {
        const data = await response.json();
        const item = Array.isArray(data?.results) ? data.results[0] : null;
        if (item) {
          place = {
            ...shortPlace(item),
            name: [item.name, item.admin1, item.country].filter(Boolean).join(' · ') || query,
            geocoder: 'Open-Meteo geocoding（城市级）',
          };
        }
      }
    } catch {
      place = null;
    }
  }
  if (!place || !Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) return null;
  const normalized = {
    name: place.name,
    latitude: place.latitude,
    longitude: place.longitude,
    timezone: place.timezone || '',
    country: place.country || '',
    admin1: place.admin1 || '',
    geocoder: place.geocoder || 'geocoder',
  };
  cacheSet(geocodeCache, key, normalized, 24 * 60 * 60 * 1000);
  return normalized;
}

async function handleMapRoute(req, res, url, cors) {
  if (req.method !== 'GET') return sendJson(res, 405, { error: { message: 'Method not allowed' } }, cors);
  const fromQuery = String(url.searchParams.get('from') || '').trim().slice(0, 200);
  const toQuery = String(url.searchParams.get('to') || '').trim().slice(0, 200);
  const mode = url.searchParams.get('mode') === 'drive' ? 'drive' : 'walk';
  if (!fromQuery || !toQuery) {
    return sendJson(res, 400, { error: { message: '请提供 from 和 to（地点名或 "纬度,经度"）。' } }, cors);
  }
  const key = `${mode}|${fromQuery.toLowerCase()}|${toQuery.toLowerCase()}`;
  const cached = cacheGet(routeCache, key);
  if (cached) return sendJson(res, 200, cached, cors);
  try {
    const from = await geocodeRoutePlace(fromQuery);
    if (!from) return sendJson(res, 404, { error: { message: `没有找到出发地「${fromQuery}」。` } }, cors);
    if (!coordinatePair(fromQuery) && !coordinatePair(toQuery)) await wait(1100);
    const to = await geocodeRoutePlace(toQuery);
    if (!to) return sendJson(res, 404, { error: { message: `没有找到目的地「${toQuery}」。` } }, cors);
    const base = mode === 'walk'
      ? 'https://routing.openstreetmap.de/routed-foot/route/v1/foot'
      : 'https://router.project-osrm.org/route/v1/driving';
    const routeUrl = `${base}/${from.longitude},${from.latitude};${to.longitude},${to.latitude}?overview=false&steps=false&alternatives=false`;
    const response = await fetch(routeUrl, {
      headers: { 'User-Agent': NOMINATIM_USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Routing HTTP ${response.status}`);
    const data = await response.json();
    const route = data?.routes?.[0];
    if (data?.code !== 'Ok' || !route) throw new Error('Routing returned no route');
    const distanceMeters = Math.round(Number(route.distance));
    const durationSeconds = Math.round(Number(route.duration));
    const payload = {
      ok: true,
      mode,
      modeLabel: mode === 'walk' ? '步行' : '驾车',
      from,
      to,
      distanceMeters,
      durationSeconds,
      durationMinutes: Math.round(durationSeconds / 60),
      source: mode === 'walk'
        ? 'OpenStreetMap / OSRM routed-foot（FOSSGIS）'
        : 'OpenStreetMap / OSRM demo（project-osrm）',
      attribution: '© OpenStreetMap contributors',
      note: '距离和时间为公开路径规划估算，不含实时路况、排队、轮渡/公交班次或通行限制；不要用于安全关键导航。',
      fetchedAt: new Date().toISOString(),
    };
    cacheSet(routeCache, key, payload, ROUTE_CACHE_TTL_MS);
    return sendJson(res, 200, payload, cors);
  } catch {
    return sendJson(res, 502, { error: { message: '路线查询暂时不可用，请稍后重试或检查地点名称。' } }, cors);
  }
}

async function readSmallJson(req, limit = 16384) {
  if (Number(req.headers['content-length'] || 0) > limit) throw new Error('请求体过大。');
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > limit) throw new Error('请求体过大。');
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('请求体不是有效 JSON。');
  }
}

function validGithubFlowValue(value, max = 200) {
  return typeof value === 'string' && value.length >= 10 && value.length <= max && /^[A-Za-z0-9._-]+$/.test(value);
}

async function githubDeviceRequest(endpoint, params) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': NOMINATIM_USER_AGENT,
    },
    body: params,
    signal: AbortSignal.timeout(15000),
  });
  const raw = await response.text();
  let data = null;
  if (raw) {
    try { data = JSON.parse(raw); } catch { data = null; }
  }
  if (!data) throw new Error('GitHub 返回了无法解析的响应。');
  return { status: response.status, ok: response.ok, data };
}

async function handleGithubDeviceStart(req, res, cors) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: { message: 'Method not allowed' } }, cors);
  let body;
  try {
    body = await readSmallJson(req);
  } catch (error) {
    return sendJson(res, 400, { error: { message: String(error?.message || '请求体无效。') } }, cors);
  }
  if (!validGithubFlowValue(body.clientId)) {
    return sendJson(res, 400, { error: { message: 'OAuth App Client ID 不合法。' } }, cors);
  }
  try {
    const params = new URLSearchParams({ client_id: body.clientId, scope: 'gist' });
    const result = await githubDeviceRequest('https://github.com/login/device/code', params);
    if (result.data.error) {
      return sendJson(res, 400, {
        error: result.data.error,
        error_description: result.data.error_description || '',
        message: result.data.error_description || result.data.error,
      }, cors);
    }
    return sendJson(res, 200, result.data, cors);
  } catch {
    return sendJson(res, 502, { error: { message: 'GitHub 设备登录服务暂时不可用，请稍后重试。' } }, cors);
  }
}

async function handleGithubDevicePoll(req, res, cors) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: { message: 'Method not allowed' } }, cors);
  let body;
  try {
    body = await readSmallJson(req);
  } catch (error) {
    return sendJson(res, 400, { error: { message: String(error?.message || '请求体无效。') } }, cors);
  }
  if (!validGithubFlowValue(body.clientId) || !validGithubFlowValue(body.deviceCode, 500)) {
    return sendJson(res, 400, { error: { message: 'GitHub 设备码参数不合法。' } }, cors);
  }
  try {
    const params = new URLSearchParams({
      client_id: body.clientId,
      device_code: body.deviceCode,
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
    });
    const result = await githubDeviceRequest('https://github.com/login/oauth/access_token', params);
    return sendJson(res, result.ok ? 200 : result.status, result.data, cors);
  } catch {
    return sendJson(res, 502, { error: { message: 'GitHub 登录服务暂时不可用，请稍后重试。' } }, cors);
  }
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://relay.local');
  if (!isAllowedRelayHost(req.headers.host, ALLOWED_HOSTS, req.socket.remoteAddress)) {
    return sendJson(res, 403, { error: { message: 'Host not allowed' } });
  }
  const origin = req.headers.origin || '';
  const allowed = isAllowedOrigin(origin);
  const cors = allowed ? corsHeaders(origin) : {};

  if (req.method === 'GET' && url.pathname === '/health') {
    return sendJson(res, 200, { ok: true, service: 'travel-tool-notes-mintcn-relay' }, cors);
  }

  if (req.method === 'OPTIONS') {
    if (!allowed) return sendJson(res, 403, { error: { message: 'Origin not allowed' } });
    res.writeHead(204, cors);
    res.end();
    return;
  }

  if (!allowed) return sendJson(res, 403, { error: { message: 'Origin not allowed' } });
  const rateGroup = rateLimitGroup(url.pathname);
  if (rateGroup) {
    const address = clientAddress(req.headers, req.socket.remoteAddress, { trustProxy: TRUST_PROXY_HOPS });
    const rate = rateLimiters[rateGroup].take(`${rateGroup}:${address}`);
    if (!rate.allowed) {
      return sendJson(res, 429, { error: { message: 'Too many requests' } }, {
        ...cors,
        'Retry-After': String(rate.retryAfterSeconds),
        'X-RateLimit-Limit': String(rateLimiters[rateGroup].limit ?? ''),
      });
    }
  }
  if (url.pathname === '/api/search') return handleSearch(req, res, url, cors);
  if (url.pathname === '/api/weather') return handleWeather(req, res, url, cors);
  if (url.pathname === '/api/map/route') return handleMapRoute(req, res, url, cors);
  if (url.pathname === '/api/github/device/start') return handleGithubDeviceStart(req, res, cors);
  if (url.pathname === '/api/github/device/poll') return handleGithubDevicePoll(req, res, cors);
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
      rejectOversizedRequest(req, res, cors);
      return;
    }
    try {
      body = await readRequestBody(req, res, cors, MAX_BODY_BYTES);
    } catch {
      if (!res.headersSent && !res.destroyed) {
        sendJson(res, 400, { error: { message: 'Could not read request body' } }, cors);
      }
      return;
    }
    if (body === null) return;
    headers['Content-Type'] = req.headers['content-type'] || 'application/json';
  }

  let upstream;
  const upstreamController = new AbortController();
  let upstreamTimedOut = false;
  const upstreamTimeoutId = setTimeout(() => {
    upstreamTimedOut = true;
    upstreamController.abort();
  }, UPSTREAM_TIMEOUT_MS);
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
    if (upstreamTimedOut) {
      return sendJson(res, 504, { error: { message: 'Upstream timed out', type: 'upstream_timeout' } }, cors);
    }
    if (error?.name === 'AbortError') return;
    return sendJson(res, 502, { error: { message: 'Could not reach MintCN through the relay', type: 'upstream_error' } }, cors);
  } finally {
    clearTimeout(upstreamTimeoutId);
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
  console.log(`MintCN relay listening on port ${server.address().port}`);
});
