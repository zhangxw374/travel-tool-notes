function planList(trip) {
  return Array.isArray(trip?.plans) ? trip.plans.filter((plan) => plan && typeof plan === 'object') : [];
}

export function planIdOf(trip) {
  const plans = planList(trip);
  const selected = plans.find((plan) => plan.id === trip?.selectedPlanId);
  if (selected) return selected.id;
  const recommended = plans.find((plan) => plan.id === trip?.recommendedPlanId);
  if (recommended) return recommended.id;
  return (plans.find((plan) => plan.recommended) || plans[0])?.id || null;
}

export function currentPlanOf(trip) {
  const id = planIdOf(trip);
  return planList(trip).find((plan) => plan.id === id) || null;
}

export function selectTripPlan(trip, planId) {
  const plan = planList(trip).find((item) => item.id === planId);
  if (!plan) return false;
  const previousId = planIdOf(trip);
  trip.selectedPlanId = plan.id;
  if (previousId === plan.id) return false;
  trip.itinerary = Array.isArray(plan.itinerary) ? plan.itinerary : [];
  if (Number.isFinite(plan.points)) trip.pointsCovered = plan.points;
  return true;
}
