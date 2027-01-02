let fallbackCounter = 0;

function fallbackUuid() {
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
    fallbackCounter += 1;
    const seed = `${Date.now().toString(16)}${fallbackCounter.toString(16)}`;
    for (let index = 0; index < Math.min(seed.length, 8); index += 1) {
      bytes[index] ^= Number.parseInt(seed[index], 16);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0'));
  return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10).join('')}`;
}

export function createTripId(prefix = 'trip') {
  const kind = /^[a-z][a-z-]*$/.test(prefix) ? prefix : 'trip';
  const uuid = globalThis.crypto?.randomUUID?.() || fallbackUuid();
  return `${kind}-${uuid}`;
}

export function isLegacyTripId(id) {
  return /^(?:trip|new-chat)-\d{4}-?\d{2}-?\d{2}(?:-\d+)?$/.test(String(id || ''));
}

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map((item) => stableJson(item)).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .filter((key) => value[key] !== undefined)
      .map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`)
      .join(',')}}`;
  }
  const encoded = JSON.stringify(value);
  return encoded === undefined ? 'null' : encoded;
}

function hash128(text) {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    h1 = h2 ^ Math.imul(h1 ^ code, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ code, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ code, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ code, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  h2 ^= h1;
  h3 ^= h1;
  h4 ^= h1;
  return [h1, h2, h3, h4].map((part) => (part >>> 0).toString(16).padStart(8, '0')).join('');
}

/**
 * Old versions used date-derived IDs such as trip-20261231. Different trips
 * created on the same day on different devices could therefore share an ID.
 * Derive the replacement from both the old ID and the trip content: identical
 * snapshots converge, while different trips with a colliding legacy ID stay
 * distinct. New IDs are no longer legacy, so later edits keep their identity.
 */
export function migrateLegacyTrip(trip) {
  const oldId = String(trip?.id || '');
  if (!isLegacyTripId(oldId)) return trip;
  const kind = oldId.startsWith('new-chat-') ? 'new-chat' : 'trip';
  return { ...trip, id: `${kind}-legacy-${hash128(`${oldId}\n${stableJson(trip)}`)}` };
}

export function migrateLegacyTrips(trips, activeTripId = '') {
  const list = Array.isArray(trips) ? trips : [];
  const reserved = new Set();
  for (const trip of list) {
    if (trip && trip.id && !isLegacyTripId(trip.id)) reserved.add(String(trip.id));
  }
  const mapping = new Map();
  const migrated = list.map((trip) => {
    if (!trip || !isLegacyTripId(trip.id)) return trip;
    const oldId = String(trip.id);
    const kind = oldId.startsWith('new-chat-') ? 'new-chat' : 'trip';
    let next = migrateLegacyTrip(trip);
    while (reserved.has(next.id)) next = { ...next, id: createTripId(kind) };
    reserved.add(next.id);
    if (!mapping.has(oldId)) mapping.set(oldId, next.id);
    return next;
  });
  const currentActive = String(activeTripId || '');
  return {
    trips: migrated,
    activeTripId: mapping.get(currentActive) || activeTripId,
    mapping,
  };
}
