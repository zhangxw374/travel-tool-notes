/**
 * Deterministic itinerary solver.
 *
 * A route model is divided into ordered stages and fixed transfers. Inside each
 * stage the solver enumerates every visiting order and every allowed transport
 * option per leg, rejects routes that violate opening windows or fixed-transfer
 * deadlines, and keeps the best feasible route for each local-transport cost.
 * Stage results are then combined under the whole-day local-transport budget.
 *
 * The search is intentionally exact for small days (up to 8 sights per stage),
 * not a heuristic that silently returns a "good enough" answer.
 */

const OBJECTIVE_KEYS = new Set(['localTransportCost', 'totalSteps', 'totalMinutes']);
const MAX_PLACES_PER_STAGE = 8;
const DEFAULT_OBJECTIVES = ['localTransportCost', 'totalSteps', 'totalMinutes'];

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertFiniteNumber(value, message) {
  assert(typeof value === 'number' && Number.isFinite(value), message);
}

function parseClock(value, label) {
  assert(typeof value === 'string' && /^([01]\d|2[0-3]):([0-5]\d)$/.test(value), `${label} must be HH:MM`);
  const [hour, minute] = value.split(':').map(Number);
  return hour * 60 + minute;
}

function formatClock(absMinutes) {
  const whole = Math.floor(absMinutes + 1e-9);
  const dayMinute = ((whole % 1440) + 1440) % 1440;
  const hour = Math.floor(dayMinute / 60);
  const minute = dayMinute % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function clockRange(start, end) {
  return `${formatClock(start)}–${formatClock(end)}`;
}

function roundTo(value, digits) {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function formatInteger(value) {
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function validIsoDate(dateText) {
  if (typeof dateText !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateText)) return false;
  const date = new Date(`${dateText}T12:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === dateText;
}

export function shiftIsoDate(dateText, offset) {
  if (!validIsoDate(dateText) || !Number.isInteger(offset)) return undefined;
  const date = new Date(`${dateText}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function dateForDay(dateText, day) {
  if (!Number.isInteger(day) || day < 1) return undefined;
  return shiftIsoDate(dateText, day - 1);
}

function dayOfWeek(dateText) {
  if (!validIsoDate(dateText)) return undefined;
  const date = new Date(`${dateText}T12:00:00Z`);
  return date.getUTCDay();
}

function validateDayNumber(value, label) {
  assert(Number.isInteger(value) && value >= 1 && value <= 366, `${label} must be an integer from 1 to 366`);
}

function nodeId(value, label) {
  assert(typeof value === 'string' && value.length > 0 && !value.includes('>'), `${label} must be a non-empty node id without ">"`);
  return value;
}

function validateEvent(event, label) {
  assert(isObject(event), `${label} must be an object`);
  assert(typeof event.time === 'string' && event.time.length > 0, `${label}.time is required`);
  assert(typeof event.title === 'string' && event.title.length > 0, `${label}.title is required`);
  if (event.day !== undefined) validateDayNumber(event.day, `${label}.day`);
}

export function validateRouteModel(model) {
  assert(isObject(model), 'routeModel must be an object');
  const version = model.version ?? 1;
  assert(version === 1, 'routeModel.version must be 1');

  assert(isObject(model.places), 'routeModel.places must be an id-keyed object');
  const places = model.places;
  const placeIds = Object.keys(places);
  assert(placeIds.length > 0, 'routeModel.places requires at least one place');
  for (const id of placeIds) {
    nodeId(id, 'place id');
    const place = places[id];
    assert(isObject(place), `place "${id}" must be an object`);
    assert(typeof place.name === 'string' && place.name.length > 0, `place "${id}".name is required`);
    assertFiniteNumber(place.lat, `place "${id}".lat must be a number`);
    assertFiniteNumber(place.lon, `place "${id}".lon must be a number`);
    assert(place.lat >= -90 && place.lat <= 90, `place "${id}".lat is out of range`);
    assert(place.lon >= -180 && place.lon <= 180, `place "${id}".lon is out of range`);
    assertFiniteNumber(place.visitMinutes, `place "${id}".visitMinutes must be a number`);
    assert(place.visitMinutes >= 0, `place "${id}".visitMinutes cannot be negative`);
    if (place.window !== undefined) {
      const w = place.window;
      assert(isObject(w), `place "${id}".window must be an object`);
      for (const key of ['opens', 'closes', 'lastEntry']) {
        if (w[key] !== undefined) parseClock(w[key], `place "${id}".window.${key}`);
      }
      if (w.closedWeekdays !== undefined) {
        assert(Array.isArray(w.closedWeekdays) && w.closedWeekdays.every((d) => Number.isInteger(d) && d >= 0 && d <= 6),
          `place "${id}".window.closedWeekdays must contain weekday numbers 0-6`);
      }
      if (w.opens !== undefined && w.closes !== undefined) {
        assert(parseClock(w.opens, `${id}.opens`) <= parseClock(w.closes, `${id}.closes`),
          `place "${id}".window must open before it closes`);
      }
    }
  }

  const depots = model.depots ?? {};
  assert(isObject(depots), 'routeModel.depots must be an id-keyed object');
  for (const [id, depot] of Object.entries(depots)) {
    nodeId(id, 'depot id');
    assert(!Object.prototype.hasOwnProperty.call(places, id), `node id "${id}" is both a place and a depot`);
    assert(isObject(depot), `depot "${id}" must be an object`);
    assert(typeof depot.name === 'string' && depot.name.length > 0, `depot "${id}".name is required`);
    assertFiniteNumber(depot.lat, `depot "${id}".lat must be a number`);
    assertFiniteNumber(depot.lon, `depot "${id}".lon must be a number`);
  }
  const nodes = { ...places, ...depots };
  const knownNode = (id, label) => {
    assert(typeof id === 'string' && Object.prototype.hasOwnProperty.call(nodes, id), `${label} references unknown node "${id}"`);
    return id;
  };

  if (model.stepsRounding !== undefined) {
    assertFiniteNumber(model.stepsRounding, 'routeModel.stepsRounding must be a number');
    assert(model.stepsRounding >= 1, 'routeModel.stepsRounding must be at least 1');
  }
  if (model.stepMeters !== undefined) {
    assertFiniteNumber(model.stepMeters, 'routeModel.stepMeters must be a number');
    assert(model.stepMeters > 0, 'routeModel.stepMeters must be positive');
  }
  if (model.walkingSpeedMetersPerMinute !== undefined) {
    assertFiniteNumber(model.walkingSpeedMetersPerMinute, 'routeModel.walkingSpeedMetersPerMinute must be a number');
    assert(model.walkingSpeedMetersPerMinute > 0, 'routeModel.walkingSpeedMetersPerMinute must be positive');
  }

  if (model.walkMatrix !== undefined) {
    const matrix = model.walkMatrix;
    assert(isObject(matrix), 'routeModel.walkMatrix must be an object');
    assert(Array.isArray(matrix.ids) && matrix.ids.length > 0, 'routeModel.walkMatrix.ids must be a non-empty array');
    const ids = matrix.ids;
    assert(new Set(ids).size === ids.length, 'routeModel.walkMatrix.ids must be unique');
    const size = ids.length;
    const validSquare = (rows, label) => {
      assert(Array.isArray(rows) && rows.length === size, `${label} must have ${size} rows`);
      rows.forEach((row, r) => {
        assert(Array.isArray(row) && row.length === size, `${label}[${r}] must have ${size} entries`);
        row.forEach((value, c) => {
          assertFiniteNumber(value, `${label}[${r}][${c}] must be a number`);
          assert(value >= 0, `${label}[${r}][${c}] cannot be negative`);
        });
      });
    };
    validSquare(matrix.meters, 'routeModel.walkMatrix.meters');
    if (matrix.durationsSeconds !== undefined) validSquare(matrix.durationsSeconds, 'routeModel.walkMatrix.durationsSeconds');
    for (const id of Object.keys(nodes)) {
      assert(ids.includes(id), `routeModel.walkMatrix.ids must include node "${id}"`);
    }
  }

  const transfers = model.transfers ?? [];
  assert(Array.isArray(transfers), 'routeModel.transfers must be an array');
  const transferById = new Map();
  for (const transfer of transfers) {
    assert(isObject(transfer), 'Each transfer must be an object');
    assert(typeof transfer.id === 'string' && transfer.id.length > 0, 'transfer.id is required');
    assert(!transferById.has(transfer.id), `duplicate transfer id "${transfer.id}"`);
    knownNode(transfer.from, `transfer "${transfer.id}".from`);
    knownNode(transfer.to, `transfer "${transfer.id}".to`);
    const depart = parseClock(transfer.depart, `transfer "${transfer.id}".depart`);
    const arrive = parseClock(transfer.arrive, `transfer "${transfer.id}".arrive`);
    assert(arrive >= depart, `transfer "${transfer.id}" must arrive after it departs`);
    if (transfer.day !== undefined) validateDayNumber(transfer.day, `transfer "${transfer.id}".day`);
    transferById.set(transfer.id, transfer);
  }

  const rawAlternatives = model.legAlternatives ?? {};
  assert(isObject(rawAlternatives), 'routeModel.legAlternatives must be an object');
  for (const [key, alternatives] of Object.entries(rawAlternatives)) {
    const parts = key.split('>');
    assert(parts.length === 2, `legAlternatives key "${key}" must be "from>to"`);
    knownNode(parts[0], `legAlternatives["${key}"].from`);
    knownNode(parts[1], `legAlternatives["${key}"].to`);
    assert(Array.isArray(alternatives), `legAlternatives["${key}"] must be an array`);
    for (const alt of alternatives) {
      assert(isObject(alt), `legAlternatives["${key}"] entries must be objects`);
      assert(typeof alt.mode === 'string' && alt.mode.length > 0 && alt.mode !== 'walk', `legAlternatives["${key}"].mode must name a non-walk mode`);
      assert(typeof alt.label === 'string' && alt.label.length > 0, `legAlternatives["${key}"].label is required`);
      if (alt.durationSeconds !== undefined) {
        assertFiniteNumber(alt.durationSeconds, `legAlternatives["${key}"].durationSeconds must be a number`);
        assert(alt.durationSeconds >= 0, `legAlternatives["${key}"].durationSeconds cannot be negative`);
      }
      if (alt.steps !== undefined) {
        assertFiniteNumber(alt.steps, `legAlternatives["${key}"].steps must be a number`);
        assert(alt.steps >= 0, `legAlternatives["${key}"].steps cannot be negative`);
      }
      if (alt.costLocal !== undefined) {
        assert(Number.isInteger(alt.costLocal) && alt.costLocal >= 0, `legAlternatives["${key}"].costLocal must be a non-negative integer`);
      }
    }
  }

  const stages = model.stages;
  assert(Array.isArray(stages) && stages.length > 0, 'routeModel.stages must be a non-empty array');
  const stageById = new Map();
  const seenPlaces = new Set();
  for (const stage of stages) {
    assert(isObject(stage), 'Each stage must be an object');
    assert(typeof stage.id === 'string' && stage.id.length > 0, 'stage.id is required');
    assert(!stageById.has(stage.id), `duplicate stage id "${stage.id}"`);
    assert(typeof stage.label === 'string' && stage.label.length > 0, `stage "${stage.id}".label is required`);
    knownNode(stage.entryNode, `stage "${stage.id}".entryNode`);
    parseClock(stage.startAt, `stage "${stage.id}".startAt`);
    if (stage.day !== undefined) validateDayNumber(stage.day, `stage "${stage.id}".day`);
    assert(Array.isArray(stage.places) && stage.places.length > 0, `stage "${stage.id}".places must be a non-empty array`);
    assert(stage.places.length <= MAX_PLACES_PER_STAGE, `stage "${stage.id}" has ${stage.places.length} places; the exact solver supports at most ${MAX_PLACES_PER_STAGE} per stage`);
    assert(new Set(stage.places).size === stage.places.length, `stage "${stage.id}".places contains duplicates`);
    for (const placeId of stage.places) {
      assert(Object.prototype.hasOwnProperty.call(places, placeId), `stage "${stage.id}" references unknown place "${placeId}"`);
      assert(!seenPlaces.has(placeId), `place "${placeId}" appears in more than one stage or twice overall`);
      seenPlaces.add(placeId);
    }
    for (const key of ['entryPlaceId', 'endPlaceId']) {
      if (stage[key] !== undefined) {
        assert(stage.places.includes(stage[key]), `stage "${stage.id}".${key} must be included in stage.places`);
      }
    }
    if (stage.entryPlaceId !== undefined) {
      assert(stage.entryNode === stage.entryPlaceId, `stage "${stage.id}" entryPlaceId must equal entryNode`);
    }
    if (stage.endPlaceId !== undefined) {
      assert(stage.endPlaceId !== stage.entryPlaceId, `stage "${stage.id}" cannot use the same place as start and end`);
    }
    if (stage.exitNode !== undefined) knownNode(stage.exitNode, `stage "${stage.id}".exitNode`);
    stageById.set(stage.id, stage);
  }

  const variants = model.variants;
  assert(Array.isArray(variants) && variants.length > 0, 'routeModel.variants must be a non-empty array');
  const variantIds = new Set();
  for (const variant of variants) {
    assert(isObject(variant), 'Each variant must be an object');
    assert(typeof variant.id === 'string' && variant.id.length > 0, 'variant.id is required');
    assert(!variantIds.has(variant.id), `duplicate variant id "${variant.id}"`);
    variantIds.add(variant.id);
    if (variant.name !== undefined) assert(typeof variant.name === 'string' && variant.name.length > 0, `variant "${variant.id}".name must be non-empty`);
    if (variant.allowedModes !== undefined) {
      assert(Array.isArray(variant.allowedModes) && variant.allowedModes.every((mode) => typeof mode === 'string' && mode.length > 0),
        `variant "${variant.id}".allowedModes must be an array of strings`);
      assert(variant.allowedModes.includes('walk'), `variant "${variant.id}".allowedModes must include "walk"`);
    }
    if (variant.objectives !== undefined) {
      assert(Array.isArray(variant.objectives) && variant.objectives.length > 0, `variant "${variant.id}".objectives must be non-empty`);
      for (const key of variant.objectives) assert(OBJECTIVE_KEYS.has(key), `variant "${variant.id}" has unknown objective "${key}"`);
    }
    if (variant.maxLocalTransport !== undefined) {
      assert(Number.isInteger(variant.maxLocalTransport) && variant.maxLocalTransport >= 0,
        `variant "${variant.id}".maxLocalTransport must be a non-negative integer`);
    }
    if (variant.tradeoffs !== undefined) {
      assert(Array.isArray(variant.tradeoffs) && variant.tradeoffs.every((item) => typeof item === 'string'),
        `variant "${variant.id}".tradeoffs must be an array of strings`);
    }
  }

  const journey = model.journey;
  assert(Array.isArray(journey) && journey.length > 0, 'routeModel.journey must be a non-empty array');
  const stageSeen = new Set();
  for (let index = 0; index < journey.length; index += 1) {
    const item = journey[index];
    assert(isObject(item), `journey[${index}] must be an object`);
    if (item.type === 'transfer') {
      assert(transferById.has(item.ref), `journey[${index}] references unknown transfer "${item.ref}"`);
    } else if (item.type === 'stage') {
      assert(journey[index - 1]?.type !== 'stage', 'journey must separate consecutive stages with a transfer');
      const stage = stageById.get(item.ref);
      assert(stage !== undefined, `journey[${index}] references unknown stage "${item.ref}"`);
      assert(!stageSeen.has(item.ref), `stage "${item.ref}" is used more than once in journey`);
      stageSeen.add(item.ref);
      const previous = journey[index - 1];
      if (previous?.type === 'transfer') {
        const transfer = transferById.get(previous.ref);
        assert(transfer.to === stage.entryNode, `transfer "${transfer.id}" must end at stage "${stage.id}".entryNode`);
        assert(parseClock(transfer.arrive, `${transfer.id}.arrive`) === parseClock(stage.startAt, `${stage.id}.startAt`),
          `stage "${stage.id}".startAt must equal arrival of transfer "${transfer.id}"`);
      }
      const next = journey[index + 1];
      if (next?.type === 'transfer') {
        const transfer = transferById.get(next.ref);
        const departureNode = stage.exitNode ?? stage.endPlaceId;
        assert(departureNode !== undefined, `stage "${stage.id}" has a following transfer but neither exitNode nor endPlaceId`);
        assert(transfer.from === departureNode, `transfer "${transfer.id}" must start at stage "${stage.id}"'s exit/end node`);
        assert(parseClock(transfer.depart, `${transfer.id}.depart`) >= parseClock(stage.startAt, `${stage.id}.startAt`),
          `transfer "${transfer.id}" cannot depart before its stage starts`);
      }
    } else {
      throw new Error(`journey[${index}].type must be "transfer" or "stage"`);
    }
  }
  assert(stageSeen.size === stageById.size, 'routeModel.journey must include every stage exactly once');

  for (const key of ['before', 'after']) {
    if (model[key] !== undefined) {
      assert(Array.isArray(model[key]), `routeModel.${key} must be an array`);
      model[key].forEach((event, index) => validateEvent(event, `routeModel.${key}[${index}]`));
    }
  }

  if (model.pricing !== undefined) {
    const pricing = model.pricing;
    assert(isObject(pricing), 'routeModel.pricing must be an object');
    if (pricing.travelers !== undefined) {
      assert(Number.isInteger(pricing.travelers) && pricing.travelers > 0, 'routeModel.pricing.travelers must be a positive integer');
    }
    for (const key of ['intercityCnyPerPerson', 'localToCny', 'ticketsCnyPerPerson']) {
      if (pricing[key] !== undefined) {
        assertFiniteNumber(pricing[key], `routeModel.pricing.${key} must be a number`);
        assert(pricing[key] >= 0, `routeModel.pricing.${key} cannot be negative`);
      }
    }
    if (pricing.localToCny !== undefined) assert(pricing.localToCny > 0, 'routeModel.pricing.localToCny must be positive');
    if (pricing.localCurrency !== undefined) {
      assert(typeof pricing.localCurrency === 'string' && pricing.localCurrency.length > 0,
        'routeModel.pricing.localCurrency must be a non-empty currency code such as MOP or CNY');
    }
  }

  return model;
}

function haversineMeters(a, b) {
  const toRad = (degrees) => (degrees * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371008.8 * Math.asin(Math.sqrt(h));
}

function buildNodeCatalog(model) {
  return { ...(model.depots ?? {}), ...model.places };
}

function matrixIndex(model) {
  if (!model.walkMatrix) return undefined;
  return new Map(model.walkMatrix.ids.map((id, index) => [id, index]));
}

function walkingMetrics(model, nodes, index, from, to) {
  const stepMeters = model.stepMeters ?? 0.7;
  const speed = model.walkingSpeedMetersPerMinute ?? 80;
  if (index) {
    const fromIndex = index.get(from);
    const toIndex = index.get(to);
    const meters = model.walkMatrix.meters[fromIndex][toIndex];
    const seconds = model.walkMatrix.durationsSeconds?.[fromIndex]?.[toIndex];
    return { meters, minutes: seconds !== undefined ? seconds / 60 : meters / speed, source: 'matrix' };
  }
  const straight = haversineMeters(nodes[from], nodes[to]);
  const detour = model.straightLineDetourFactor ?? 1.3;
  const meters = straight * detour;
  return { meters, minutes: meters / speed, source: 'haversine' };
}

function createTravelOptions(model, variant, nodes, index) {
  const cache = new Map();
  const allowedModes = new Set(variant.allowedModes ?? ['walk']);
  const alternatives = model.legAlternatives ?? {};
  return (from, to) => {
    const key = `${from}>${to}`;
    if (cache.has(key)) return cache.get(key);
    const walkMetrics = walkingMetrics(model, nodes, index, from, to);
    const options = [{
      mode: 'walk',
      label: '步行',
      minutes: walkMetrics.minutes,
      steps: Math.round(walkMetrics.meters / (model.stepMeters ?? 0.7)),
      costLocal: 0,
      kind: 'transfer',
      isWalk: true,
    }];
    for (const alt of alternatives[key] ?? []) {
      if (!allowedModes.has(alt.mode)) continue;
      options.push({
        mode: alt.mode,
        label: alt.label,
        minutes: alt.durationSeconds !== undefined ? alt.durationSeconds / 60 : walkMetrics.minutes,
        steps: alt.steps ?? 0,
        costLocal: alt.costLocal ?? 0,
        kind: alt.kind ?? 'transit',
        isWalk: false,
        note: alt.note ?? '',
      });
    }
    cache.set(key, options);
    return options;
  };
}

function compareTuples(a, b) {
  for (let index = 0; index < a.length; index += 1) {
    if (a[index] < b[index] - 1e-9) return -1;
    if (a[index] > b[index] + 1e-9) return 1;
  }
  return 0;
}

function objectiveTuple(variant, outcome) {
  const keys = variant.objectives ?? DEFAULT_OBJECTIVES;
  return keys.map((key) => outcome[key]);
}

function addTotals(left, right) {
  return {
    localTransportCost: left.localTransportCost + right.localTransportCost,
    totalSteps: left.totalSteps + right.totalSteps,
    totalMinutes: left.totalMinutes + right.totalMinutes,
    stages: [...left.stages, ...right.stages],
  };
}

function sightEvent(place, placeId, start, end) {
  const event = {
    time: clockRange(start, end),
    title: place.name,
    kind: 'sight',
    placeId,
    detail: place.note || undefined,
  };
  return event;
}

function travelEvent(nodes, from, to, start, end, option, currency) {
  let detail;
  if (option.isWalk) detail = '步行';
  else {
    detail = option.label;
    if (option.costLocal > 0) detail += ` · ${currency} ${option.costLocal}`;
    if (option.note) detail += ` · ${option.note}`;
  }
  const event = {
    time: clockRange(start, end),
    title: `${nodes[from].name} → ${nodes[to].name}`,
    kind: option.kind,
    from,
    to,
    mode: option.mode,
    detail,
  };
  if (option.steps > 0) event.stepsFromPrev = option.steps;
  if (option.costLocal > 0) event.costLocalPerPerson = option.costLocal;
  return event;
}

function visitWithinWindow(place, arrival, dateWeekday) {
  const window = place.window;
  if (window?.closedWeekdays?.length && dateWeekday !== undefined && window.closedWeekdays.includes(dateWeekday)) {
    return { ok: false, reason: 'closed weekday' };
  }
  let start = arrival;
  if (window?.opens !== undefined) {
    const opens = parseClock(window.opens, 'window.opens');
    if (Math.floor(start + 1e-9) < opens) start = opens;
  }
  if (window?.lastEntry !== undefined) {
    const lastEntry = parseClock(window.lastEntry, 'window.lastEntry');
    if (Math.floor(start + 1e-9) > lastEntry) return { ok: false, reason: 'last entry missed' };
  }
  const end = start + place.visitMinutes;
  if (window?.closes !== undefined) {
    const closes = parseClock(window.closes, 'window.closes');
    if (Math.floor(end + 1e-9) > closes) return { ok: false, reason: 'closing time missed' };
  }
  return { ok: true, start, end };
}

function searchStage({ model, stage, variant, nodes, dateWeekday, deadline, travelOptions }) {
  const bestByCost = new Map();
  const budget = variant.maxLocalTransport ?? Infinity;
  const currency = model.pricing?.localCurrency ?? 'CNY';
  const places = model.places;
  const entryPlace = stage.entryPlaceId ? places[stage.entryPlaceId] : undefined;
  const endPlace = stage.endPlaceId ? places[stage.endPlaceId] : undefined;
  const fixedIds = new Set([stage.entryPlaceId, stage.endPlaceId].filter(Boolean));
  const remaining = stage.places.filter((id) => !fixedIds.has(id));
  const startAt = parseClock(stage.startAt, 'stage.startAt');
  const deadlineFloor = deadline?.deadlineFloor;
  const overDeadline = (time) => deadlineFloor !== undefined && Math.floor(time + 1e-9) > deadlineFloor;

  function record(endTime, outcome) {
    if (deadline !== undefined && Math.floor(endTime + 1e-9) > deadline.deadlineFloor) return;
    const totalMinutes = endTime - startAt;
    const candidate = {
      localTransportCost: outcome.localTransportCost,
      totalSteps: outcome.totalSteps,
      totalMinutes,
      stages: [{
        stageId: stage.id,
        label: stage.label,
        order: outcome.order,
        legs: outcome.legs,
        paidLegs: outcome.paidLegs,
        events: outcome.events,
        endAt: endTime,
      }],
    };
    const key = candidate.localTransportCost;
    const existing = bestByCost.get(key);
    if (!existing || compareTuples(objectiveTuple(variant, candidate), objectiveTuple(variant, existing)) < 0) {
      bestByCost.set(key, candidate);
    }
  }

  function finish(currentNode, currentTime, context) {
    if (overDeadline(currentTime)) return;
    if (!stage.exitNode) {
      record(currentTime, context);
      return;
    }
    for (const option of travelOptions(currentNode, stage.exitNode)) {
      const cost = context.localTransportCost + option.costLocal;
      if (cost > budget) continue;
      const end = currentTime + option.minutes;
      if (overDeadline(end)) continue;
      const leg = travelEvent(nodes, currentNode, stage.exitNode, currentTime, end, option, currency);
      record(end, {
        order: context.order,
        legs: [...context.legs, { from: currentNode, to: stage.exitNode, mode: option.mode, label: option.label, minutes: option.minutes, steps: option.steps, costLocal: option.costLocal }],
        paidLegs: option.costLocal > 0 ? [...context.paidLegs, { from: currentNode, to: stage.exitNode, mode: option.mode, label: option.label, costLocal: option.costLocal }] : context.paidLegs,
        events: [...context.events, leg],
        localTransportCost: cost,
        totalSteps: context.totalSteps + option.steps,
      });
    }
  }

  function visitNext(placeId, previousNode, previousTime, context, option, remainingAfter) {
    const place = places[placeId];
    const cost = context.localTransportCost + option.costLocal;
    if (cost > budget) return;
    const arrival = previousTime + option.minutes;
    if (overDeadline(arrival)) return;
    const visit = visitWithinWindow(place, arrival, dateWeekday);
    if (!visit.ok) return;
    if (overDeadline(visit.end)) return;
    const leg = travelEvent(nodes, previousNode, placeId, previousTime, arrival, option, currency);
    const sight = sightEvent(place, placeId, visit.start, visit.end);
    const nextContext = {
      order: [...context.order, placeId],
      legs: [...context.legs, { from: previousNode, to: placeId, mode: option.mode, label: option.label, minutes: option.minutes, steps: option.steps, costLocal: option.costLocal }],
      paidLegs: option.costLocal > 0 ? [...context.paidLegs, { from: previousNode, to: placeId, mode: option.mode, label: option.label, costLocal: option.costLocal }] : context.paidLegs,
      events: [...context.events, leg, sight],
      localTransportCost: cost,
      totalSteps: context.totalSteps + option.steps,
    };
    if (placeId === stage.endPlaceId) {
      finish(placeId, visit.end, nextContext);
    } else {
      dfs(placeId, visit.end, remainingAfter, nextContext);
    }
  }

  function dfs(currentNode, currentTime, remainingIds, context) {
    if (overDeadline(currentTime)) return;
    if (remainingIds.length === 0) {
      if (endPlace) {
        for (const option of travelOptions(currentNode, stage.endPlaceId)) {
          visitNext(stage.endPlaceId, currentNode, currentTime, context, option, []);
        }
      } else {
        finish(currentNode, currentTime, context);
      }
      return;
    }
    for (const nextId of remainingIds) {
      const others = remainingIds.filter((id) => id !== nextId);
      for (const option of travelOptions(currentNode, nextId)) {
        visitNext(nextId, currentNode, currentTime, context, option, others);
      }
    }
  }

  function start() {
    let initial = {
      order: [],
      legs: [],
      paidLegs: [],
      events: [],
      localTransportCost: 0,
      totalSteps: 0,
    };
    let currentNode = stage.entryNode;
    let currentTime = startAt;
    if (entryPlace) {
      const visit = visitWithinWindow(entryPlace, startAt, dateWeekday);
      if (!visit.ok) return;
      initial = {
        ...initial,
        order: [stage.entryPlaceId],
        events: [sightEvent(entryPlace, stage.entryPlaceId, visit.start, visit.end)],
      };
      currentTime = visit.end;
      currentNode = stage.entryPlaceId;
    }
    dfs(currentNode, currentTime, remaining, initial);
  }

  start();
  return { bestByCost };
}

function transferEvent(transfer) {
  return {
    time: `${transfer.depart}–${transfer.arrive}`,
    title: transfer.title || `${transfer.from} → ${transfer.to}`,
    kind: transfer.kind || 'transit',
    detail: transfer.detail || undefined,
    transferId: transfer.id,
  };
}

function selectRecommendedVariant(variants, feasibleVariants) {
  const feasibleIds = new Set(feasibleVariants.map((variant) => variant.id));
  const explicit = variants.find((variant) => variant.recommended && feasibleIds.has(variant.id));
  return explicit || feasibleVariants[0];
}

export function solveModel(model, options = {}) {
  validateRouteModel(model);
  const nodes = buildNodeCatalog(model);
  const index = matrixIndex(model);
  const modelTransferById = new Map((model.transfers ?? []).map((transfer) => [transfer.id, transfer]));
  const modelStageById = new Map(model.stages.map((stage) => [stage.id, stage]));
  const journey = model.journey;
  const stageTiming = new Map(model.stages.map((stage) => {
    const day = stage.day ?? 1;
    const date = dateForDay(options.date, day);
    return [stage.id, { day, date, weekday: dayOfWeek(date) }];
  }));
  const stageDays = journey.filter((item) => item.type === 'stage').map((item) => stageTiming.get(item.ref).day);
  const firstStageDay = stageDays[0] ?? 1;
  const lastStageDay = stageDays[stageDays.length - 1] ?? 1;
  const attachDay = (event, fallbackDay) => {
    const day = Number.isInteger(event.day) ? event.day : fallbackDay;
    const date = dateForDay(options.date, day);
    return { ...event, day, ...(date ? { date } : {}) };
  };
  const transferDays = new Map();
  journey.forEach((item, indexInJourney) => {
    if (item.type !== 'transfer') return;
    const transfer = modelTransferById.get(item.ref);
    if (Number.isInteger(transfer.day)) {
      transferDays.set(indexInJourney, transfer.day);
      return;
    }
    let previousDay;
    let nextDay;
    for (let indexBefore = indexInJourney - 1; indexBefore >= 0; indexBefore -= 1) {
      if (journey[indexBefore].type === 'stage') {
        previousDay = stageTiming.get(journey[indexBefore].ref).day;
        break;
      }
    }
    for (let indexAfter = indexInJourney + 1; indexAfter < journey.length; indexAfter += 1) {
      if (journey[indexAfter].type === 'stage') {
        nextDay = stageTiming.get(journey[indexAfter].ref).day;
        break;
      }
    }
    // A transfer between different days belongs to the day it leads into; a
    // same-day transfer stays on that day. Set transfer.day to override.
    const day = previousDay !== undefined && nextDay !== undefined
      ? (previousDay === nextDay ? previousDay : nextDay)
      : (nextDay ?? previousDay ?? 1);
    transferDays.set(indexInJourney, day);
  });
  const stageDeadlines = new Map();
  for (let indexInJourney = 0; indexInJourney < journey.length; indexInJourney += 1) {
    const item = journey[indexInJourney];
    if (item.type !== 'stage') continue;
    const next = journey[indexInJourney + 1];
    if (next?.type === 'transfer') {
      stageDeadlines.set(item.ref, { transferId: next.ref, deadlineFloor: parseClock(modelTransferById.get(next.ref).depart, 'transfer.depart') });
    }
  }

  const variantAnalyses = [];
  for (const variant of model.variants) {
    const analyses = [];
    for (const stage of model.stages) {
      const travelOptions = createTravelOptions(model, variant, nodes, index);
      const timing = stageTiming.get(stage.id);
      const result = searchStage({
        model,
        stage,
        variant,
        nodes,
        dateWeekday: timing.weekday,
        deadline: stageDeadlines.get(stage.id),
        travelOptions,
      });
      analyses.push({ stageId: stage.id, outcomes: result.bestByCost });
      if (result.bestByCost.size === 0) {
        break;
      }
    }
    variantAnalyses.push({ variant, analyses });
  }

  const totalPoints = model.stages.reduce((sum, stage) => sum + stage.places.length, 0);
  const plans = [];
  const variantReports = [];
  const pricing = {
    travelers: model.pricing?.travelers ?? 1,
    intercityCnyPerPerson: model.pricing?.intercityCnyPerPerson ?? 0,
    localCurrency: model.pricing?.localCurrency ?? 'CNY',
    localToCny: model.pricing?.localToCny ?? 1,
    ticketsCnyPerPerson: model.pricing?.ticketsCnyPerPerson ?? 0,
  };
  const stepsRounding = model.stepsRounding ?? 100;

  for (const variant of model.variants) {
    const analysis = variantAnalyses.find((item) => item.variant.id === variant.id);
    if (analysis.analyses.length !== model.stages.length || analysis.analyses.some((item) => item.outcomes.size === 0)) {
      const empty = analysis.analyses.find((item) => item.outcomes.size === 0);
      const stage = modelStageById.get(empty?.stageId);
      const deadline = empty ? stageDeadlines.get(empty.stageId) : undefined;
      const reason = deadline
        ? `No feasible order for stage "${empty.stageId}" within its opening windows and the ${empty ? modelTransferById.get(deadline.transferId).depart : ''} transfer deadline.`
        : `No feasible order for stage "${empty?.stageId ?? 'unknown'}" within its opening windows.`;
      variantReports.push({ id: variant.id, name: variant.name || variant.id, feasible: false, reason, stageId: empty?.stageId });
      continue;
    }
    const budget = variant.maxLocalTransport ?? Infinity;
    let accumulated = new Map([[0, { localTransportCost: 0, totalSteps: 0, totalMinutes: 0, stages: [] }]]);
    for (const stageAnalysis of analysis.analyses) {
      const next = new Map();
      for (const base of accumulated.values()) {
        for (const [cost, stageOutcome] of stageAnalysis.outcomes) {
          const totalCost = base.localTransportCost + cost;
          if (totalCost > budget) continue;
          const candidate = addTotals(base, stageOutcome);
          const existing = next.get(totalCost);
          if (!existing || compareTuples(objectiveTuple(variant, candidate), objectiveTuple(variant, existing)) < 0) {
            next.set(totalCost, candidate);
          }
        }
      }
      accumulated = next;
      if (accumulated.size === 0) break;
    }
    if (accumulated.size === 0) {
      variantReports.push({
        id: variant.id,
        name: variant.name || variant.id,
        feasible: false,
        reason: `No combination of stages fits maxLocalTransport ${variant.maxLocalTransport}.`,
      });
      continue;
    }
    let best;
    for (const candidate of accumulated.values()) {
      if (!best || compareTuples(objectiveTuple(variant, candidate), objectiveTuple(variant, best)) < 0) best = candidate;
    }
    const itinerary = (model.before ?? []).map((event) => attachDay(event, firstStageDay));
    journey.forEach((item, indexInJourney) => {
      if (item.type === 'transfer') {
        itinerary.push(attachDay(transferEvent(modelTransferById.get(item.ref)), transferDays.get(indexInJourney)));
      } else {
        const stageResult = best.stages.find((stage) => stage.stageId === item.ref);
        const day = stageTiming.get(item.ref).day;
        itinerary.push(...stageResult.events.map((event) => attachDay(event, day)));
      }
    });
    itinerary.push(...(model.after ?? []).map((event) => attachDay(event, lastStageDay)));

    const localTransportCost = best.localTransportCost;
    const localTransportCny = roundTo(localTransportCost * pricing.localToCny, 2);
    const costPerPerson = roundTo(pricing.intercityCnyPerPerson + pricing.ticketsCnyPerPerson + localTransportCny, 1);
    const costGroup = roundTo(costPerPerson * pricing.travelers, 2);
    const stepsExact = best.totalSteps;
    const steps = Math.round(stepsExact / stepsRounding) * stepsRounding;
    const paidLegs = best.stages.flatMap((stage) => stage.paidLegs);
    const paidLabelGroups = new Map();
    for (const leg of paidLegs) paidLabelGroups.set(leg.label, (paidLabelGroups.get(leg.label) ?? 0) + 1);
    let paidBadge;
    if (paidLegs.length === 0) paidBadge = `当地交通 ${pricing.localCurrency} 0`;
    else if (paidLabelGroups.size === 1) {
      const [label, count] = [...paidLabelGroups.entries()][0];
      paidBadge = `${label} × ${count}`;
    } else {
      paidBadge = `付费路段 ${paidLegs.length} 段`;
    }
    const summary = variant.summary || `${variant.name || variant.id}：按模型约束得到的确定性路线。`;
    const plan = {
      id: variant.id,
      name: variant.name || variant.id,
      recommended: Boolean(variant.recommended),
      points: totalPoints,
      steps,
      stepsExact,
      localTransport: localTransportCost > 0 ? `${pricing.localCurrency} ${localTransportCost}/人` : `${pricing.localCurrency} 0`,
      localTransportCost,
      localCurrency: pricing.localCurrency,
      tickets: `¥${pricing.ticketsCnyPerPerson}`,
      costCnyPerPerson: costPerPerson,
      costCnyGroup: costGroup,
      badges: [`${totalPoints}/${totalPoints} 个点`, `约${formatInteger(steps)}步`, paidBadge],
      summary,
      tradeoffs: variant.tradeoffs ?? [],
      itinerary,
      solver: {
        objectives: variant.objectives ?? DEFAULT_OBJECTIVES,
        stepsExact,
        stepsRounded: steps,
        localTransportCost,
        localTransportCny,
        localCurrency: pricing.localCurrency,
        paidLegs,
        stageRoutes: best.stages.map((stage) => {
          const timing = stageTiming.get(stage.stageId);
          return {
            stageId: stage.stageId,
            order: [...stage.order],
            day: timing.day,
            ...(timing.date ? { date: timing.date } : {}),
          };
        }),
        modelVersion: model.version ?? 1,
      },
    };
    plans.push(plan);
    variantReports.push({
      id: variant.id,
      name: variant.name || variant.id,
      feasible: true,
      points: totalPoints,
      steps,
      stepsExact,
      localTransportCost,
      costCnyPerPerson: costPerPerson,
      paidLegs: paidLegs.length,
    });
  }

  const recommendedVariant = selectRecommendedVariant(model.variants, plans.map((plan) => model.variants.find((variant) => variant.id === plan.id)).filter(Boolean));
  const recommendedPlan = recommendedVariant ? plans.find((plan) => plan.id === recommendedVariant.id) : undefined;
  return {
    totalPoints,
    plans,
    recommendedPlanId: recommendedPlan?.id ?? null,
    itinerary: recommendedPlan?.itinerary ?? [],
    reports: variantReports,
  };
}

export const plannerInternals = {
  parseClock,
  formatClock,
  clockRange,
  haversineMeters,
  walkingMetrics,
  validateRouteModel,
};
