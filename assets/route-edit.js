function stagesOf(routeModel) {
  return Array.isArray(routeModel?.stages) ? routeModel.stages : [];
}

function activeStageForPlace(routeModel, placeId) {
  return stagesOf(routeModel).find((stage) => Array.isArray(stage?.places) && stage.places.includes(placeId)) || null;
}

function stageOrderForPlan(plan, stageId) {
  const stageRoute = (Array.isArray(plan?.solver?.stageRoutes) ? plan.solver.stageRoutes : [])
    .find((item) => item?.stageId === stageId);
  return Array.isArray(stageRoute?.order) ? stageRoute.order.slice() : null;
}

export function moveAvailability(routeModel, plan, placeId) {
  const stage = activeStageForPlace(routeModel, placeId);
  if (!stage) return { ok: false, reason: 'missing' };
  const order = stageOrderForPlan(plan, stage.id);
  if (!order || !order.includes(placeId)) return { ok: false, reason: 'order-missing' };
  const index = order.indexOf(placeId);
  const protectedPlace = placeId === stage.entryPlaceId || placeId === stage.endPlaceId;
  const canMoveTo = (targetIndex) => {
    if (protectedPlace || targetIndex < 0 || targetIndex >= order.length) return false;
    const target = order[targetIndex];
    return target !== stage.entryPlaceId && target !== stage.endPlaceId;
  };
  return {
    ok: true,
    stageId: stage.id,
    index,
    order,
    canUp: canMoveTo(index - 1),
    canDown: canMoveTo(index + 1),
  };
}

export function moveStagePlace(routeModel, plan, placeId, direction) {
  if (direction !== -1 && direction !== 1) return { ok: false, reason: 'direction' };
  const availability = moveAvailability(routeModel, plan, placeId);
  if (!availability.ok) return availability;
  if ((direction === -1 && !availability.canUp) || (direction === 1 && !availability.canDown)) {
    return { ok: false, reason: 'edge' };
  }
  const stage = stagesOf(routeModel).find((item) => item.id === availability.stageId);
  const order = availability.order;
  const target = availability.index + direction;
  [order[availability.index], order[target]] = [order[target], order[availability.index]];
  stage.fixedOrder = order;
  return { ok: true, stageId: stage.id, placeId, index: target, order: order.slice() };
}

export function canSkipStagePlace(routeModel, stage, placeId) {
  if (!stage || !Array.isArray(stage.places) || !stage.places.includes(placeId)) return false;
  if (placeId === stage.entryPlaceId || placeId === stage.endPlaceId) return false;
  return stage.places.length > 1;
}

export function skipStagePlace(routeModel, plan, placeId) {
  const stage = activeStageForPlace(routeModel, placeId);
  if (!stage) return { ok: false, reason: 'missing' };
  if (!canSkipStagePlace(routeModel, stage, placeId)) return { ok: false, reason: 'protected' };
  const order = stageOrderForPlan(plan, stage.id) || (Array.isArray(stage.fixedOrder) ? stage.fixedOrder.slice() : null);
  if (!order || !order.includes(placeId)) return { ok: false, reason: 'order-missing' };
  const index = order.indexOf(placeId);
  const originalIndex = index + (Array.isArray(stage.skippedPlaces) ? stage.skippedPlaces : [])
    .filter((entry) => Number.isInteger(entry?.index) && entry.index <= index).length;
  stage.places = stage.places.filter((id) => id !== placeId);
  stage.fixedOrder = order.filter((id) => id !== placeId);
  stage.skippedPlaces = [
    ...(Array.isArray(stage.skippedPlaces) ? stage.skippedPlaces : []),
    { id: placeId, index: originalIndex },
  ];
  return { ok: true, stageId: stage.id, placeId, index: originalIndex };
}

export function listSkippedPlaces(routeModel) {
  const result = [];
  for (const stage of stagesOf(routeModel)) {
    for (const entry of Array.isArray(stage.skippedPlaces) ? stage.skippedPlaces : []) {
      const place = routeModel?.places?.[entry?.id];
      if (!place) continue;
      result.push({
        stageId: stage.id,
        stageLabel: stage.label || stage.id,
        placeId: entry.id,
        name: place.name || entry.id,
        index: Number.isInteger(entry.index) ? entry.index : 0,
      });
    }
  }
  return result;
}

export function restoreStagePlace(routeModel, plan, stageId, placeId) {
  const stage = stagesOf(routeModel).find((item) => item.id === stageId);
  if (!stage) return { ok: false, reason: 'missing' };
  const skipped = (Array.isArray(stage.skippedPlaces) ? stage.skippedPlaces : [])
    .find((entry) => entry?.id === placeId);
  if (!skipped) return { ok: false, reason: 'missing' };
  const order = (Array.isArray(stage.fixedOrder) ? stage.fixedOrder.slice() : stageOrderForPlan(plan, stage.id)) || stage.places.slice();
  const entryIndex = stage.entryPlaceId ? order.indexOf(stage.entryPlaceId) : -1;
  const endIndex = stage.endPlaceId ? order.indexOf(stage.endPlaceId) : -1;
  const minIndex = entryIndex >= 0 ? entryIndex + 1 : 0;
  const maxIndex = endIndex >= 0 ? endIndex : order.length;
  const target = Math.max(minIndex, Math.min(Number.isInteger(skipped.index) ? skipped.index : order.length, maxIndex));
  order.splice(target, 0, placeId);
  stage.fixedOrder = order;
  if (!stage.places.includes(placeId)) {
    const places = stage.places.slice();
    places.splice(Math.min(target, places.length), 0, placeId);
    stage.places = places;
  }
  const remaining = stage.skippedPlaces.filter((entry) => entry?.id !== placeId);
  if (remaining.length) stage.skippedPlaces = remaining;
  else delete stage.skippedPlaces;
  return { ok: true, stageId: stage.id, placeId, order: order.slice() };
}
