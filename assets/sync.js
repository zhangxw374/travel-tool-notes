export const SYNC_STORAGE_KEY = 'travel-tool-notes.sync.v1';
export const SYNC_GIST_DESCRIPTION = '行旅 · 工具手记 — 加密同步备份';
export const SYNC_GIST_FILE = 'travel-tool-notes.sync.json';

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
    autoUpload: config.autoUpload === true,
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
    if (!workspace || !Array.isArray(workspace.trips) || workspace.trips.length === 0) {
      throw new Error('解密后的同步内容不是有效行程数据。');
    }
    return workspace;
  } catch (error) {
    if (error?.message === '解密后的同步内容不是有效行程数据。') throw error;
    throw new Error('口令错误或云端备份已损坏。');
  }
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
  const data = await githubFetch(config, '/gists?per_page=100', { signal });
  if (!Array.isArray(data)) throw new Error('GitHub 返回了无法解析的 Gist 列表。');
  return data
    .filter(isSyncGist)
    .sort((left, right) => Date.parse(right.updated_at || '') - Date.parse(left.updated_at || ''));
}

function gistContent(envelope) {
  return JSON.stringify(envelope, null, 2);
}

export async function createSyncGist(config, envelope, { signal } = {}) {
  const data = await githubFetch(config, '/gists', {
    method: 'POST',
    signal,
    body: {
      description: SYNC_GIST_DESCRIPTION,
      public: false,
      files: { [SYNC_GIST_FILE]: { content: gistContent(envelope) } },
    },
  });
  if (!data?.id) throw new Error('GitHub 没有返回新建 Gist 的地址。');
  return data;
}

export async function updateSyncGist(config, gistId, envelope, { signal } = {}) {
  const data = await githubFetch(config, `/gists/${encodeURIComponent(gistId)}`, {
    method: 'PATCH',
    signal,
    body: {
      files: { [SYNC_GIST_FILE]: { content: gistContent(envelope) } },
    },
  });
  if (!data?.id) throw new Error('GitHub 没有返回更新后的 Gist。');
  return data;
}

export async function fetchSyncGist(config, gistId, { signal } = {}) {
  const gist = await githubFetch(config, `/gists/${encodeURIComponent(gistId)}`, { signal });
  const file = gist?.files?.[SYNC_GIST_FILE];
  if (!file?.content) throw new Error('云端 Gist 里没有同步文件。');
  if (file.truncated) throw new Error('云端同步文件超过 GitHub API 的返回上限，暂时无法读取。');
  let envelope;
  try {
    envelope = JSON.parse(file.content);
  } catch {
    throw new Error('云端同步文件不是有效的加密 JSON。');
  }
  return { gist, envelope };
}
