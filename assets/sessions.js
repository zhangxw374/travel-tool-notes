export function isBlankTripData(trip) {
  if (!trip) return false;
  if (trip.planning || trip.routeModel) return false;
  if ([trip.destination, trip.summary].some((value) => String(value || '').trim())) return false;
  return ['constraints', 'plans', 'itinerary', 'evidence', 'gaps'].every((key) => (
    !Array.isArray(trip[key]) || trip[key].length === 0
  ));
}

export function isFreshConversation(trip) {
  return Boolean(trip?.placeholder) && isBlankTripData(trip)
    && !(Array.isArray(trip.chat) && trip.chat.length > 0);
}

export function visibleSidebarTrips(trips) {
  if (!Array.isArray(trips)) return [];
  return trips.filter((trip) => trip && typeof trip === 'object' && !isFreshConversation(trip));
}
