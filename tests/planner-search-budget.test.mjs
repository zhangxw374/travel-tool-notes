import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { performance } from 'node:perf_hooks';
import { solveModel } from '../assets/planner.js';

const root = path.resolve(import.meta.dirname, '..');
const fixture = JSON.parse(fs.readFileSync(path.join(root, 'data/trips.json'), 'utf8'));
const macau = fixture.trips.find((trip) => trip.routeModel);
const DATE = '2027-01-03';

function onePlaceTwoOptions() {
  return {
    places: { p: { name: 'P', lat: 0, lon: 0, visitMinutes: 10 } },
    legAlternatives: {
      'p>p': [{ mode: 'bus', label: 'bus', durationSeconds: 60, steps: 0, costLocal: 1 }],
    },
    stages: [{ id: 's1', label: 'Day 1', day: 1, startAt: '09:00', entryNode: 'p', places: ['p'] }],
    variants: [{ id: 'A', name: 'A', allowedModes: ['walk', 'bus'] }],
    journey: [{ type: 'stage', ref: 's1' }],
  };
}

function worstCaseModel() {
  const ids = Array.from({ length: 8 }, (_, index) => `p${index + 1}`);
  const places = {};
  const legAlternatives = {};
  for (const id of ids) {
    places[id] = { name: id, lat: 0, lon: 0, visitMinutes: 10 };
  }
  for (const from of ids) {
    for (const to of ids) {
      if (from === to) continue;
      legAlternatives[`${from}>${to}`] = [
        { mode: 'bus', label: 'bus', durationSeconds: 600, steps: 0, costLocal: 1 },
        { mode: 'taxi', label: 'taxi', durationSeconds: 300, steps: 0, costLocal: 3 },
      ];
    }
  }
  return {
    places,
    legAlternatives,
    stages: [{ id: 's1', label: 'Day 1', day: 1, startAt: '09:00', entryNode: 'p1', places: ids }],
    variants: [{ id: 'A', name: 'A', allowedModes: ['walk', 'bus', 'taxi'] }],
    journey: [{ type: 'stage', ref: 's1' }],
  };
}

test('small search budgets stop early and return explicit limited metadata', () => {
  const model = onePlaceTwoOptions();
  const nodeLimited = solveModel(model, { date: DATE, maxSearchNodes: 2 });
  assert.equal(nodeLimited.searchLimited, true);
  assert.equal(nodeLimited.searchComplete, false);
  assert.equal(nodeLimited.search.limited, true);
  assert.equal(nodeLimited.search.complete, false);
  assert.equal(nodeLimited.search.limitReason, 'maxSearchNodes');
  assert.equal(nodeLimited.search.provenOptimal, false);
  assert.equal(nodeLimited.search.nodesVisited, 2);
  assert.equal(nodeLimited.search.maxSearchNodes, 2);
  assert.equal(nodeLimited.plans.length, 0);
  assert.equal(nodeLimited.recommendedPlanId, null);
  assert.deepEqual(nodeLimited.itinerary, []);
  assert.equal(nodeLimited.reports.length, 1);
  assert.equal(nodeLimited.reports[0].limited, true);
  assert.equal(nodeLimited.reports[0].complete, false);
  assert.equal(nodeLimited.reports[0].feasible, null);
  assert.match(nodeLimited.reports[0].reason, /不能判定为不可行/);

  const timeLimited = solveModel(model, { date: DATE, maxSearchMs: 0 });
  assert.equal(timeLimited.searchLimited, true);
  assert.equal(timeLimited.search.limitReason, 'maxSearchMs');
  assert.equal(timeLimited.search.nodesVisited, 0);
  assert.equal(timeLimited.search.provenOptimal, false);
  assert.equal(timeLimited.plans.length, 0);
  assert.equal(timeLimited.reports[0].feasible, null);
});

test('feasible candidates found before the budget are marked but not returned as plans', () => {
  const result = solveModel(onePlaceTwoOptions(), { date: DATE, maxSearchNodes: 3 });
  assert.equal(result.search.limited, true);
  assert.equal(result.search.complete, false);
  assert.equal(result.search.provenOptimal, false);
  assert.equal(result.search.feasibleFound, true);
  assert.equal(result.plans.length, 0);
  assert.equal(result.recommendedPlanId, null);
  assert.deepEqual(result.itinerary, []);
  assert.equal(result.reports[0].feasible, true);
  assert.equal(result.reports[0].limited, true);
  assert.equal(result.reports[0].complete, false);
  assert.equal(result.reports[0].provenOptimal, false);
  assert.match(result.reports[0].reason, /已找到可行候选/);
  assert.match(result.reports[0].reason, /未返回方案/);
});

test('a completed search still returns plans marked proven optimal', () => {
  const result = solveModel(onePlaceTwoOptions(), { date: DATE, maxSearchNodes: 4 });
  assert.equal(result.search.limited, false);
  assert.equal(result.search.complete, true);
  assert.equal(result.search.provenOptimal, true);
  assert.equal(result.search.feasibleFound, true);
  assert.equal(result.searchComplete, true);
  assert.equal(result.searchLimited, false);
  assert.equal(result.plans.length, 1);
  assert.equal(result.recommendedPlanId, 'A');
  assert.equal(result.plans[0].solver.provenOptimal, true);
  assert.equal(result.reports[0].complete, true);
  assert.equal(result.reports[0].limited, false);
  assert.equal(result.reports[0].provenOptimal, true);
  assert.equal(result.reports[0].feasible, true);
});

test('the default budget bounds the 8-place multi-mode worst case', () => {
  const startedAt = performance.now();
  const result = solveModel(worstCaseModel(), { date: DATE });
  const elapsedMs = performance.now() - startedAt;
  assert.equal(result.search.limited, true);
  assert.equal(result.search.complete, false);
  assert.equal(result.search.provenOptimal, false);
  assert.ok(['maxSearchMs', 'maxSearchNodes'].includes(result.search.limitReason));
  assert.equal(result.search.maxSearchNodes, 2_000_000);
  assert.equal(result.search.maxSearchMs, 1000);
  assert.ok(result.search.nodesVisited > 0);
  assert.equal(result.plans.length, 0);
  assert.equal(result.recommendedPlanId, null);
  assert.deepEqual(result.itinerary, []);
  assert.ok(result.reports.length > 0 && result.reports.every((report) => report.limited === true));
  assert.ok(elapsedMs < 5000, `worst-case solve took ${elapsedMs.toFixed(1)}ms`);
});

test('the Macau reference model remains complete and returns both plans', () => {
  const result = solveModel(macau.routeModel, { date: macau.date });
  assert.equal(result.search.limited, false);
  assert.equal(result.search.complete, true);
  assert.equal(result.search.provenOptimal, true);
  assert.equal(result.search.limitReason, null);
  assert.equal(result.search.feasibleFound, true);
  assert.equal(result.plans.length, 2);
  assert.deepEqual(
    result.plans.map((plan) => plan.steps).sort((left, right) => right - left),
    [19000, 13300],
  );
  assert.ok(result.search.nodesVisited < result.search.maxSearchNodes);
});

test('search budget options are validated', () => {
  const model = onePlaceTwoOptions();
  for (const options of [
    { maxSearchNodes: -1 },
    { maxSearchNodes: 1.5 },
    { maxSearchNodes: '10' },
    { maxSearchMs: -1 },
    { maxSearchMs: Number.NaN },
    { maxSearchMs: '10' },
  ]) {
    assert.throws(() => solveModel(model, { date: DATE, ...options }), /maxSearch/);
  }
});
