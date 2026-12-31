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
