import assert from 'node:assert/strict';
import test from 'node:test';
import { findGap, reopenTripGap, resolveTripGap } from '../assets/gaps.js';

const makeTrip = () => ({
  gaps: [
    { id: 'open', title: '营业时间', status: 'open', blocking: false, resolution: '' },
    { id: 'block', title: '末班船', status: 'open', blocking: true, resolution: '' },
  ],
  replanRequested: false,
});

test('gap lookup supports id and index fallback', () => {
  const trip = makeTrip();
  assert.equal(findGap(trip, 'block', 0)?.id, 'block');
  assert.equal(findGap(trip, 'missing', 0)?.id, 'open');
  assert.equal(findGap(trip, 'missing', 99), null);
});

test('resolving a gap records the note and only blocks replanning for blocking gaps', () => {
  const trip = makeTrip();
  const nonBlocking = resolveTripGap(trip, 'open', 0, '  已电话确认  ');
  assert.equal(nonBlocking.resolved, true);
  assert.equal(trip.gaps[0].status, 'resolved');
  assert.equal(trip.gaps[0].resolution, '已电话确认');
  assert.equal(trip.replanRequested, false);
  const blocking = resolveTripGap(trip, 'block', 1, '已确认末班时间');
  assert.equal(blocking.resolved, true);
  assert.equal(trip.replanRequested, true);
  assert.equal(resolveTripGap(trip, 'block', 1, '   ').empty, true);
  assert.equal(trip.gaps[1].status, 'resolved');
});

test('reopening a resolved gap clears its note and marks blocking trips for replanning', () => {
  const trip = makeTrip();
  resolveTripGap(trip, 'block', 0, '已确认');
  assert.equal(reopenTripGap(trip, 'block', 0)?.id, 'block');
  assert.equal(trip.gaps[1].status, 'open');
  assert.equal(trip.gaps[1].resolution, '');
  assert.equal(trip.replanRequested, true);
  assert.equal(reopenTripGap(trip, 'missing', 99), null);
});
