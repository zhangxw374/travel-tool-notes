import assert from 'node:assert/strict';
import test from 'node:test';
import { auditPlanAgainstPlanning, dateForDay, solveModel } from '../assets/planner.js';

const START_DATE = '2027-01-03';

function event(time, title, day = 1, extra = {}) {
  return { time, title, day, date: dateForDay(START_DATE, day), ...extra };
}

function check(audit, id) {
  const found = audit?.checks?.find((item) => item.id === id);
  assert.ok(found, `missing audit check ${id}`);
  return found;
}

function auditOf(planning, { model, itinerary = [], costCnyPerPerson = 0, costCnyGroup = 0 } = {}) {
  const trip = {
    date: START_DATE,
    planning: { days: 1, ...planning },
    routeModel: model,
  };
  return auditPlanAgainstPlanning({ id: 'A', itinerary, costCnyPerPerson, costCnyGroup }, trip);
}

function baseAuditModel() {
  return {
    places: { a: { name: 'A' }, b: { name: 'B' } },
    stages: [{ id: 's1', label: '第 1 天', day: 1, startAt: '10:00', entryNode: 'a', entryPlaceId: 'a', places: ['a', 'b'] }],
  };
}

function onePlaceModel(pricing) {
  return {
    places: { a: { name: 'A', lat: 0, lon: 0, visitMinutes: 30 } },
    stages: [{ id: 's1', label: '第 1 天', day: 1, startAt: '09:00', entryNode: 'a', entryPlaceId: 'a', places: ['a'], exitNode: 'a' }],
    variants: [{ id: 'A', name: '方案 A' }],
    journey: [{ type: 'stage', ref: 's1' }],
    ...(pricing ? { pricing } : {}),
  };
}

function paidBusModel(pricing) {
  return {
    places: {
      a: { name: 'A', lat: 0, lon: 0, visitMinutes: 30 },
      b: { name: 'B', lat: 0.01, lon: 0, visitMinutes: 30 },
    },
    legAlternatives: {
      'a>b': [{ mode: 'bus', label: 'Bus', durationSeconds: 120, steps: 0, costLocal: 200 }],
    },
    stages: [{ id: 's1', label: '第 1 天', day: 1, startAt: '09:00', entryNode: 'a', entryPlaceId: 'a', places: ['a', 'b'], exitNode: 'b' }],
    variants: [{
      id: 'A',
      name: '方案 A',
      allowedModes: ['walk', 'bus'],
      objectives: ['totalSteps', 'localTransportCost', 'totalMinutes'],
      maxLocalTransport: 500,
    }],
    journey: [{ type: 'stage', ref: 's1' }],
    ...(pricing ? { pricing } : {}),
  };
}

test('all non-RMB budget markers are unverified without a fixed currency list', () => {
  for (const budget of ['300泰铢', '300港幣', '300台幣', '300 SGD', '300 迪拉姆', '300 新西兰元']) {
    const audit = auditOf(
      { budget, adults: 1 },
      { model: baseAuditModel(), itinerary: [event('10:00–11:00', 'A')], costCnyPerPerson: 100, costCnyGroup: 100 },
    );
    assert.equal(check(audit, 'budget').status, 'unverified', budget);
  }
  for (const budget of ['300元', '1 万', '5千元', '预算人均300元']) {
    const audit = auditOf(
      { budget, adults: 1 },
      { model: baseAuditModel(), itinerary: [event('10:00–11:00', 'A')], costCnyPerPerson: 100, costCnyGroup: 100 },
    );
    assert.equal(check(audit, 'budget').status, 'pass', budget);
  }
});

test('must-see checks use actual itinerary events and split common separators', () => {
  const model = baseAuditModel();
  const one = [event('10:00–11:00', 'A')];
  for (const mustSee of ['A B', 'A/B', 'A|B', 'A和B']) {
    assert.equal(check(auditOf({ mustSee }, { model, itinerary: one }), 'mustSee').status, 'unverified', mustSee);
  }
  const both = auditOf({ mustSee: 'A和B' }, { model, itinerary: [...one, event('11:00–12:00', 'B')] });
  assert.equal(check(both, 'mustSee').status, 'pass');
});

test('days coverage is checked against itinerary days, not only route stages', () => {
  const model = {
    ...baseAuditModel(),
    stages: [
      { id: 's1', label: '第 1 天', day: 1, startAt: '10:00', entryNode: 'a', entryPlaceId: 'a', places: ['a'] },
      { id: 's2', label: '第 2 天', day: 2, startAt: '10:00', entryNode: 'b', entryPlaceId: 'b', places: ['b'] },
    ],
  };
  const missing = auditOf({ days: 2 }, { model, itinerary: [event('10:00–11:00', 'A')] });
  assert.equal(check(missing, 'days').status, 'fail');
  assert.match(check(missing, 'days').detail, /方案缺少第 2 天/);
  const extra = auditOf({ days: 1 }, { model, itinerary: [event('10:00–11:00', 'A'), event('10:00–11:00', 'B', 3)] });
  assert.equal(check(extra, 'days').status, 'fail');
  assert.match(check(extra, 'days').detail, /方案多出第 3 天/);
});

test('unparseable event times cannot fail daily start or end limits', () => {
  const model = baseAuditModel();
  const itinerary = [event('晚上', '夜游')];
  const end = auditOf({ dailyEnd: '21:00' }, { model, itinerary });
  assert.equal(check(end, 'dailyEnd').status, 'unverified');
  assert.equal(end.complete, false);
  const start = auditOf({ dailyStart: '09:00' }, { model, itinerary });
  assert.equal(check(start, 'dailyStart').status, 'unverified');
});

test('foreign-currency local transport without an exchange rate leaves costs unknown', () => {
  const model = paidBusModel({ travelers: 1, localCurrency: 'USD' });
  const result = solveModel(model, { date: START_DATE });
  assert.equal(result.plans.length, 1);
  const plan = result.plans[0];
  assert.equal(plan.localTransportCost, 200);
  assert.equal(plan.costCnyPerPerson, null);
  assert.equal(plan.costCnyGroup, null);
  const audit = auditPlanAgainstPlanning(plan, {
    date: START_DATE,
    planning: { days: 1, budget: '¥300', adults: 1, children: 0, elderly: 0 },
    routeModel: model,
  });
  assert.equal(check(audit, 'budget').status, 'unverified');
  assert.equal(audit.complete, false);

  const withRate = solveModel({
    ...model,
    pricing: { ...model.pricing, localToCny: 7 },
  }, { date: START_DATE });
  assert.equal(withRate.plans[0].costCnyPerPerson, 1400);
  assert.equal(withRate.plans[0].costCnyGroup, 1400);
});

test('plan team totals use planning travelers passed to the solver', () => {
  const model = onePlaceModel({ intercityCnyPerPerson: 100, ticketsCnyPerPerson: 200 });
  const result = solveModel(model, { date: START_DATE, travelers: 3 });
  const plan = result.plans[0];
  assert.equal(plan.travelers, 3);
  assert.equal(plan.costCnyPerPerson, 300);
  assert.equal(plan.costCnyGroup, 900);
  const audit = auditPlanAgainstPlanning(plan, {
    date: START_DATE,
    planning: { days: 1, budget: '800元', adults: 1, children: 1, elderly: 1 },
    routeModel: model,
  });
  assert.equal(check(audit, 'budget').status, 'fail');
  assert.match(check(audit, 'budget').detail, /3 人 × 人均约 ¥300/);
});

test('missing or non-numeric per-person cost falls back to a finite team total', () => {
  for (const costCnyPerPerson of [null, '']) {
    const audit = auditOf(
      { budget: '5000元', adults: 2 },
      { model: baseAuditModel(), itinerary: [event('10:00–11:00', 'A')], costCnyPerPerson, costCnyGroup: 10000 },
    );
    assert.equal(check(audit, 'budget').status, 'fail');
    assert.match(check(audit, 'budget').detail, /团队总计约 ¥10000/);
  }
});
