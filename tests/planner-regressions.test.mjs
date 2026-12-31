import assert from 'node:assert/strict';
import test from 'node:test';
import { auditPlanAgainstPlanning, dateForDay, solveModel, validateRouteModel } from '../assets/planner.js';

const START_DATE = '2027-01-03';

function event(time, title, day = 1, extra = {}) {
  return { time, title, day, date: dateForDay(START_DATE, day), ...extra };
}

function baseAuditModel(overrides = {}) {
  return {
    places: { a: { name: 'A' } },
    stages: [{ id: 's1', label: '第 1 天', day: 1, startAt: '10:00', entryNode: 'a', entryPlaceId: 'a', places: ['a'] }],
    ...overrides,
  };
}

function twoDayAuditModel(overrides = {}) {
  return {
    places: { a: { name: 'A' }, b: { name: 'B' } },
    stages: [
      { id: 's1', label: '第 1 天', day: 1, startAt: '10:00', entryNode: 'a', entryPlaceId: 'a', places: ['a'] },
      { id: 's2', label: '第 2 天', day: 2, startAt: '10:00', entryNode: 'b', entryPlaceId: 'b', places: ['b'] },
    ],
    ...overrides,
  };
}

function auditOf(planning, { model = baseAuditModel(), itinerary = [], costCnyPerPerson = 0, costCnyGroup = 0 } = {}) {
  const trip = {
    date: START_DATE,
    planning: { days: 1, ...planning },
    routeModel: model,
  };
  const plan = { id: 'A', itinerary, costCnyPerPerson, costCnyGroup };
  return auditPlanAgainstPlanning(plan, trip);
}

function check(audit, id) {
  const found = audit.checks.find((item) => item.id === id);
  assert.ok(found, `missing audit check ${id}`);
  return found;
}

function validRouteModel(overrides = {}) {
  return {
    places: { a: { name: 'A', lat: 0, lon: 0, visitMinutes: 60 } },
    stages: [{ id: 's1', label: '第 1 天', day: 1, startAt: '10:00', entryNode: 'a', entryPlaceId: 'a', places: ['a'] }],
    variants: [{ id: 'A', name: '方案 A' }],
    journey: [{ type: 'stage', ref: 's1' }],
    ...overrides,
  };
}

function crossDayModel({ transferDay = 2, depart = '10:00', stageTwoStart = '10:00' } = {}) {
  const transfer = { id: 't1', from: 'a', to: 'b', depart, arrive: depart };
  if (Number.isInteger(transferDay)) transfer.day = transferDay;
  return {
    places: {
      a: { name: 'A', lat: 0, lon: 0, visitMinutes: 180 },
      b: { name: 'B', lat: 0.01, lon: 0, visitMinutes: 60 },
    },
    transfers: [transfer],
    stages: [
      { id: 's1', label: '第 1 天', day: 1, startAt: '09:00', entryNode: 'a', entryPlaceId: 'a', places: ['a'], exitNode: 'a' },
      { id: 's2', label: '第 2 天', day: 2, startAt: stageTwoStart, entryNode: 'b', entryPlaceId: 'b', places: ['b'] },
    ],
    variants: [{ id: 'A', name: '方案 A' }],
    journey: [{ type: 'stage', ref: 's1' }, { type: 'transfer', ref: 't1' }, { type: 'stage', ref: 's2' }],
  };
}

function transferChainModel(secondTransfer, stageStart = '10:00') {
  return {
    places: { a: { name: 'A', lat: 0, lon: 0, visitMinutes: 10 } },
    depots: {
      b: { name: 'B', lat: 0.01, lon: 0 },
      c: { name: 'C', lat: 0.02, lon: 0 },
      d: { name: 'D', lat: 0.03, lon: 0 },
    },
    transfers: [
      { id: 't1', from: 'a', to: 'b', depart: '10:00', arrive: '11:00' },
      secondTransfer,
    ],
    stages: [{ id: 's1', label: '第 1 天', day: 1, startAt: stageStart, entryNode: secondTransfer.to, places: ['a'] }],
    variants: [{ id: 'A', name: '方案 A' }],
    journey: [{ type: 'transfer', ref: 't1' }, { type: 'transfer', ref: 't2' }, { type: 'stage', ref: 's1' }],
  };
}

test('a next-day transfer is validated and solved on the absolute day timeline', () => {
  for (const [depart, stageTwoStart] of [['10:00', '10:00'], ['08:00', '08:00']]) {
    const model = crossDayModel({ transferDay: 2, depart, stageTwoStart });
    assert.doesNotThrow(() => validateRouteModel(model));
    const result = solveModel(model, { date: START_DATE });
    assert.equal(result.plans.length, 1, `depart ${depart} should be feasible`);
    const itinerary = result.plans[0].itinerary;
    const transfer = itinerary.find((item) => item.transferId === 't1');
    assert.equal(transfer.day, 2);
    assert.equal(transfer.time, `${depart}–${depart}`);
    assert.equal(itinerary.find((item) => item.placeId === 'a').day, 1);
    assert.equal(itinerary.find((item) => item.placeId === 'b').day, 2);
  }
});

test('a transfer without an explicit day still follows the next stage day', () => {
  const model = crossDayModel({ transferDay: null, depart: '10:00', stageTwoStart: '10:00' });
  const result = solveModel(model, { date: START_DATE });
  assert.equal(result.plans.length, 1);
  assert.equal(result.plans[0].itinerary.find((item) => item.transferId === 't1').day, 2);
});

test('events crossing midnight fail dailyEnd and returnBy, while a same-day end still passes', () => {
  const overnight = auditOf(
    { dailyEnd: '23:30', returnBy: '23:30' },
    { itinerary: [event('23:00–01:00', '夜游')] },
  );
  assert.equal(check(overnight, 'dailyEnd').status, 'fail');
  assert.equal(check(overnight, 'returnBy').status, 'fail');
  assert.equal(overnight.complete, false);

  const sameDay = auditOf(
    { dailyEnd: '23:30', returnBy: '23:30' },
    { itinerary: [event('23:00–23:30', '夜游')] },
  );
  assert.equal(check(sameDay, 'dailyEnd').status, 'pass');
  assert.equal(check(sameDay, 'returnBy').status, 'pass');
});

test('non-RMB budgets are not compared as RMB', () => {
  for (const budget of ['€300', '$300', '澳门币300']) {
    const audit = auditOf(
      { budget, adults: 1 },
      { itinerary: [event('10:00–11:00', 'A')], costCnyPerPerson: 100, costCnyGroup: 100 },
    );
    assert.equal(check(audit, 'budget').status, 'unverified', budget);
  }
});

test('RMB budgets with 万/千 magnitudes are parsed correctly', () => {
  for (const [budget, amount] of [['1 万', 10000], ['5千元', 5000], ['1万元', 10000]]) {
    const audit = auditOf(
      { budget, adults: 1 },
      { itinerary: [event('10:00–11:00', 'A')], costCnyPerPerson: 100, costCnyGroup: 100 },
    );
    const result = check(audit, 'budget');
    assert.equal(result.status, 'pass', budget);
    assert.match(result.detail, new RegExp(`¥${amount}`));
  }
});

test('mustSee splits Chinese conjunctions and requires every named place', () => {
  const model = {
    places: {
      dasanba: { name: '大三巴牌坊' },
      tower: { name: '澳门塔' },
    },
    stages: [{ id: 's1', label: '第 1 天', day: 1, startAt: '10:00', entryNode: 'dasanba', entryPlaceId: 'dasanba', places: ['dasanba'] }],
  };
  for (const mustSee of ['大三巴牌坊和澳门塔', '大三巴牌坊、澳门塔']) {
    const audit = auditOf({ mustSee }, { model, itinerary: [event('10:00–11:00', '大三巴牌坊')] });
    const result = check(audit, 'mustSee');
    assert.equal(result.status, 'unverified', mustSee);
    assert.match(result.detail, /澳门塔/);
  }

  const bothModel = {
    ...model,
    stages: [{ ...model.stages[0], places: ['dasanba', 'tower'] }],
  };
  const both = auditOf(
    { mustSee: '大三巴牌坊和澳门塔' },
    { model: bothModel, itinerary: [event('10:00–11:00', '大三巴牌坊'), event('11:00–12:00', '澳门塔')] },
  );
  assert.equal(check(both, 'mustSee').status, 'pass');
});

test('arrival compares day-one events, not only stage start times', () => {
  const model = baseAuditModel({
    stages: [{ id: 's1', label: '第 1 天', day: 1, startAt: '11:00', entryNode: 'a', entryPlaceId: 'a', places: ['a'] }],
  });
  const audit = auditOf({ arrival: '10:00' }, { model, itinerary: [event('07:00–08:00', '早餐')] });
  const result = check(audit, 'arrival');
  assert.equal(result.status, 'fail');
  assert.match(result.detail, /07:00/);

  const early = auditOf({ arrival: '06:00' }, { model, itinerary: [event('07:00–08:00', '早餐')] });
  assert.equal(check(early, 'arrival').status, 'pass');
});

test('an unparseable last-day return event makes returnBy unverified', () => {
  const audit = auditOf(
    { returnBy: '21:00' },
    { itinerary: [event('20:00–20:30', '晚餐'), event('晚上', '返程')] },
  );
  assert.equal(check(audit, 'returnBy').status, 'unverified');
});

test('walk limits use routeModel.stepMeters instead of a hard-coded 0.7 metres', () => {
  const failing = auditOf(
    { walkLimit: '8 公里' },
    {
      model: baseAuditModel({ stepMeters: 1 }),
      itinerary: [event('10:00–11:00', '步行', 1, { stepsFromPrev: 10000 })],
    },
  );
  const result = check(failing, 'walkLimit');
  assert.equal(result.status, 'fail');
  assert.match(result.detail, /10\.0 公里/);

  const passing = auditOf(
    { walkLimit: '8 公里' },
    {
      model: baseAuditModel({ stepMeters: 0.5 }),
      itinerary: [event('10:00–11:00', '步行', 1, { stepsFromPrev: 10000 })],
    },
  );
  assert.equal(check(passing, 'walkLimit').status, 'pass');
});

test('whole-trip walking limits sum every day and stay distinct from daily limits', () => {
  const model = twoDayAuditModel({ stepMeters: 1 });
  const itinerary = [
    event('10:00–11:00', '第 1 天步行', 1, { stepsFromPrev: 2000 }),
    event('10:00–11:00', '第 2 天步行', 2, { stepsFromPrev: 2000 }),
  ];
  const total = auditOf({ days: 2, walkLimit: '全程不超过 3 公里' }, { model, itinerary });
  assert.equal(check(total, 'walkLimit').status, 'fail');

  const daily = auditOf({ days: 2, walkLimit: '每天不超过 3 公里' }, { model, itinerary });
  assert.equal(check(daily, 'walkLimit').status, 'pass');

  const ambiguous = auditOf(
    { days: 2, walkLimit: '每天不超过 2 公里，全程不超过 3 公里' },
    { model, itinerary },
  );
  assert.equal(check(ambiguous, 'walkLimit').status, 'unverified');
});

test('consecutive transfers must connect and must not go back in time', () => {
  assert.throws(
    () => validateRouteModel(transferChainModel({ id: 't2', from: 'c', to: 'd', depart: '09:00', arrive: '10:00' })),
    /must end where transfer "t2" starts/,
  );
  assert.throws(
    () => validateRouteModel(transferChainModel({ id: 't2', from: 'b', to: 'c', depart: '09:00', arrive: '10:00' })),
    /cannot depart before transfer "t1" arrives/,
  );
  assert.doesNotThrow(() => validateRouteModel(
    transferChainModel({ id: 't2', from: 'b', to: 'c', depart: '11:00', arrive: '12:00' }, '12:00'),
  ));
});

test('straightLineDetourFactor must be a positive number', () => {
  for (const factor of ['bad', -1, 0]) {
    assert.throws(
      () => validateRouteModel(validRouteModel({ straightLineDetourFactor: factor })),
      /straightLineDetourFactor must be (a number|positive)/,
    );
  }
});

test('invalid calendar dates are rejected and closed weekdays are not bypassed', () => {
  const weekdayModel = validRouteModel({
    places: { a: { name: 'A', lat: 0, lon: 0, visitMinutes: 60, window: { closedWeekdays: [1] } } },
  });
  assert.throws(() => solveModel(weekdayModel, { date: '2026-02-30' }), /valid calendar date/);
  assert.throws(() => validateRouteModel({ ...weekdayModel, date: '2026-02-30' }), /valid calendar date/);
  assert.throws(() => solveModel(weekdayModel), /route date is required/);
  assert.equal(solveModel(weekdayModel, { date: '2027-01-04' }).plans.length, 0);
  assert.equal(solveModel(weekdayModel, { date: '2027-01-03' }).plans.length, 1);
});
