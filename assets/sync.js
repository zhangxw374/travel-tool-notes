import { migrateLegacyTrips } from './ids.js?v=20270102-1749';

export const SYNC_STORAGE_KEY = 'travel-tool-notes.sync.v1';
export const SYNC_GIST_DESCRIPTION = '行旅 · 工具手记 — 加密同步备份';
export const SYNC_GIST_FILE = 'travel-tool-notes.sync.json';
export const MAX_GIST_CONTENT_BYTES = 10 * 1024 * 1024;

const GITHUB_API = 'https://api.github.com';
const PBKDF2_ITERATIONS = 210000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bytesToBase64(bytes) {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary);
}

function base64ToBytes(text) {
  const binary = atob(String(text || ''));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function normalizeSyncConfig(raw) {
  const config = isObject(raw) ? raw : {};
  const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
  return {
    token: text(config.token, 2048),
    passphrase: typeof config.passphrase === 'string' ? config.passphrase.slice(0, 1024) : '',
    gistId: text(config.gistId, 200),
    remember: config.remember !== false,
    autoSync: config.autoSync === true || config.autoUpload === true,
  };
}

export function syncEncryptionAvailable() {
  return typeof crypto !== 'undefined'
    && Boolean(crypto.subtle)
    && typeof crypto.getRandomValues === 'function';
}

async function deriveKey(passphrase, salt, iterations) {
  const material = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function encryptWorkspace(workspace, passphrase) {
  if (!syncEncryptionAvailable()) throw new Error('当前浏览器不支持 Web Crypto，无法加密同步。');
  if (!passphrase) throw new Error('请填写同步口令。');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt, PBKDF2_ITERATIONS);
  const plaintext = encoder.encode(JSON.stringify(workspace));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
  return {
    app: 'travel-tool-notes',
    version: 1,
    alg: 'AES-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
  };
}

export async function decryptWorkspace(envelope, passphrase) {
  if (!syncEncryptionAvailable()) throw new Error('当前浏览器不支持 Web Crypto，无法解密同步。');
  if (!passphrase) throw new Error('请填写同步口令。');
  if (!isObject(envelope) || envelope.app !== 'travel-tool-notes' || envelope.alg !== 'AES-GCM') {
    throw new Error('云端文件不是行旅同步备份。');
  }
  const iterations = Number(envelope.iterations);
  if (!Number.isInteger(iterations) || iterations < 10000 || iterations > 1000000) {
    throw new Error('云端同步文件的加密参数不合法。');
  }
  try {
    const salt = base64ToBytes(envelope.salt);
    const iv = base64ToBytes(envelope.iv);
    const ciphertext = base64ToBytes(envelope.ciphertext);
    const key = await deriveKey(passphrase, salt, iterations);
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
    const workspace = JSON.parse(decoder.decode(plaintext));
    if (!workspace || !Array.isArray(workspace.trips)) {
      throw new Error('解密后的同步内容不是有效行程数据。');
    }
    return workspace;
  } catch (error) {
    if (error?.message === '解密后的同步内容不是有效行程数据。') throw error;
    throw new Error('口令错误或云端备份已损坏。');
  }
}

function timestamp(value) {
  const parsed = Date.parse(String(value || ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (isObject(value)) {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`).join(',')}}`;
  }
  const encoded = JSON.stringify(value);
  return encoded === undefined ? 'null' : encoded;
}

function mergeChatMessages(localChat, remoteChat) {
  const byId = new Map();
  const anonymous = new Map();
  for (const source of [localChat, remoteChat]) {
    for (const raw of Array.isArray(source) ? source : []) {
      if (!isObject(raw)) continue;
      const copy = cloneJson(raw);
      if (copy.id) {
        if (!byId.has(copy.id)) byId.set(copy.id, copy);
      } else {
        const key = stableJson(copy);
        if (!anonymous.has(key)) anonymous.set(key, copy);
      }
    }
  }
  return [...byId.values(), ...anonymous.values()].sort((left, right) => {
    const timeDelta = timestamp(left.time) - timestamp(right.time);
    if (timeDelta !== 0) return timeDelta;
    return String(left.id || '').localeCompare(String(right.id || ''));
  });
}

/**
 * Merge two workspace snapshots for two-way sync.
 * - Non-chat fields of the same trip come from the version with the newer updatedAt.
 * - Chat messages are unioned by message id and sorted by time.
 * - deletedTrips tombstones remove trips unless a trip has a newer updatedAt.
 */
export function mergeWorkspaces(local, remote) {
  const localPrepared = migrateLegacyTrips(Array.isArray(local?.trips) ? local.trips : [], local?.activeTripId);
  const remotePrepared = migrateLegacyTrips(Array.isArray(remote?.trips) ? remote.trips : [], remote?.activeTripId);
  const localTrips = localPrepared.trips;
  const remoteTrips = remotePrepared.trips;
  const byId = new Map();
  for (const trip of localTrips) {
    if (trip?.id) byId.set(trip.id, { local: trip });
  }
  for (const trip of remoteTrips) {
    if (!trip?.id) continue;
    const entry = byId.get(trip.id) || {};
    entry.remote = trip;
    byId.set(trip.id, entry);
  }
  const tombstones = new Map();
  for (const source of [local, remote]) {
    for (const item of Array.isArray(source?.deletedTrips) ? source.deletedTrips : []) {
      if (!item?.id) continue;
      const at = timestamp(item.deletedAt);
      if (!tombstones.has(item.id) || at > tombstones.get(item.id)) tombstones.set(item.id, at);
    }
  }
  const mergedById = new Map();
  for (const [id, entry] of byId) {
    const left = entry.local || null;
    const right = entry.remote || null;
    const base = left && right
      ? (timestamp(left.updatedAt) >= timestamp(right.updatedAt) ? left : right)
      : (left || right);
    if (!base) continue;
    const merged = cloneJson(base);
    if (left && right) {
      merged.chat = mergeChatMessages(left.chat, right.chat);
      const newest = Math.max(timestamp(left.updatedAt), timestamp(right.updatedAt));
      if (newest > 0) merged.updatedAt = new Date(newest).toISOString();
    }
    const deletedAt = tombstones.get(id);
    if (deletedAt && deletedAt >= timestamp(merged.updatedAt)) continue;
    if (deletedAt) tombstones.delete(id);
    mergedById.set(id, merged);
  }
  const ordered = [];
  const included = new Set();
  for (const trip of [...localTrips, ...remoteTrips]) {
    if (!trip?.id || included.has(trip.id) || !mergedById.has(trip.id)) continue;
    ordered.push(mergedById.get(trip.id));
    included.add(trip.id);
  }
  let activeTripId = localPrepared.activeTripId;
  if (!ordered.some((trip) => trip.id === activeTripId)) activeTripId = remotePrepared.activeTripId;
  if (!ordered.some((trip) => trip.id === activeTripId)) activeTripId = ordered[0]?.id || '';
  return {
    schemaVersion: 1,
    activeTripId,
    trips: ordered,
    deletedTrips: [...tombstones.entries()]
      .map(([id, deletedAt]) => ({ id, deletedAt: new Date(deletedAt).toISOString() }))
      .sort((left, right) => timestamp(left.deletedAt) - timestamp(right.deletedAt)),
  };
}

function githubHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
}

async function githubFetch(config, path, { method = 'GET', body, signal } = {}) {
  if (!config?.token) throw new Error('请填写 GitHub Token。');
  let response;
  try {
    response = await fetch(`${GITHUB_API}${path}`, {
      method,
      headers: githubHeaders(config.token),
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new Error('GitHub 请求失败：网络或跨域错误。');
  }
  const raw = await response.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = null; }
  if (!response.ok) {
    if (response.status === 401) throw new Error('GitHub Token 无效或已过期。');
    if (response.status === 403) {
      throw new Error(`GitHub 拒绝访问：${data?.message || '权限不足'}。请确认 Token 具有 gist 权限。`);
    }
    if (response.status === 404) throw new Error('找不到这个 Gist，或 Token 没有访问权限。');
    throw new Error(`GitHub 请求失败（HTTP ${response.status}）：${data?.message || '未知错误'}`);
  }
  return data;
}

function isSyncGist(gist) {
  return gist?.description === SYNC_GIST_DESCRIPTION
    && Boolean(gist?.files?.[SYNC_GIST_FILE]);
}

export async function listSyncGists(config, { signal } = {}) {
  const matches = [];
  const seenIds = new Set();
  for (let page = 1; ; page += 1) {
    const data = await githubFetch(config, `/gists?per_page=100&page=${page}`, { signal });
    if (!Array.isArray(data)) throw new Error('GitHub 返回了无法解析的 Gist 列表。');
    let newIds = 0;
    for (const gist of data) {
      if (!gist?.id || seenIds.has(gist.id)) continue;
      seenIds.add(gist.id);
      newIds += 1;
      if (isSyncGist(gist)) matches.push(gist);
    }
    if (data.length < 100 || newIds === 0) break;
  }
  return matches.sort((left, right) => Date.parse(right.updated_at || '') - Date.parse(left.updated_at || ''));
}

export async function getGithubUser(config, { signal } = {}) {
  return githubFetch(config, '/user', { signal });
}

function gistContent(envelope) {
  return JSON.stringify(envelope, null, 2);
}

function ensureGistContentSize(content) {
  const size = encoder.encode(content).length;
  if (size <= MAX_GIST_CONTENT_BYTES) return;
  const megabytes = (size / 1024 / 1024).toFixed(1);
  throw new Error(`加密备份约 ${megabytes} MB，超过单个 Gist 文件约 10 MB 的可恢复上限。请先导出本机备份，清理部分聊天记录后再上传。`);
}

export async function createSyncGist(config, envelope, { signal } = {}) {
  const content = gistContent(envelope);
  ensureGistContentSize(content);
  const data = await githubFetch(config, '/gists', {
    method: 'POST',
    signal,
    body: {
      description: SYNC_GIST_DESCRIPTION,
      public: false,
      files: { [SYNC_GIST_FILE]: { content } },
    },
  });
  if (!data?.id) throw new Error('GitHub 没有返回新建 Gist 的地址。');
  return data;
}

export async function updateSyncGist(config, gistId, envelope, { signal } = {}) {
  const content = gistContent(envelope);
  ensureGistContentSize(content);
  const data = await githubFetch(config, `/gists/${encodeURIComponent(gistId)}`, {
    method: 'PATCH',
    signal,
    body: {
      files: { [SYNC_GIST_FILE]: { content } },
    },
  });
  if (!data?.id) throw new Error('GitHub 没有返回更新后的 Gist。');
  return data;
}

async function fetchGistRawText(rawUrl, { signal } = {}) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error('云端同步文件被截断，但没有提供可读取的 raw_url。');
  }
  if (url.protocol !== 'https:' || url.hostname !== 'gist.githubusercontent.com') {
    throw new Error('云端同步文件的 raw_url 不在 GitHub Gist 域内，已停止读取。');
  }
  let response;
  try {
    response = await fetch(url, { signal, headers: { Accept: 'text/plain' } });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new Error('云端同步文件超过 API 返回上限，尝试读取 raw_url 时网络请求失败。');
  }
  if (!response.ok) throw new Error(`读取大型 Gist 同步文件失败（HTTP ${response.status}）。`);
  const content = await response.text();
  if (encoder.encode(content).length > MAX_GIST_CONTENT_BYTES) {
    throw new Error('云端同步文件超过约 10 MB，当前页面无法直接读取；请先导出或使用 git clone。');
  }
  return content;
}

export async function fetchSyncGist(config, gistId, { signal } = {}) {
  const gist = await githubFetch(config, `/gists/${encodeURIComponent(gistId)}`, { signal });
  const file = gist?.files?.[SYNC_GIST_FILE];
  if (!file) throw new Error('云端 Gist 里没有同步文件。');
  let content = file.content;
  if (file.truncated || typeof content !== 'string' || !content) {
    if (!file.raw_url) throw new Error('云端同步文件超过 GitHub API 的返回上限，也没有 raw_url 可读取。');
    content = await fetchGistRawText(file.raw_url, { signal });
  }
  if (!content) throw new Error('云端 Gist 里没有同步文件内容。');
  let envelope;
  try {
    envelope = JSON.parse(content);
  } catch {
    throw new Error('云端同步文件不是有效的加密 JSON。');
  }
  return { gist, envelope };
}
