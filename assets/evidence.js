const EVIDENCE_STATUSES = new Set(['verified', 'user_confirmed', 'computed', 'third_party', 'unresolved']);

export function findEvidence(trip, evidenceId, evidenceIndex) {
  const items = Array.isArray(trip?.evidence) ? trip.evidence : [];
  if (evidenceId) {
    const found = items.find((item) => item?.id === evidenceId);
    if (found) return found;
  }
  const index = Number(evidenceIndex);
  return Number.isInteger(index) && index >= 0 ? items[index] || null : null;
}

export function saveTripEvidence(trip, reference, values, today = '') {
  if (!trip) return { ok: false, error: '当前没有行程。', field: null };
  if (!Array.isArray(trip.evidence)) trip.evidence = [];
  const title = String(values?.title ?? '').trim().slice(0, 160);
  const value = String(values?.value ?? '').trim().slice(0, 600);
  const source = String(values?.source ?? '').trim().slice(0, 300);
  const status = String(values?.status || 'user_confirmed');
  if (!title) return { ok: false, error: '请填写证据标题。', field: 'title' };
  if (!value) return { ok: false, error: '请填写证据内容。', field: 'value' };
  if (!EVIDENCE_STATUSES.has(status)) return { ok: false, error: '证据状态不合法。', field: 'status' };
  if (status === 'verified' && !source) {
    return { ok: false, error: '状态为“已附来源”时必须填写来源。', field: 'source' };
  }
  let item = reference ? findEvidence(trip, reference.id, reference.index) : null;
  if (reference && !item) return { ok: false, error: '没有找到要编辑的证据。', field: null };
  const created = !item;
  if (!item) {
    item = {
      id: `ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      checked: today,
      detail: '',
    };
    trip.evidence.push(item);
  }
  if (!item.id) item.id = `ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  item.title = title;
  item.value = value;
  item.source = source;
  item.status = status;
  if (today) item.checked = today;
  return { ok: true, item, created };
}

export function deleteTripEvidence(trip, evidenceId, evidenceIndex) {
  if (!trip || !Array.isArray(trip.evidence)) {
    return { ok: false, error: '没有找到要删除的证据。' };
  }
  let index = -1;
  if (evidenceId) index = trip.evidence.findIndex((item) => item?.id === evidenceId);
  if (index < 0) {
    const fallback = Number(evidenceIndex);
    if (Number.isInteger(fallback) && fallback >= 0 && fallback < trip.evidence.length) index = fallback;
  }
  if (index < 0) return { ok: false, error: '没有找到要删除的证据。' };
  const [removed] = trip.evidence.splice(index, 1);
  return { ok: true, removed, index };
}
