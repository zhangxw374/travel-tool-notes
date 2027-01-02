import assert from 'node:assert/strict';
import test from 'node:test';
import { isBlankTripData, isFreshConversation, visibleSidebarTrips } from '../assets/sessions.js';

function placeholder(extra = {}) {
  return {
    id: 'new-chat-1',
    title: '新对话',
    placeholder: true,
    destination: '',
    summary: '',
    planning: null,
    routeModel: null,
    constraints: [],
    plans: [],
    itinerary: [],
    evidence: [],
    gaps: [],
    chat: [],
    ...extra,
  };
}

test('the blank fresh conversation is hidden while formal trips and same-titled saved trips stay visible', () => {
  const fresh = placeholder();
  const formal = { id: 'trip-1', title: '周末成都', destination: '成都' };
  const explicitlyNamed = { id: 'trip-2', title: '新对话', destination: '澳门' };
  assert.equal(isBlankTripData(fresh), true);
  assert.equal(isFreshConversation(fresh), true);
  assert.deepEqual(visibleSidebarTrips([fresh]).map((trip) => trip.id), []);
  assert.deepEqual(visibleSidebarTrips([fresh, formal, explicitlyNamed]).map((trip) => trip.id), ['trip-1', 'trip-2']);
});

test('a placeholder with user or AI content is no longer a fresh draft', () => {
  const variants = [
    placeholder({ chat: [{ role: 'user', text: '你好' }] }),
    placeholder({ planning: { days: 2 } }),
    placeholder({ routeModel: { version: 1 } }),
    placeholder({ destination: '成都' }),
    placeholder({ summary: '周末出来走走' }),
    placeholder({ constraints: [{ id: 'a', value: '有' }] }),
    placeholder({ evidence: [{ id: 'ev' }] }),
    placeholder({ plans: [{ id: 'A' }] }),
  ];
  for (const trip of variants) {
    assert.equal(isFreshConversation(trip), false);
    assert.equal(visibleSidebarTrips([trip]).length, 1);
  }
});

test('sidebar filtering ignores malformed collections and non-placeholder records', () => {
  const fresh = placeholder();
  const formal = { id: 'trip-1', title: '正式行程' };
  assert.deepEqual(visibleSidebarTrips(null), []);
  assert.deepEqual(visibleSidebarTrips(undefined), []);
  assert.deepEqual(visibleSidebarTrips([null, 'bad', 42, fresh, formal]).map((trip) => trip.id), ['trip-1']);
});
