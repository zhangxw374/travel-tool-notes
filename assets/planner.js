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
const DEFAULT_MAX_SEARCH_NODES = 2_000_000;
const DEFAULT_MAX_SEARCH_MS = 1000;

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function assertFiniteNumber(value, message) {
  assert(typeof value === 'number' && Number.isFinite(value), message);
}

function monotonicNow() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function createSearchBudget(options) {
  const maxSearchNodes = options.maxSearchNodes === undefined ? DEFAULT_MAX_SEARCH_NODES : options.maxSearchNodes;
  const maxSearchMs = options.maxSearchMs === undefined ? DEFAULT_MAX_SEARCH_MS : options.maxSearchMs;
  assert(maxSearchNodes === Infinity || (Number.isInteger(maxSearchNodes) && maxSearchNodes >= 0),
    'options.maxSearchNodes must be a non-negative integer or Infinity');
  assert(maxSearchMs === Infinity || (typeof maxSearchMs === 'number' && Number.isFinite(maxSearchMs) && maxSearchMs >= 0),
    'options.maxSearchMs must be a non-negative number or Infinity');
  const startedAt = monotonicNow();
  const budget = {
    maxSearchNodes,
    maxSearchMs,
    nodesVisited: 0,
    limited: false,
    limitReason: null,
    elapsedMs: () => Math.max(0, monotonicNow() - startedAt),
    check() {
      if (budget.limited) return false;
      if (budget.nodesVisited >= budget.maxSearchNodes) {
        budget.limited = true;
        budget.limitReason = 'maxSearchNodes';
        return false;
      }
      if (budget.elapsedMs() >= budget.maxSearchMs) {
        budget.limited = true;
        budget.limitReason = 'maxSearchMs';
        return false;
      }
      return true;
    },
    visit() {
      if (!budget.check()) return false;
      budget.nodesVisited += 1;
      return true;
    },
  };
  return budget;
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

function stageDayNumber(stage) {
  return Number.isInteger(stage.day) ? stage.day : 1;
}

function absoluteClock(day, clockText, label) {
  return (day - 1) * 1440 + parseClock(clockText, label);
}

function resolveTransferDay(transfer, previousStageDay, nextStageDay) {
  if (Number.isInteger(transfer.day)) return transfer.day;
  if (previousStageDay !== undefined && nextStageDay !== undefined) {
    return previousStageDay === nextStageDay ? previousStageDay : nextStageDay;
  }
  return nextStageDay ?? previousStageDay ?? 1;
}

function resolvedTransferDay(journey, indexInJourney, transferById, stageById) {
  const transfer = transferById.get(journey[indexInJourney]?.ref);
  if (!transfer) return undefined;
  if (Number.isInteger(transfer.day)) return transfer.day;
  let previousDay;
  let nextDay;
  for (let index = indexInJourney - 1; index >= 0; index -= 1) {
    if (journey[index].type === 'stage') {
      const stage = stageById.get(journey[index].ref);
      if (stage) previousDay = stageDayNumber(stage);
      break;
    }
  }
  for (let index = indexInJourney + 1; index < journey.length; index += 1) {
    if (journey[index].type === 'stage') {
      const stage = stageById.get(journey[index].ref);
      if (stage) nextDay = stageDayNumber(stage);
      break;
    }
  }
  return resolveTransferDay(transfer, previousDay, nextDay);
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
  if (model.date !== undefined) {
    assert(validIsoDate(model.date), 'routeModel.date must be a valid calendar date (YYYY-MM-DD)');
  }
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
  if (model.straightLineDetourFactor !== undefined) {
    assertFiniteNumber(model.straightLineDetourFactor, 'routeModel.straightLineDetourFactor must be a number');
    assert(model.straightLineDetourFactor > 0, 'routeModel.straightLineDetourFactor must be positive');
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
  const skippedPlaces = new Set();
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
    if (stage.fixedOrder !== undefined) {
      assert(Array.isArray(stage.fixedOrder), `stage "${stage.id}".fixedOrder must be an array`);
      assert(stage.fixedOrder.length === stage.places.length, `stage "${stage.id}".fixedOrder must list every place exactly once`);
      assert(new Set(stage.fixedOrder).size === stage.fixedOrder.length, `stage "${stage.id}".fixedOrder contains duplicates`);
      for (const placeId of stage.fixedOrder) {
        assert(stage.places.includes(placeId), `stage "${stage.id}".fixedOrder references a place not in stage.places: "${placeId}"`);
      }
      if (stage.entryPlaceId !== undefined) {
        assert(stage.fixedOrder[0] === stage.entryPlaceId, `stage "${stage.id}".fixedOrder must start with its entryPlaceId`);
      }
      if (stage.endPlaceId !== undefined) {
        assert(stage.fixedOrder[stage.fixedOrder.length - 1] === stage.endPlaceId,
          `stage "${stage.id}".fixedOrder must end with its endPlaceId`);
      }
    }
    if (stage.skippedPlaces !== undefined) {
      assert(Array.isArray(stage.skippedPlaces), `stage "${stage.id}".skippedPlaces must be an array`);
      for (const entry of stage.skippedPlaces) {
        assert(isObject(entry), `stage "${stage.id}".skippedPlaces entries must be objects`);
        assert(typeof entry.id === 'string' && entry.id.length > 0, `stage "${stage.id}".skippedPlaces entry id is required`);
        assert(Object.prototype.hasOwnProperty.call(places, entry.id),
          `stage "${stage.id}".skippedPlaces references unknown place "${entry.id}"`);
        assert(!stage.places.includes(entry.id), `stage "${stage.id}".skippedPlaces cannot include an active place "${entry.id}"`);
        assert(Number.isInteger(entry.index) && entry.index >= 0,
          `stage "${stage.id}".skippedPlaces entry index must be a non-negative integer`);
        assert(!skippedPlaces.has(entry.id), `place "${entry.id}" appears in skippedPlaces more than once`);
        skippedPlaces.add(entry.id);
      }
    }
    stageById.set(stage.id, stage);
  }
  for (const placeId of skippedPlaces) {
    assert(!seenPlaces.has(placeId), `place "${placeId}" cannot be both active and skipped`);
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
  const transferDayAt = (indexInJourney) => resolvedTransferDay(journey, indexInJourney, transferById, stageById);
  for (let index = 0; index < journey.length; index += 1) {
    const item = journey[index];
    assert(isObject(item), `journey[${index}] must be an object`);
    if (item.type === 'transfer') {
      assert(transferById.has(item.ref), `journey[${index}] references unknown transfer "${item.ref}"`);
      const previous = journey[index - 1];
      if (previous?.type === 'transfer') {
        const previousTransfer = transferById.get(previous.ref);
        const transfer = transferById.get(item.ref);
        assert(previousTransfer.to === transfer.from,
          `transfer "${previousTransfer.id}" must end where transfer "${transfer.id}" starts`);
        assert(absoluteClock(transferDayAt(index), transfer.depart, `${transfer.id}.depart`)
          >= absoluteClock(transferDayAt(index - 1), previousTransfer.arrive, `${previousTransfer.id}.arrive`),
          `transfer "${transfer.id}" cannot depart before transfer "${previousTransfer.id}" arrives`);
      }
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
        assert(absoluteClock(transferDayAt(index - 1), transfer.arrive, `${transfer.id}.arrive`)
          === absoluteClock(stageDayNumber(stage), stage.startAt, `${stage.id}.startAt`),
          `stage "${stage.id}".startAt must equal arrival of transfer "${transfer.id}"`);
      }
      const next = journey[index + 1];
      if (next?.type === 'transfer') {
        assert(transferById.has(next.ref), `journey[${index + 1}] references unknown transfer "${next.ref}"`);
        const transfer = transferById.get(next.ref);
        const departureNode = stage.exitNode ?? stage.endPlaceId;
        assert(departureNode !== undefined, `stage "${stage.id}" has a following transfer but neither exitNode nor endPlaceId`);
        assert(transfer.from === departureNode, `transfer "${transfer.id}" must start at stage "${stage.id}"'s exit/end node`);
        assert(absoluteClock(transferDayAt(index + 1), transfer.depart, `${transfer.id}.depart`)
          >= absoluteClock(stageDayNumber(stage), stage.startAt, `${stage.id}.startAt`),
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

function visitWithinWindow(place, arrival, dateWeekday, dayOffset = 0) {
  const window = place.window;
  if (window?.closedWeekdays?.length && dateWeekday !== undefined && window.closedWeekdays.includes(dateWeekday)) {
    return { ok: false, reason: 'closed weekday' };
  }
  let start = arrival;
  if (window?.opens !== undefined) {
    const opens = dayOffset + parseClock(window.opens, 'window.opens');
    if (Math.floor(start + 1e-9) < opens) start = opens;
  }
  if (window?.lastEntry !== undefined) {
    const lastEntry = dayOffset + parseClock(window.lastEntry, 'window.lastEntry');
    if (Math.floor(start + 1e-9) > lastEntry) return { ok: false, reason: 'last entry missed' };
  }
  const end = start + place.visitMinutes;
  if (window?.closes !== undefined) {
    const closes = dayOffset + parseClock(window.closes, 'window.closes');
    if (Math.floor(end + 1e-9) > closes) return { ok: false, reason: 'closing time missed' };
  }
  return { ok: true, start, end };
}

function searchStage({ model, stage, variant, nodes, dateWeekday, dayOffset = 0, stageStart, deadline, travelOptions, search }) {
  const bestByCost = new Map();
  const budget = variant.maxLocalTransport ?? Infinity;
  const currency = model.pricing?.localCurrency ?? 'CNY';
  const places = model.places;
  const entryPlace = stage.entryPlaceId ? places[stage.entryPlaceId] : undefined;
  const endPlace = stage.endPlaceId ? places[stage.endPlaceId] : undefined;
  const fixedIds = new Set([stage.entryPlaceId, stage.endPlaceId].filter(Boolean));
  const fixedOrder = Array.isArray(stage.fixedOrder) ? stage.fixedOrder : null;
  const remaining = (fixedOrder ?? stage.places).filter((id) => !fixedIds.has(id));
  const startAt = stageStart ?? parseClock(stage.startAt, 'stage.startAt');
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
    if (!search.check()) return;
    if (overDeadline(currentTime)) return;
    if (!stage.exitNode) {
      record(currentTime, context);
      return;
    }
    for (const option of travelOptions(currentNode, stage.exitNode)) {
      if (!search.check()) return;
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
    if (!search.check()) return;
    const place = places[placeId];
    const cost = context.localTransportCost + option.costLocal;
    if (cost > budget) return;
    const arrival = previousTime + option.minutes;
    if (overDeadline(arrival)) return;
    const visit = visitWithinWindow(place, arrival, dateWeekday, dayOffset);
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
    if (!search.visit()) return;
    if (overDeadline(currentTime)) return;
    if (remainingIds.length === 0) {
      if (endPlace) {
        for (const option of travelOptions(currentNode, stage.endPlaceId)) {
          if (!search.check()) return;
          visitNext(stage.endPlaceId, currentNode, currentTime, context, option, []);
        }
      } else {
        finish(currentNode, currentTime, context);
      }
      return;
    }
    const nextIds = fixedOrder ? remainingIds.slice(0, 1) : remainingIds;
    for (const nextId of nextIds) {
      if (!search.check()) return;
      const others = remainingIds.filter((id) => id !== nextId);
      for (const option of travelOptions(currentNode, nextId)) {
        if (!search.check()) return;
        visitNext(nextId, currentNode, currentTime, context, option, others);
      }
    }
  }

  function start() {
    if (!search.check()) return;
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
      const visit = visitWithinWindow(entryPlace, startAt, dateWeekday, dayOffset);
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
  return { bestByCost, limited: search.limited, complete: !search.limited };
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

function combineStageOutcomes(variant, analyses, stageCount) {
  if (analyses.length !== stageCount) return { state: 'incomplete' };
  if (analyses.some((item) => item.outcomes.size === 0)) return { state: 'infeasible' };
  const budget = variant.maxLocalTransport ?? Infinity;
  let accumulated = new Map([[0, { localTransportCost: 0, totalSteps: 0, totalMinutes: 0, stages: [] }]]);
  for (const stageAnalysis of analyses) {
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
    return {
      state: 'infeasible',
      reason: `No combination of stages fits maxLocalTransport ${variant.maxLocalTransport}.`,
    };
  }
  let best;
  for (const candidate of accumulated.values()) {
    if (!best || compareTuples(objectiveTuple(variant, candidate), objectiveTuple(variant, best)) < 0) best = candidate;
  }
  return { state: 'feasible', accumulated, best };
}

export function solveModel(model, options = {}) {
  validateRouteModel(model);
  const dateText = options.date !== undefined ? options.date : model.date;
  if (dateText !== undefined) {
    assert(validIsoDate(dateText), 'options.date must be a valid calendar date (YYYY-MM-DD)');
  }
  const hasClosedWeekdays = Object.values(model.places).some((place) => place.window?.closedWeekdays?.length);
  assert(dateText !== undefined || !hasClosedWeekdays,
    'route date is required to check closedWeekdays; pass options.date or set routeModel.date');
  const nodes = buildNodeCatalog(model);
  const index = matrixIndex(model);
  const modelTransferById = new Map((model.transfers ?? []).map((transfer) => [transfer.id, transfer]));
  const modelStageById = new Map(model.stages.map((stage) => [stage.id, stage]));
  const journey = model.journey;
  const stageTiming = new Map(model.stages.map((stage) => {
    const day = stageDayNumber(stage);
    const date = dateForDay(dateText, day);
    const dayOffset = (day - 1) * 1440;
    return [stage.id, {
      day,
      date,
      weekday: dayOfWeek(date),
      dayOffset,
      startAbsolute: dayOffset + parseClock(stage.startAt, `${stage.id}.startAt`),
    }];
  }));
  const stageDays = journey.filter((item) => item.type === 'stage').map((item) => stageTiming.get(item.ref).day);
  const firstStageDay = stageDays[0] ?? 1;
  const lastStageDay = stageDays[stageDays.length - 1] ?? 1;
  const attachDay = (event, fallbackDay) => {
    const day = Number.isInteger(event.day) ? event.day : fallbackDay;
    const date = dateForDay(dateText, day);
    return { ...event, day, ...(date ? { date } : {}) };
  };
  const transferDays = new Map();
  journey.forEach((item, indexInJourney) => {
    if (item.type !== 'transfer') return;
    // A transfer between different days belongs to the day it leads into; a
    // same-day transfer stays on that day. Set transfer.day to override.
    transferDays.set(indexInJourney, resolvedTransferDay(journey, indexInJourney, modelTransferById, modelStageById));
  });
  const stageDeadlines = new Map();
  for (let indexInJourney = 0; indexInJourney < journey.length; indexInJourney += 1) {
    const item = journey[indexInJourney];
    if (item.type !== 'stage') continue;
    const next = journey[indexInJourney + 1];
    if (next?.type === 'transfer') {
      const transfer = modelTransferById.get(next.ref);
      stageDeadlines.set(item.ref, {
        transferId: next.ref,
        deadlineFloor: absoluteClock(transferDays.get(indexInJourney + 1), transfer.depart, 'transfer.depart'),
      });
    }
  }

  const search = createSearchBudget(options);
  const variantAnalyses = [];
  for (const variant of model.variants) {
    const nodeStart = search.nodesVisited;
    const analyses = [];
    let searched = false;
    let variantLimited = false;
    if (search.limited) {
      variantLimited = true;
    } else {
      searched = true;
      for (const stage of model.stages) {
        if (search.limited) {
          variantLimited = true;
          break;
        }
        const travelOptions = createTravelOptions(model, variant, nodes, index);
        const timing = stageTiming.get(stage.id);
        const result = searchStage({
          model,
          stage,
          variant,
          nodes,
          dateWeekday: timing.weekday,
          dayOffset: timing.dayOffset,
          stageStart: timing.startAbsolute,
          deadline: stageDeadlines.get(stage.id),
          travelOptions,
          search,
        });
        analyses.push({ stageId: stage.id, outcomes: result.bestByCost });
        if (result.limited) {
          variantLimited = true;
          break;
        }
        if (result.bestByCost.size === 0) {
          break;
        }
      }
    }
    variantAnalyses.push({
      variant,
      analyses,
      searched,
      limited: variantLimited || search.limited,
      nodesVisited: search.nodesVisited - nodeStart,
    });
    if (search.limited) break;
  }
  for (const variant of model.variants) {
    if (variantAnalyses.some((item) => item.variant.id === variant.id)) continue;
    variantAnalyses.push({ variant, analyses: [], searched: false, limited: true, nodesVisited: 0 });
  }

  const totalPoints = model.stages.reduce((sum, stage) => sum + stage.places.length, 0);
  const plans = [];
  const variantReports = [];
  const localCurrency = model.pricing?.localCurrency ?? 'CNY';
  const localCurrencyIsCny = /^(?:CNY|RMB|CNH|人民币)$/i.test(String(localCurrency).trim());
  const optionTravelers = Number.isInteger(options.travelers) && options.travelers > 0 ? options.travelers : null;
  const pricing = {
    travelers: optionTravelers ?? model.pricing?.travelers ?? 1,
    intercityCnyPerPerson: model.pricing?.intercityCnyPerPerson ?? 0,
    localCurrency,
    localToCny: model.pricing?.localToCny !== undefined
      ? model.pricing.localToCny
      : (localCurrencyIsCny ? 1 : null),
    ticketsCnyPerPerson: model.pricing?.ticketsCnyPerPerson ?? 0,
  };
  const stepsRounding = model.stepsRounding ?? 100;

  let feasiblePlanFound = false;
  for (const variant of model.variants) {
    const analysis = variantAnalyses.find((item) => item.variant.id === variant.id);
    const searched = Boolean(analysis?.searched);
    const variantComplete = searched && !analysis?.limited;
    const variantLimited = !variantComplete;
    const reportBase = {
      id: variant.id,
      name: variant.name || variant.id,
      complete: variantComplete,
      limited: variantLimited,
      provenOptimal: false,
      limitReason: variantLimited ? (search.limitReason ?? 'budget') : null,
      nodesVisited: analysis?.nodesVisited ?? 0,
      searched,
    };

    if (variantLimited) {
      const combination = searched && analysis.analyses.length === model.stages.length
        ? combineStageOutcomes(variant, analysis.analyses, model.stages.length)
        : { state: 'incomplete' };
      const candidateFound = combination.state === 'feasible';
      feasiblePlanFound = feasiblePlanFound || candidateFound;
      const limit = search.limitReason || 'budget';
      variantReports.push({
        ...reportBase,
        feasible: candidateFound ? true : null,
        reason: candidateFound
          ? `搜索预算耗尽（${limit}），已找到可行候选但搜索未完成，不能证明最优，因此未返回方案。`
          : `搜索预算耗尽（${limit}），搜索未完成，不能判定为不可行。`,
      });
      continue;
    }

    const empty = analysis.analyses.find((item) => item.outcomes.size === 0);
    if (analysis.analyses.length !== model.stages.length || empty) {
      const deadline = empty ? stageDeadlines.get(empty.stageId) : undefined;
      const reason = deadline
        ? `No feasible order for stage "${empty.stageId}" within its opening windows and the ${empty ? modelTransferById.get(deadline.transferId).depart : ''} transfer deadline.`
        : `No feasible order for stage "${empty?.stageId ?? 'unknown'}" within its opening windows.`;
      variantReports.push({ ...reportBase, feasible: false, reason, stageId: empty?.stageId });
      continue;
    }

    const combination = combineStageOutcomes(variant, analysis.analyses, model.stages.length);
    if (combination.state !== 'feasible') {
      variantReports.push({
        ...reportBase,
        feasible: false,
        reason: combination.reason ?? `No combination of stages fits maxLocalTransport ${variant.maxLocalTransport}.`,
      });
      continue;
    }
    feasiblePlanFound = true;
    if (search.limited) {
      variantReports.push({
        ...reportBase,
        feasible: true,
        reason: `该方案搜索已完成，但其他方案搜索受预算限制（${search.limitReason}），整体结果未证明最优，因此未返回方案。`,
      });
      continue;
    }
    const best = combination.best;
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
    const localTransportCny = pricing.localToCny === null
      ? (localTransportCost > 0 ? null : 0)
      : roundTo(localTransportCost * pricing.localToCny, 2);
    const costPerPerson = localTransportCny === null
      ? null
      : roundTo(pricing.intercityCnyPerPerson + pricing.ticketsCnyPerPerson + localTransportCny, 1);
    const costGroup = costPerPerson === null ? null : roundTo(costPerPerson * pricing.travelers, 2);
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
      travelers: pricing.travelers,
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
        travelers: pricing.travelers,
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
        provenOptimal: true,
      },
    };
    plans.push(plan);
    variantReports.push({
      ...reportBase,
      feasible: true,
      provenOptimal: true,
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
  const searchInfo = {
    complete: !search.limited,
    limited: search.limited,
    provenOptimal: !search.limited && plans.length > 0,
    limitReason: search.limited ? search.limitReason : null,
    nodesVisited: search.nodesVisited,
    maxSearchNodes: search.maxSearchNodes,
    maxSearchMs: search.maxSearchMs,
    elapsedMs: Math.round(search.elapsedMs()),
    feasibleFound: feasiblePlanFound,
  };
  return {
    totalPoints,
    plans,
    recommendedPlanId: recommendedPlan?.id ?? null,
    itinerary: recommendedPlan?.itinerary ?? [],
    reports: variantReports,
    search: searchInfo,
    searchLimited: searchInfo.limited,
    searchComplete: searchInfo.complete,
  };
}

function planningText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function planningHeadcount(planning) {
  if (!planning || typeof planning !== 'object') return 0;
  let total = 0;
  for (const key of ['adults', 'children', 'elderly']) {
    const value = Number(planning[key]);
    if (Number.isFinite(value) && value > 0) total += value;
  }
  return total;
}

function finiteAmount(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim()) {
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }
  return null;
}

function planningClock(value) {
  const text = planningText(value);
  const match = text.match(/(?:^|[^\d])([01]?\d|2[0-3])[:：]([0-5]\d)(?!\d)/);
  if (!match) return undefined;
  return Number(match[1]) * 60 + Number(match[2]);
}

function planningTimeRange(value) {
  const times = [];
  const pattern = /(?:^|[^\d])([01]?\d|2[0-3])[:：]([0-5]\d)(?!\d)/g;
  const text = String(value ?? '');
  let match;
  while ((match = pattern.exec(text)) !== null) {
    times.push(Number(match[1]) * 60 + Number(match[2]));
  }
  if (!times.length) return undefined;
  const start = times[0];
  const end = times[times.length - 1];
  return { start, end, overnight: end < start };
}

function normalizePlanningName(value) {
  return String(value ?? '').replace(/\s+/g, '').toLowerCase();
}

function requirementTerms(value, protectedNames = []) {
  const text = planningText(value);
  if (!text) return [];
  const replacements = [];
  let working = text;
  const names = [...new Set(protectedNames.map((name) => planningText(name)).filter(Boolean))]
    .sort((left, right) => right.length - left.length);
  for (const name of names) {
    if (!working.includes(name)) continue;
    const token = `\uE000${replacements.length}\uE001`;
    replacements.push(name);
    working = working.split(name).join(token);
  }
  const restore = (item) => {
    let restored = item.trim();
    for (let index = 0; index < replacements.length; index += 1) {
      restored = restored.split(`\uE000${index}\uE001`).join(replacements[index]);
    }
    return restored;
  };
  return working
    .split(/[、,，;；\n/|｜／]+|以及|还有|和|与|及|跟|&|＋|\+/)
    .flatMap((part) => part.split(/\s+and\s+/i))
    .flatMap((part) => part.split(/\s+/))
    .map(restore)
    .filter(Boolean);
}

function termMatchesNames(term, names) {
  const needle = normalizePlanningName(term);
  if (!needle) return false;
  return names.some((name) => name.includes(needle) || needle.includes(name));
}

function magnitudeMultiplier(value) {
  if (value === '万') return 10000;
  if (value === '千') return 1000;
  if (value === '百') return 100;
  return 1;
}

function parsePlanningBudget(value) {
  const text = planningText(value);
  if (!text) return null;
  if (/(不含|除去|扣除|另算|不计算)/.test(text)) {
    return { ok: false, reason: '预算描述含排除项（如不含大交通），无法直接与方案总价比较' };
  }
  // Do not rely on a finite list of foreign currency names. Remove only the
  // number and unambiguous RMB/qualifier words; any unexplained currency or
  // qualifier left over makes the budget impossible to compare safely.
  const residue = text
    .replace(/\d[\d,]*(?:\.\d+)?/g, ' ')
    .replace(/[¥￥]|总预算|预算|人民币|CNY|RMB|CNH|每个人|每位|每人|人均|一共|总共|总计|合计|全部|整趟|整个行程|行程|旅行|大概|大约|约|上下|左右|以内|以下|上限|最多|不超过|封顶|最高|块钱|元|块|钱|万|千|百|整|人|日|天|内|余|多|为|是|[，,。.;；:：、/／()（）\-–—~～\s]/gi, '');
  if (residue) {
    return { ok: false, reason: '预算描述含有无法可靠识别为人民币的币种或限定词' };
  }
  const prefix = text.match(/(?:¥|￥|CNY|RMB|人民币)\s*(\d[\d,]*(?:\.\d+)?)\s*(万|千|百)?/i);
  const suffix = text.match(/(\d[\d,]*(?:\.\d+)?)\s*(万|千|百)?\s*(?:元|块|CNY|RMB|人民币)/i);
  let amount;
  const match = prefix || suffix;
  if (match) {
    amount = Number(match[1].replaceAll(',', '')) * magnitudeMultiplier(match[2]);
  } else {
    const numbers = [...text.matchAll(/\d[\d,]*(?:\.\d+)?/g)];
    if (numbers.length !== 1) {
      return { ok: false, reason: '无法唯一识别预算金额，请写成“5000 元”或“人均 1000 元”' };
    }
    const single = text.match(/(\d[\d,]*(?:\.\d+)?)\s*(万|千|百)?/);
    amount = Number(single[1].replaceAll(',', '')) * magnitudeMultiplier(single[2]);
  }
  if (!Number.isFinite(amount) || amount < 0) return { ok: false, reason: '预算金额不是有效数字' };
  const perPerson = /(人均|每人|每个人|每位|\/人|一人)/.test(text);
  return { ok: true, amount, scope: perPerson ? 'perPerson' : 'total' };
}

function parsePlanningWalkLimit(value) {
  const text = planningText(value);
  if (!text) return null;
  const daily = /(每天|每日|一天|日均)/.test(text);
  const total = /(全程|总共|合计|全部行程|整个行程|整趟|一趟|总)/.test(text);
  if (daily && total) {
    return { ok: false, reason: '同时出现每天与全程步行限制，无法确定按天还是按全程核对' };
  }
  const matches = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(万)?\s*(公里|km|千米|步)/gi)];
  if (!matches.length) return { ok: false, reason: '无法识别步行上限，请写成“8 公里”或“10000 步”' };
  const limits = [];
  for (const match of matches) {
    let amount = Number(match[1]);
    if (match[2]) amount *= 10000;
    if (!Number.isFinite(amount) || amount < 0) return { ok: false, reason: '步行上限不是有效数字' };
    const unit = match[3].toLowerCase();
    limits.push(unit === '步'
      ? { kind: 'steps', steps: amount, source: `${Math.round(amount)} 步` }
      : { kind: 'distance', km: amount, source: `${amount} 公里` });
  }
  return {
    ok: true,
    scope: total ? 'total' : 'daily',
    limits,
    source: limits.map((limit) => limit.source).join('、'),
  };
}

function auditSummary(checks, manual, advisory, planId, date) {
  const counts = { pass: 0, fail: 0, unverified: 0, manual: manual.length, advisory: advisory.length };
  for (const check of checks) counts[check.status] += 1;
  const autoStatus = counts.fail > 0 ? 'fail' : counts.unverified > 0 ? 'unverified' : 'pass';
  const status = autoStatus === 'fail'
    ? 'fail'
    : autoStatus === 'unverified'
      ? 'unverified'
      : manual.length
        ? 'partial'
        : 'pass';
  return { status, complete: status === 'pass', autoStatus, counts, checks, manual, advisory, planId, date };
}

export function auditPlanAgainstPlanning(plan, trip) {
  if (!plan || !trip?.planning) return null;
  const planning = trip.planning;
  const model = trip.routeModel ?? {};
  const places = model.places ?? {};
  const stages = Array.isArray(model.stages) ? model.stages : [];
  const events = Array.isArray(plan.itinerary) ? plan.itinerary : [];
  const checks = [];
  const manual = [];
  const advisory = [];
  const add = (id, label, status, detail) => checks.push({ id, label, status, detail });
  const stageDays = stages.map((stage) => (Number.isInteger(stage.day) ? stage.day : 1));
  const plannedDays = Number.isInteger(planning.days) && planning.days >= 1 ? planning.days : 1;
  const dayGroups = new Map();
  for (const event of events) {
    if (!Number.isInteger(event?.day)) continue;
    if (!dayGroups.has(event.day)) dayGroups.set(event.day, []);
    dayGroups.get(event.day).push(event);
  }
  const eventDays = new Set(dayGroups.keys());

  const missingDays = Array.from({ length: plannedDays }, (_, index) => index + 1)
    .filter((day) => !eventDays.has(day));
  const extraDays = [...eventDays].filter((day) => day > plannedDays || day < 1);
  if (missingDays.length || extraDays.length) {
    const parts = [];
    if (missingDays.length) parts.push(`缺少第 ${missingDays.join('、')} 天`);
    if (extraDays.length) parts.push(`多出第 ${extraDays.join('、')} 天`);
    add('days', '行程天数覆盖', 'fail', `行程为 ${plannedDays} 天，方案${parts.join('，')}`);
  } else {
    add('days', '行程天数覆盖', 'pass', `第 1–${plannedDays} 天都有行程事件`);
  }

  const dateIssues = [];
  for (const event of events) {
    if (!Number.isInteger(event?.day) || !event.date) {
      dateIssues.push('存在没有日期的事件');
      break;
    }
    const expected = dateForDay(trip.date, event.day);
    if (!expected || event.date !== expected) {
      dateIssues.push(`第 ${event.day} 天日期应为 ${expected ?? '有效日期'}`);
    }
  }
  if (!events.length) add('dates', '逐日日期', 'unverified', '方案没有行程事件');
  else if (dateIssues.length) add('dates', '逐日日期', 'fail', [...new Set(dateIssues)].slice(0, 3).join('；'));
  else add('dates', '逐日日期', 'pass', `所有事件日期与 ${trip.date} 的第 day 天一致`);

  const timeIssueList = (limit, mode) => {
    const issues = [];
    const unparsed = [];
    for (let day = 1; day <= plannedDays; day += 1) {
      for (const event of dayGroups.get(day) ?? []) {
        const range = planningTimeRange(event.time);
        if (!range) {
          unparsed.push(`第 ${day} 天「${event.title || '未命名事件'}」的时间无法解析`);
          continue;
        }
        const actual = mode === 'start' ? range.start : range.end + (range.overnight ? 1440 : 0);
        const violates = mode === 'start' ? actual < limit : actual > limit;
        if (violates) {
          const actualLabel = `${mode === 'end' && range.overnight ? '次日 ' : ''}${formatClock(actual)}`;
          issues.push(`第 ${day} 天「${event.title || '未命名事件'}」${actualLabel} ${mode === 'start' ? '早于' : '晚于'} ${formatClock(limit)}`);
        }
      }
    }
    return { issues, unparsed };
  };

  const dailyStart = planningClock(planning.dailyStart);
  if (planningText(planning.dailyStart)) {
    if (dailyStart === undefined) add('dailyStart', '每天可出发时间', 'unverified', '无法解析为 HH:MM');
    else {
      const { issues, unparsed } = timeIssueList(dailyStart, 'start');
      if (issues.length) add('dailyStart', '每天可出发时间', 'fail', issues.slice(0, 3).join('；'));
      else if (unparsed.length) add('dailyStart', '每天可出发时间', 'unverified', `${unparsed.slice(0, 3).join('；')}，无法确认所有事件不早于 ${formatClock(dailyStart)}`);
      else add('dailyStart', '每天可出发时间', 'pass', `所有行程事件均不早于 ${formatClock(dailyStart)}`);
    }
  }

  const dailyEnd = planningClock(planning.dailyEnd);
  if (planningText(planning.dailyEnd)) {
    if (dailyEnd === undefined) add('dailyEnd', '每天最晚结束', 'unverified', '无法解析为 HH:MM');
    else {
      const { issues, unparsed } = timeIssueList(dailyEnd, 'end');
      if (issues.length) add('dailyEnd', '每天最晚结束', 'fail', issues.slice(0, 3).join('；'));
      else if (unparsed.length) add('dailyEnd', '每天最晚结束', 'unverified', `${unparsed.slice(0, 3).join('；')}，无法确认所有事件不晚于 ${formatClock(dailyEnd)}`);
      else add('dailyEnd', '每天最晚结束', 'pass', `所有行程事件均不晚于 ${formatClock(dailyEnd)}`);
    }
  }

  const arrivalText = planningText(planning.arrival);
  if (arrivalText) {
    const arrival = /(前一天|提前一天|前一晚|前天)/.test(arrivalText) ? undefined : planningClock(arrivalText);
    const dayOneStages = stages.filter((stage) => (Number.isInteger(stage.day) ? stage.day : 1) === 1);
    if (arrival === undefined) add('arrival', '到达时间', 'unverified', '未写明可直接核对的 HH:MM 到达时间');
    else if (!dayOneStages.length) add('arrival', '到达时间', 'unverified', '模型没有第 1 天阶段');
    else {
      const stageStarts = dayOneStages.map((stage) => parseClock(stage.startAt, `${stage.id}.startAt`));
      const eventStarts = [];
      let unparsedEvents = 0;
      for (const event of dayGroups.get(1) ?? []) {
        const range = planningTimeRange(event.time);
        if (!range) {
          unparsedEvents += 1;
          continue;
        }
        eventStarts.push(range.start);
      }
      const earliest = Math.min(...stageStarts, ...eventStarts);
      if (earliest < arrival) {
        add('arrival', '到达时间', 'fail', `第 1 天最早安排 ${formatClock(earliest)} 早于到达时间 ${formatClock(arrival)}`);
      } else if (unparsedEvents) {
        add('arrival', '到达时间', 'unverified', `第 1 天有 ${unparsedEvents} 个行程事件的时间无法解析，不能确认不早于到达时间 ${formatClock(arrival)}`);
      } else {
        add('arrival', '到达时间', 'pass', `第 1 天最早安排 ${formatClock(earliest)} 不早于到达时间 ${formatClock(arrival)}`);
      }
    }
  }

  const returnText = planningText(planning.returnBy);
  if (returnText) {
    const returnBy = /(次日|第二天|凌晨|跨夜)/.test(returnText) ? undefined : planningClock(returnText);
    const lastDay = Math.max(plannedDays, ...stageDays.filter(Number.isInteger));
    const lastDayEvents = dayGroups.get(lastDay) ?? [];
    const ranges = [];
    let unparsedEvents = 0;
    for (const event of lastDayEvents) {
      const range = planningTimeRange(event.time);
      if (!range) {
        unparsedEvents += 1;
        continue;
      }
      ranges.push({ ...range, endAbsolute: range.end + (range.overnight ? 1440 : 0) });
    }
    if (returnBy === undefined) add('returnBy', '返程 / 最晚结束', 'unverified', '未写明可直接核对的当天 HH:MM 结束时间');
    else if (!lastDayEvents.length) add('returnBy', '返程 / 最晚结束', 'unverified', '最后一天没有可核对时间的行程事件');
    else if (!ranges.length) add('returnBy', '返程 / 最晚结束', 'unverified', `最后一天有 ${unparsedEvents} 个行程事件的时间无法解析`);
    else {
      const latest = Math.max(...ranges.map((range) => range.endAbsolute));
      if (latest > returnBy) {
        add('returnBy', '返程 / 最晚结束', 'fail', `最后一天最晚事件结束 ${latest >= 1440 ? '次日 ' : ''}${formatClock(latest)} 晚于限制 ${formatClock(returnBy)}`);
      } else if (unparsedEvents) {
        add('returnBy', '返程 / 最晚结束', 'unverified', `最后一天有 ${unparsedEvents} 个行程事件的时间无法解析，不能确认不超过 ${formatClock(returnBy)}`);
      } else {
        add('returnBy', '返程 / 最晚结束', 'pass', `最后一天最晚事件结束 ${formatClock(latest)} 不晚于 ${formatClock(returnBy)}（仅核对已列事件）`);
      }
    }
  }

  const budget = parsePlanningBudget(planning.budget);
  if (budget) {
    if (!budget.ok) add('budget', '预算', 'unverified', budget.reason);
    else {
      const headcount = planningHeadcount(planning);
      const perPerson = finiteAmount(plan.costCnyPerPerson);
      const group = finiteAmount(plan.costCnyGroup);
      let actual = null;
      let basis = '';
      if (budget.scope === 'perPerson') {
        if (perPerson !== null) {
          actual = perPerson;
          basis = `人均约 ¥${perPerson}`;
        } else if (group !== null && headcount > 0) {
          actual = group / headcount;
          basis = `团队总计约 ¥${group} ÷ ${headcount} 人`;
        }
      } else if (headcount > 0 && perPerson !== null) {
        actual = perPerson * headcount;
        basis = `${headcount} 人 × 人均约 ¥${perPerson}`;
      } else if (group !== null) {
        actual = group;
        basis = `方案团队总计约 ¥${group}`;
      } else if (perPerson !== null && headcount < 1) {
        actual = null;
      } else {
        actual = null;
      }
      if (actual === null || !Number.isFinite(actual)) add('budget', '预算', 'unverified', '方案没有可比较的人民币费用（或缺少外币汇率）');
      else {
        const estimate = budget.scope === 'perPerson' ? `预计人均约 ¥${actual}` : `预计 ${basis}`;
        if (actual > budget.amount + 0.5) add('budget', '预算', 'fail', `${estimate}，超过预算 ¥${budget.amount}${budget.scope === 'perPerson' ? '/人' : ''}`);
        else add('budget', '预算', 'pass', `${estimate}，不超过预算 ¥${budget.amount}${budget.scope === 'perPerson' ? '/人' : ''}`);
      }
    }
  }

  const walkLimit = parsePlanningWalkLimit(planning.walkLimit);
  if (walkLimit) {
    const walkLabel = walkLimit.scope === 'total' ? '全程步行上限' : walkLimit.scope === 'daily' ? '每天步行上限' : '步行上限';
    if (!walkLimit.ok) add('walkLimit', walkLabel, 'unverified', walkLimit.reason);
    else {
      const stepsByDay = new Map();
      let totalSteps = 0;
      for (const event of events) {
        if (!Number.isInteger(event?.day)) continue;
        const steps = Number(event.stepsFromPrev) || 0;
        stepsByDay.set(event.day, (stepsByDay.get(event.day) ?? 0) + steps);
        totalSteps += steps;
      }
      let worstDay = 1;
      let worstSteps = 0;
      for (let day = 1; day <= plannedDays; day += 1) {
        const steps = stepsByDay.get(day) ?? 0;
        if (steps > worstSteps) {
          worstSteps = steps;
          worstDay = day;
        }
      }
      const actualSteps = walkLimit.scope === 'total' ? totalSteps : worstSteps;
      const needsDistance = walkLimit.limits.some((limit) => limit.kind === 'distance');
      const rawStepMeters = model.stepMeters;
      const stepMetersValid = rawStepMeters === undefined
        || (typeof rawStepMeters === 'number' && Number.isFinite(rawStepMeters) && rawStepMeters > 0);
      if (needsDistance && !stepMetersValid) {
        add('walkLimit', walkLabel, 'unverified', '路线模型的 stepMeters 无效，无法把步数换算为公里');
      } else {
        const stepMeters = stepMetersValid ? (rawStepMeters === undefined ? 0.7 : rawStepMeters) : 0.7;
        const km = actualSteps * stepMeters / 1000;
        const stepMetersNote = rawStepMeters === undefined ? '按默认每步 0.7 米' : `按每步 ${rawStepMeters} 米`;
        const scopeDetail = walkLimit.scope === 'total'
          ? `全程约 ${formatInteger(actualSteps)} 步`
          : `最高第 ${worstDay} 天约 ${formatInteger(actualSteps)} 步`;
        const detail = stepMetersValid
          ? `${scopeDetail}（${stepMetersNote}约 ${km.toFixed(1)} 公里，上限 ${walkLimit.source}）`
          : `${scopeDetail}（上限 ${walkLimit.source}）`;
        const failures = [];
        for (const limit of walkLimit.limits) {
          if (limit.kind === 'steps') {
            if (actualSteps > limit.steps + 1e-9) {
              failures.push(`${formatInteger(actualSteps)} 步超过 ${formatInteger(limit.steps)} 步`);
            }
          } else if (km > limit.km + 1e-9) {
            failures.push(`约 ${km.toFixed(1)} 公里超过 ${limit.km} 公里`);
          }
        }
        if (failures.length) add('walkLimit', walkLabel, 'fail', `${detail}，${failures.join('；')}`);
        else add('walkLimit', walkLabel, 'pass', detail);
      }
    }
  }

  const visitedNames = [...new Set(events.map((event) => {
    const named = event?.placeId ? places[event.placeId]?.name : '';
    return normalizePlanningName(named || event?.title || '');
  }).filter(Boolean))];
  const protectedPlaceNames = Object.values(places).map((place) => place?.name).filter(Boolean);
  const mustSeeTerms = requirementTerms(planning.mustSee, protectedPlaceNames);
  if (mustSeeTerms.length) {
    const unmatched = mustSeeTerms.filter((term) => !termMatchesNames(term, visitedNames));
    if (unmatched.length) add('mustSee', '必去 / 必做', 'unverified', `未能在已安排地点名称中对应：${unmatched.slice(0, 6).join('、')}`);
    else add('mustSee', '必去 / 必做', 'pass', `必去 / 必做项均按名称匹配到已安排地点：${mustSeeTerms.join('、')}`);
  }

  const mustAvoidTerms = requirementTerms(planning.mustAvoid, protectedPlaceNames);
  if (mustAvoidTerms.length) {
    const conflicts = mustAvoidTerms.filter((term) => termMatchesNames(term, visitedNames));
    if (conflicts.length) add('mustAvoid', '避开项', 'fail', `已安排地点与避开项名称冲突：${conflicts.join('、')}`);
    else add('mustAvoid', '避开项', 'unverified', `未发现与“${mustAvoidTerms.slice(0, 6).join('、')}”同名或包含的地名，但无法确认是否避开同类体验`);
  }

  const manualValue = (value) => planningText(value).slice(0, 240);
  const addManual = (id, label, value) => {
    if (manualValue(value)) manual.push({ id, label, value: manualValue(value) });
  };
  addManual('origin', '出发城市 / 集合点', planning.origin);
  if (Number(planning.children) > 0) addManual('children', '儿童同行', `${planning.children} 位儿童`);
  if (Number(planning.elderly) > 0) addManual('elderly', '老人同行', `${planning.elderly} 位老人`);
  addManual('travelersNote', '儿童年龄 / 同行人行动说明', planning.travelersNote);
  addManual('travelers', '同行与起点说明', planning.travelers);
  addManual('accommodation', '住宿地点 / 区域', planning.accommodation);
  addManual('transport', '当地交通偏好', planning.transport);
  addManual('diet', '饮食限制 / 过敏', planning.diet);
  addManual('mobility', '行动 / 健康限制', planning.mobility);
  addManual('fixedPlans', '固定安排 / 已预约', planning.fixedPlans);

  const addAdvisory = (id, label, value) => {
    if (planningText(value)) advisory.push({ id, label, value: manualValue(value) });
  };
  addAdvisory('pace', '旅行节奏', { relaxed: '轻松', balanced: '适中', packed: '紧凑' }[planning.pace] || planning.pace);
  addAdvisory('interests', '兴趣偏好', planning.interests);
  addAdvisory('preferences', '其他偏好', planning.preferences);

  return auditSummary(checks, manual, advisory, plan.id || null, trip.date || null);
}

export const plannerInternals = {
  parseClock,
  formatClock,
  clockRange,
  haversineMeters,
  walkingMetrics,
  validateRouteModel,
};
