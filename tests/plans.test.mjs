import assert from 'node:assert/strict';
import test from 'node:test';
import { currentPlanOf, planIdOf, selectTripPlan } from '../assets/plans.js';

const plans = [
  { id: 'A', recommended: true, points: 3, itinerary: [{ title: 'A 上午' }] },
  { id: 'B', recommended: false, points: 2, itinerary: [{ title: 'B 上午' }] },
];

test('plan selection falls back to the recommended plan for legacy trips', () => {
  const trip = { recommendedPlanId: 'A', plans };
  assert.equal(planIdOf(trip), 'A');
  assert.equal(currentPlanOf(trip)?.id, 'A');
  assert.equal(planIdOf({ recommendedPlanId: 'missing', plans }), 'A');
});

test('selecting another plan switches itinerary and covered points, then persists', () => {
  const trip = { recommendedPlanId: 'A', selectedPlanId: 'A', pointsCovered: 3, itinerary: plans[0].itinerary, plans };
  assert.equal(selectTripPlan(trip, 'B'), true);
  assert.equal(trip.selectedPlanId, 'B');
  assert.equal(trip.pointsCovered, 2);
  assert.deepEqual(trip.itinerary, plans[1].itinerary);
  assert.equal(planIdOf(JSON.parse(JSON.stringify(trip))), 'B');
  assert.equal(selectTripPlan(trip, 'B'), false);
});

test('invalid plan ids leave the current selection untouched', () => {
  const trip = { recommendedPlanId: 'A', selectedPlanId: 'B', pointsCovered: 2, itinerary: plans[1].itinerary, plans };
  assert.equal(selectTripPlan(trip, 'missing'), false);
  assert.equal(trip.selectedPlanId, 'B');
  assert.equal(trip.pointsCovered, 2);
  assert.deepEqual(trip.itinerary, plans[1].itinerary);
  assert.equal(planIdOf({ active: true }), null);
});
