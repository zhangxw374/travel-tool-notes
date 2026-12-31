import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { solveModel, validateRouteModel } from '../assets/planner.js';

const root = path.resolve(import.meta.dirname, '..');
const fixture = JSON.parse(fs.readFileSync(path.join(root, 'data/trips.json'), 'utf8'));
const macau = fixture.trips.find((trip) => trip.routeModel);

test('the Macau reference model still validates and returns both plans', () => {
  assert.ok(macau);
  validateRouteModel(macau.routeModel);
  const result = solveModel(macau.routeModel, { date: macau.date });
  assert.equal(result.plans.length, 2);
  assert.deepEqual(
    result.plans.map((plan) => plan.steps).sort((left, right) => right - left),
    [19000, 13300],
  );
});
