import assert from 'node:assert/strict';
import test from 'node:test';
import { createTripId, isLegacyTripId } from '../assets/ids.js';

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
