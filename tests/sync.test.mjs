import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_GIST_CONTENT_BYTES,
  SYNC_GIST_DESCRIPTION,
  SYNC_GIST_FILE,
  createSyncGist,
  decryptWorkspace,
  encryptWorkspace,
  fetchSyncGist,
  listSyncGists,
  mergeWorkspaces,
} from '../assets/sync.js';
import { isLegacyTripId } from '../assets/ids.js';

const trip = (id, title, updatedAt, extra = {}) => ({
  id,
  title,
  date: '2027-01-01',
  updatedAt,
  chat: [],
  ...extra,
});

test('workspace merge keeps trips that exist on only one side', () => {
  const local = {
    schemaVersion: 1,
    activeTripId: 'local',
    trips: [trip('local', '本机行程', '2027-01-01T10:00:00.000Z')],
    deletedTrips: [],
  };
  const remote = {
    schemaVersion: 1,
    activeTripId: 'remote',
    trips: [trip('remote', '云端行程', '2027-01-01T10:01:00.000Z')],
    deletedTrips: [],
  };
  const merged = mergeWorkspaces(local, remote);
  assert.deepEqual(merged.trips.map((item) => item.id), ['local', 'remote']);
});

test('workspace merge uses the newer non-chat fields and unions chat by id', () => {
  const local = trip('same', '旧标题', '2027-01-01T10:00:00.000Z', {
    chat: [{ id: 'a', role: 'user', text: '本机消息', time: '2027-01-01T09:59:00.000Z' }],
  });
  const remote = trip('same', '新标题', '2027-01-01T10:01:00.000Z', {
    chat: [{ id: 'b', role: 'assistant', text: '云端消息', time: '2027-01-01T10:00:00.000Z' }],
  });
  const merged = mergeWorkspaces(
    { schemaVersion: 1, activeTripId: 'same', trips: [local], deletedTrips: [] },
    { schemaVersion: 1, activeTripId: 'same', trips: [remote], deletedTrips: [] },
  );
  assert.equal(merged.trips.length, 1);
  assert.equal(merged.trips[0].title, '新标题');
  assert.deepEqual(merged.trips[0].chat.map((message) => message.id), ['a', 'b']);
});

test('legacy messages without ids are not duplicated by repeated merges', () => {
  const legacy = trip('legacy', '旧聊天', '2027-01-01T10:00:00.000Z', {
    chat: [{ role: 'user', text: '没有 id 的旧消息', time: '2027-01-01T09:59:00.000Z' }],
  });
  const state = { schemaVersion: 1, activeTripId: 'legacy', trips: [legacy], deletedTrips: [] };
  const once = mergeWorkspaces(state, state);
  const twice = mergeWorkspaces(once, once);
  assert.equal(once.trips[0].chat.length, 1);
  assert.equal(twice.trips[0].chat.length, 1);
});

test('sync encryption round-trips and rejects a wrong passphrase', async () => {
  const workspace = {
    schemaVersion: 1,
    activeTripId: 'trip-a',
    trips: [trip('trip-a', '加密测试', '2027-01-01T10:00:00.000Z')],
    deletedTrips: [],
  };
  const envelope = await encryptWorkspace(workspace, 'correct-passphrase');
  assert.deepEqual(await decryptWorkspace(envelope, 'correct-passphrase'), workspace);
  await assert.rejects(() => decryptWorkspace(envelope, 'wrong-passphrase'));
});

test('empty workspaces with deletion tombstones can round-trip through sync', async () => {
  const workspace = {
    schemaVersion: 1,
    activeTripId: '',
    trips: [],
    deletedTrips: [{ id: 'trip-deleted', deletedAt: '2027-01-02T00:00:00.000Z' }],
  };
  const envelope = await encryptWorkspace(workspace, 'correct-passphrase');
  assert.deepEqual(await decryptWorkspace(envelope, 'correct-passphrase'), workspace);
});

test('truncated Gist responses are completed from raw_url', async () => {
  const config = { token: 'mock-token' };
  const envelope = { app: 'travel-tool-notes', version: 1, ciphertext: 'large' };
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    if (calls.length === 1) {
      return new Response(JSON.stringify({
        id: 'gist-large',
        files: {
          'travel-tool-notes.sync.json': {
            truncated: true,
            content: '{"incomplete":',
            raw_url: 'https://gist.githubusercontent.com/example/gist-large/raw/file.json',
          },
        },
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return new Response(JSON.stringify(envelope), { status: 200, headers: { 'content-type': 'text/plain' } });
  };
  try {
    const result = await fetchSyncGist(config, 'gist-large');
    assert.deepEqual(result.envelope, envelope);
    assert.equal(calls.length, 2);
    assert.equal(calls[1].url, 'https://gist.githubusercontent.com/example/gist-large/raw/file.json');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('oversized Gist backups are rejected before upload', async () => {
  const originalFetch = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    throw new Error('fetch should not be called');
  };
  try {
    const envelope = { app: 'travel-tool-notes', version: 1, ciphertext: 'x'.repeat(MAX_GIST_CONTENT_BYTES) };
    await assert.rejects(() => createSyncGist({ token: 'mock-token' }, envelope), /超过单个 Gist 文件约 10 MB/);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('sync Gist listing follows pages until a short page and de-duplicates entries', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  const unrelated = Array.from({ length: 100 }, (_, index) => ({
    id: `unrelated-${index}`,
    description: '其他 Gist',
    updated_at: `2027-01-01T10:${String(index % 60).padStart(2, '0')}:00.000Z`,
    files: {},
  }));
  const syncFiles = { [SYNC_GIST_FILE]: { filename: SYNC_GIST_FILE, truncated: false } };
  const older = {
    id: 'sync-older',
    description: SYNC_GIST_DESCRIPTION,
    updated_at: '2027-01-01T09:00:00.000Z',
    files: syncFiles,
  };
  const newer = {
    id: 'sync-newer',
    description: SYNC_GIST_DESCRIPTION,
    updated_at: '2027-01-02T09:00:00.000Z',
    files: syncFiles,
  };
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    const page = new URL(String(url)).searchParams.get('page');
    const data = page === '1' ? unrelated : [older, newer, older];
    return new Response(JSON.stringify(data), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  try {
    const result = await listSyncGists({ token: 'mock-token' });
    assert.deepEqual(result.map((gist) => gist.id), ['sync-newer', 'sync-older']);
    assert.equal(calls.length, 2);
    assert.match(calls[0], /\/gists\?per_page=100&page=1$/);
    assert.match(calls[1], /\/gists\?per_page=100&page=2$/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('legacy colliding trip ids remain distinct after merge', () => {
  const local = trip('trip-20261231', '成都周末', '2027-01-01T10:00:00.000Z');
  const remote = trip('trip-20261231', '丽江假期', '2027-01-01T10:01:00.000Z');
  const merged = mergeWorkspaces(
    { schemaVersion: 1, activeTripId: local.id, trips: [local], deletedTrips: [] },
    { schemaVersion: 1, activeTripId: remote.id, trips: [remote], deletedTrips: [] },
  );
  assert.equal(merged.trips.length, 2);
  assert.deepEqual(merged.trips.map((item) => item.title).sort(), ['丽江假期', '成都周末']);
  assert.equal(merged.trips.some((item) => isLegacyTripId(item.id)), false);
});

test('identical legacy snapshots converge to one migrated trip', () => {
  const local = trip('trip-20261231', '同一行程', '2027-01-01T10:00:00.000Z');
  const state = { schemaVersion: 1, activeTripId: local.id, trips: [local], deletedTrips: [] };
  const merged = mergeWorkspaces(state, state);
  assert.equal(merged.trips.length, 1);
  assert.equal(isLegacyTripId(merged.trips[0].id), false);
  assert.equal(merged.activeTripId, merged.trips[0].id);
});
