function parsePart(text) {
  const match = /^(\d{2}):(\d{2})(左右)?$/.exec(text);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return { minutes: hour * 60 + minute, suffix: match[3] || '' };
}

function parseTimeText(value) {
  const text = String(value ?? '').trim();
  const range = /^(\d{2}:\d{2}(?:左右)?)([–-])(\d{2}:\d{2}(?:左右)?)$/.exec(text);
  if (range) {
    const start = parsePart(range[1]);
    const end = parsePart(range[3]);
    if (!start || !end || end.minutes < start.minutes) return null;
    return {
      kind: 'range',
      start: start.minutes,
      end: end.minutes,
      startSuffix: start.suffix,
      endSuffix: end.suffix,
      separator: range[2],
    };
  }
  const single = parsePart(text);
  if (!single) return null;
  return {
    kind: 'single',
    start: single.minutes,
    end: single.minutes,
    startSuffix: single.suffix,
    endSuffix: single.suffix,
    separator: '',
  };
}

function formatClock(minutes) {
  if (!Number.isInteger(minutes) || minutes < 0 || minutes >= 1440) return null;
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function formatShifted(parsed, delta) {
  const start = parsed.start + delta;
  const end = parsed.end + delta;
  if (start < 0 || end < 0 || start >= 1440 || end >= 1440) return null;
  const startText = formatClock(start);
  const endText = formatClock(end);
  if (!startText || !endText) return null;
  if (parsed.kind === 'single') return `${startText}${parsed.startSuffix}`;
  return `${startText}${parsed.startSuffix}${parsed.separator}${endText}${parsed.endSuffix}`;
}

export function dayGroupKey(step) {
  const day = Number.isInteger(step?.day) && step.day >= 1 ? step.day : null;
  if (day) return `day-${day}`;
  const date = typeof step?.date === 'string' ? step.date : '';
  return date ? `date-${date}` : 'other';
}

export function groupStartTime(itinerary, groupKey) {
  if (!Array.isArray(itinerary)) return null;
  let earliest = Infinity;
  let found = false;
  for (const step of itinerary) {
    if (dayGroupKey(step) !== groupKey) continue;
    const parsed = parseTimeText(step?.time);
    if (!parsed) return null;
    earliest = Math.min(earliest, parsed.start);
    found = true;
  }
  return found ? formatClock(earliest) : null;
}

export function previewDayStartShift(itinerary, groupKey, newStart) {
  if (!Array.isArray(itinerary)) return { ok: false, reason: 'missing', updates: [] };
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(newStart ?? '').trim());
  if (!match) return { ok: false, reason: 'invalid', updates: [] };
  const newMinutes = Number(match[1]) * 60 + Number(match[2]);
  const entries = [];
  for (let index = 0; index < itinerary.length; index += 1) {
    const step = itinerary[index];
    if (dayGroupKey(step) !== groupKey) continue;
    const parsed = parseTimeText(step?.time);
    if (!parsed) return { ok: false, reason: 'unparseable', updates: [] };
    entries.push({ index, parsed });
  }
  if (!entries.length) return { ok: false, reason: 'missing', updates: [] };
  const earliest = Math.min(...entries.map((entry) => entry.parsed.start));
  const delta = newMinutes - earliest;
  if (delta === 0) return { ok: true, changed: false, delta: 0, updates: [] };
  const updates = [];
  for (const entry of entries) {
    const time = formatShifted(entry.parsed, delta);
    if (!time) return { ok: false, reason: 'range', updates: [] };
    updates.push({ index: entry.index, time });
  }
  return { ok: true, changed: true, delta, updates };
}

export function applyDayStartShift(itinerary, groupKey, newStart) {
  const preview = previewDayStartShift(itinerary, groupKey, newStart);
  if (preview.ok && preview.changed) {
    for (const update of preview.updates) itinerary[update.index].time = update.time;
  }
  return preview;
}
