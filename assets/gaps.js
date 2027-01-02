export function findGap(trip, gapId, gapIndex) {
  const gaps = Array.isArray(trip?.gaps) ? trip.gaps : [];
  if (gapId) {
    const found = gaps.find((gap) => gap?.id === gapId);
    if (found) return found;
  }
  const index = Number(gapIndex);
  return Number.isInteger(index) && index >= 0 ? gaps[index] || null : null;
}

export function resolveTripGap(trip, gapId, gapIndex, resolution) {
  const gap = findGap(trip, gapId, gapIndex);
  if (!gap) return null;
  const text = String(resolution ?? '').trim().slice(0, 400);
  if (!text) return { gap, resolved: false, empty: true };
  gap.status = 'resolved';
  gap.resolution = text;
  if (gap.blocking === true) trip.replanRequested = true;
  return { gap, resolved: true, empty: false };
}

export function reopenTripGap(trip, gapId, gapIndex) {
  const gap = findGap(trip, gapId, gapIndex);
  if (!gap) return null;
  gap.status = 'open';
  gap.resolution = '';
  if (gap.blocking === true) trip.replanRequested = true;
  return gap;
}
