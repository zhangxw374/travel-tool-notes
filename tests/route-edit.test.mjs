import assert from 'node:assert/strict';
import test from 'node:test';
import { solveModel, validateRouteModel } from '../assets/planner.js';
import {
  canSkipStagePlace,
  listSkippedPlaces,
  moveAvailability,
  moveStagePlace,
  restoreStagePlace,
  skipStagePlace,
} from '../assets/route-edit.js';

const DATE = '2027-01-03';

function makeModel(entryExit = false) {
  const model = {
    version: 1,
    places: {
      a: { name: 'A', lat: 0, lon: 0, visitMinutes: 30 },
      b: { name: 'B', lat: 0, lon: 0.01, visitMinutes: 30 },
      c: { name: 'C', lat: 0, lon: 0.02, visitMinutes: 30 },
    },
    depots: {
      start: { name: 'Start', lat: 0, lon: -0.01 },
    },
    stages: [{
      id: 's1',
      label: '第 1 天',
      day: 1,
      startAt: '09:00',
      entryNode: entryExit ? 'a' : 'start',
      places: ['a', 'b', 'c'],
      exitNode: 'start',
      ...(entryExit ? { entryPlaceId: 'a', endPlaceId: 'c' } : {}),
    }],
    journey: [{ type: 'stage', ref: 's1' }],
    variants: [{
      id: 'A',
      name: '步行',
      recommended: true,
      allowedModes: ['walk'],
      objectives: ['totalSteps', 'totalMinutes'],
    }],
    pricing: { localCurrency: 'CNY', travelers: 1 },
  };
  return model;
}

function solve(model) {
  validateRouteModel(model);
  const result = solveModel(model, { date: DATE });
  assert.equal(result.plans.length, 1);
  return result.plans[0];
}

test('fixed order swaps adjacent stage places and the solver follows it', () => {
  const model = makeModel();
  const before = solve(model);
  const orderBefore = before.solver.stageRoutes[0].order;
  assert.deepEqual(orderBefore, ['a', 'b', 'c']);
  const moved = moveStagePlace(model, before, 'c', -1);
  assert.equal(moved.ok, true);
  assert.deepEqual(model.stages[0].fixedOrder, ['a', 'c', 'b']);
  assert.deepEqual(solve(model).solver.stageRoutes[0].order, ['a', 'c', 'b']);
  assert.equal(moveStagePlace(model, before, 'a', -1)?.reason, 'edge');
});

test('entry and exit places cannot be moved or skipped, while a middle place can', () => {
  const model = makeModel(true);
  const plan = solve(model);
  const middle = moveAvailability(model, plan, 'b');
  assert.equal(middle.canUp, false);
  assert.equal(middle.canDown, false);
  assert.equal(moveAvailability(model, plan, 'a').canDown, false);
  assert.equal(canSkipStagePlace(model, model.stages[0], 'a'), false);
  assert.equal(canSkipStagePlace(model, model.stages[0], 'b'), true);
  const skipped = skipStagePlace(model, plan, 'b');
  assert.equal(skipped.ok, true);
  assert.deepEqual(model.stages[0].places, ['a', 'c']);
  assert.deepEqual(model.stages[0].fixedOrder, ['a', 'c']);
  assert.deepEqual(model.stages[0].skippedPlaces, [{ id: 'b', index: 1 }]);
  assert.deepEqual(solve(model).solver.stageRoutes[0].order, ['a', 'c']);
  assert.equal(listSkippedPlaces(model)[0].name, 'B');

  const restored = restoreStagePlace(model, plan, 's1', 'b');
  assert.equal(restored.ok, true);
  assert.deepEqual(model.stages[0].places, ['a', 'b', 'c']);
  assert.deepEqual(model.stages[0].fixedOrder, ['a', 'b', 'c']);
  assert.equal(model.stages[0].skippedPlaces, undefined);
  assert.deepEqual(solve(model).solver.stageRoutes[0].order, ['a', 'b', 'c']);
  assert.equal(restoreStagePlace(model, plan, 's1', 'missing')?.ok, false);
});

test('multiple skipped places restore to their original order', () => {
  const model = makeModel();
  const firstPlan = solve(model);
  assert.equal(skipStagePlace(model, firstPlan, 'b')?.ok, true);
  const secondPlan = solve(model);
  assert.equal(skipStagePlace(model, secondPlan, 'c')?.ok, true);
  assert.deepEqual(model.stages[0].skippedPlaces, [
    { id: 'b', index: 1 },
    { id: 'c', index: 2 },
  ]);
  const thirdPlan = solve(model);
  assert.equal(restoreStagePlace(model, thirdPlan, 's1', 'b')?.ok, true);
  const fourthPlan = solve(model);
  assert.equal(restoreStagePlace(model, fourthPlan, 's1', 'c')?.ok, true);
  assert.deepEqual(model.stages[0].fixedOrder, ['a', 'b', 'c']);
  assert.equal(model.stages[0].skippedPlaces, undefined);
  assert.deepEqual(solve(model).solver.stageRoutes[0].order, ['a', 'b', 'c']);
});

test('fixed order and skipped place metadata are validated', () => {
  const badOrder = makeModel();
  badOrder.stages[0].fixedOrder = ['a', 'b'];
  assert.throws(() => validateRouteModel(badOrder), /every place exactly once/);
  const badEntry = makeModel(true);
  badEntry.stages[0].fixedOrder = ['a', 'c', 'b'];
  assert.throws(() => validateRouteModel(badEntry), /end with its endPlaceId/);
  const badSkipped = makeModel();
  badSkipped.stages[0].places = ['a', 'c'];
  badSkipped.stages[0].skippedPlaces = [{ id: 'a', index: 0 }, { id: 'b', index: 1 }];
  assert.throws(() => validateRouteModel(badSkipped), /cannot include an active place/);
});
