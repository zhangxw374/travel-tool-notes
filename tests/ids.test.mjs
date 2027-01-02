import assert from 'node:assert/strict';
import test from 'node:test';
import { createTripId, isLegacyTripId, migrateLegacyTrip, migrateLegacyTrips } from '../assets/ids.js';

test('generated trip ids are unique and use the requested prefix', () => {
  const ids = new Set();
  for (let index = 0; index < 1000; index += 1) {
    const id = createTripId(index % 2 ? 'new-chat' : 'trip');
    assert.match(id, /^(trip|new-chat)-[0-9a-f-]{36}$/i);
    assert.equal(ids.has(id), false);
    ids.add(id);
  }
});

test('legacy deterministic ids are recognized for migration checks', () => {
  assert.equal(isLegacyTripId('trip-20261231'), true);
  assert.equal(isLegacyTripId('trip-20261231-2'), true);
  assert.equal(isLegacyTripId('new-chat-2026-12-31'), true);
  assert.equal(isLegacyTripId('new-chat-2026-12-31-2'), true);
  assert.equal(isLegacyTripId('trip-6f1c4f77-5da1-4a69-b2cc-85f8f814d734'), false);
});

test('legacy ids migrate deterministically by content without staying legacy', () => {
  const base = {
    id: 'trip-20261231',
    title: '成都周末',
    date: '2027-01-01',
    updatedAt: '2027-01-01T10:00:00.000Z',
    chat: [],
  };
  const first = migrateLegacyTrip(base);
  const same = migrateLegacyTrip({ ...base });
  const different = migrateLegacyTrip({ ...base, title: '丽江假期' });
  assert.equal(isLegacyTripId(first.id), false);
  assert.equal(first.id, same.id);
  assert.notEqual(first.id, different.id);
  assert.match(first.id, /^trip-legacy-[0-9a-f]{32}$/);
});

test('legacy placeholders and duplicate snapshots receive unique non-legacy ids', () => {
  const formal = { id: 'new-chat-2026-12-31', title: '正式行程', date: '2027-01-01', updatedAt: '2027-01-01T10:00:00Z', placeholder: false };
  const placeholder = { id: 'new-chat-2026-12-31', title: '新对话', date: '2027-01-01', updatedAt: '2027-01-01T10:00:00Z', placeholder: true };
  const migrated = migrateLegacyTrips([formal, placeholder, { ...formal }], 'new-chat-2026-12-31');
  assert.equal(migrated.trips.length, 3);
  assert.equal(new Set(migrated.trips.map((trip) => trip.id)).size, 3);
  assert.equal(migrated.trips.some((trip) => isLegacyTripId(trip.id)), false);
  assert.equal(migrated.activeTripId, migrated.trips[0].id);
});
