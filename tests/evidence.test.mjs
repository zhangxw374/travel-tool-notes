import assert from 'node:assert/strict';
import test from 'node:test';
import { deleteTripEvidence, findEvidence, saveTripEvidence } from '../assets/evidence.js';

test('evidence lookup supports id and index fallback', () => {
  const trip = { evidence: [{ id: 'one', title: '一' }, { id: 'two', title: '二' }] };
  assert.equal(findEvidence(trip, 'two', 0)?.title, '二');
  assert.equal(findEvidence(trip, 'missing', 0)?.title, '一');
  assert.equal(findEvidence(trip, 'missing', 99), null);
});

test('adding evidence requires title/value and source only for verified', () => {
  const trip = { evidence: [] };
  assert.equal(saveTripEvidence(trip, null, { title: '', value: 'x' })?.field, 'title');
  assert.equal(saveTripEvidence(trip, null, { title: 'x', value: '' })?.field, 'value');
  assert.equal(saveTripEvidence(trip, null, { title: 'x', value: 'y', status: 'verified', source: '' })?.field, 'source');
  const saved = saveTripEvidence(trip, null, { title: '开放时间', value: '09:00-18:00', source: '官网', status: 'verified' }, '2027-01-02');
  assert.equal(saved.ok, true);
  assert.equal(saved.created, true);
  assert.equal(trip.evidence.length, 1);
  assert.equal(trip.evidence[0].checked, '2027-01-02');
  assert.match(trip.evidence[0].id, /^ev-/);
});

test('adding evidence initializes a missing evidence list on older trips', () => {
  const trip = {};
  const saved = saveTripEvidence(trip, null, { title: '第一条', value: '内容' });
  assert.equal(saved.ok, true);
  assert.equal(saved.created, true);
  assert.equal(trip.evidence.length, 1);
  assert.equal(trip.evidence[0].status, 'user_confirmed');
});

test('editing evidence preserves its id and detail while updating fields', () => {
  const trip = { evidence: [{ id: 'keep', title: '旧标题', value: '旧值', detail: '保留说明', status: 'unresolved', checked: '2026-01-01' }] };
  const saved = saveTripEvidence(trip, { id: 'keep', index: 0 }, { title: '新标题', value: '新值', source: 'https://example.org', status: 'unresolved' }, '2027-01-02');
  assert.equal(saved.ok, true);
  assert.equal(saved.created, false);
  assert.equal(trip.evidence.length, 1);
  assert.equal(trip.evidence[0].id, 'keep');
  assert.equal(trip.evidence[0].title, '新标题');
  assert.equal(trip.evidence[0].detail, '保留说明');
  assert.equal(trip.evidence[0].checked, '2027-01-02');
  assert.equal(saveTripEvidence(trip, { id: 'missing', index: 99 }, { title: 'x', value: 'y' })?.ok, false);
});

test('deleting evidence removes only the target and keeps the remaining order', () => {
  const trip = { evidence: [{ id: 'a', title: '一' }, { id: 'b', title: '二' }, { id: 'c', title: '三' }] };
  const byId = deleteTripEvidence(trip, 'b', 0);
  assert.equal(byId.ok, true);
  assert.equal(byId.removed.id, 'b');
  assert.equal(byId.index, 1);
  assert.deepEqual(trip.evidence.map((item) => item.id), ['a', 'c']);
  const byIndex = deleteTripEvidence(trip, 'missing', 0);
  assert.equal(byIndex.ok, true);
  assert.equal(byIndex.removed.id, 'a');
  assert.deepEqual(trip.evidence.map((item) => item.id), ['c']);
  assert.equal(deleteTripEvidence(trip, 'missing', 99)?.ok, false);
  assert.equal(deleteTripEvidence(null, 'a', 0)?.ok, false);
});
