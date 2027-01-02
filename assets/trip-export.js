import { currentPlanOf } from './plans.js?v=20270102-1833';
import { dayGroupKey } from './day-time.js?v=20270102-1833';

function cleanText(value, max = 4000) {
  return String(value ?? '').replace(/\r?\n/g, ' ').trim().slice(0, max);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[character]));
}

function formatNumber(value) {
  if (value === null || value === undefined || value === '') return '';
  const number = Number(value);
  if (!Number.isFinite(number)) return '';
  return String(number).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function groupItinerary(itinerary) {
  const groups = new Map();
  for (const step of Array.isArray(itinerary) ? itinerary : []) {
    if (!step || typeof step !== 'object') continue;
    const day = Number.isInteger(step.day) && step.day >= 1 ? step.day : null;
    const date = typeof step.date === 'string' ? step.date : '';
    const key = dayGroupKey(step);
    if (!groups.has(key)) groups.set(key, { key, day, date, items: [] });
    const group = groups.get(key);
    if (!group.date && date) group.date = date;
    group.items.push({
      time: cleanText(step.time, 80),
      title: cleanText(step.title, 240),
      detail: cleanText(step.detail, 1200),
    });
  }
  return [...groups.values()]
    .sort((left, right) => {
      if (left.day !== null && right.day !== null) return left.day - right.day;
      if (left.day !== null) return -1;
      if (right.day !== null) return 1;
      return left.date.localeCompare(right.date);
    })
    .map((group) => ({
      ...group,
      title: group.day === null ? '其他安排' : `第 ${group.day} 天`,
      dateLabel: group.date,
    }));
}

export function buildTripExport(trip) {
  const plan = currentPlanOf(trip);
  const itinerary = Array.isArray(trip?.itinerary) ? trip.itinerary : [];
  if (!plan || itinerary.length === 0) return null;
  const stages = Array.isArray(trip.routeModel?.stages) ? trip.routeModel.stages : [];
  const places = trip.routeModel?.places || {};
  const skippedPlaces = [];
  for (const stage of stages) {
    for (const entry of Array.isArray(stage.skippedPlaces) ? stage.skippedPlaces : []) {
      const place = places[entry?.id];
      if (!place) continue;
      skippedPlaces.push({
        id: entry.id,
        name: cleanText(place.name || entry.id, 120),
        stageLabel: cleanText(stage.label || stage.id, 120),
      });
    }
  }
  return {
    title: cleanText(trip.title || '未命名行程', 200),
    date: cleanText(trip.date, 40),
    destination: cleanText(trip.destination, 120),
    planId: cleanText(plan.id, 80),
    planName: cleanText(plan.name || plan.id || '当前方案', 200),
    planSummary: cleanText(plan.summary, 1200),
    recommended: Boolean(plan.recommended),
    points: plan.points ?? null,
    steps: plan.steps ?? null,
    costCnyPerPerson: plan.costCnyPerPerson ?? null,
    localTransport: cleanText(plan.localTransport, 120),
    manualTime: Boolean(plan.manualTimeShift),
    groups: groupItinerary(itinerary),
    pendingGaps: (Array.isArray(trip.gaps) ? trip.gaps : [])
      .filter((gap) => gap && gap.status !== 'resolved')
      .map((gap) => ({
        title: cleanText(gap.title || gap.id || '未命名缺口', 200),
        detail: cleanText(gap.detail, 600),
        blocking: gap.blocking === true,
      })),
    unresolvedEvidence: (Array.isArray(trip.evidence) ? trip.evidence : [])
      .filter((item) => item && item.status === 'unresolved')
      .map((item) => ({
        title: cleanText(item.title || item.id || '未命名证据', 200),
        value: cleanText(item.value, 600),
        source: cleanText(item.source, 300),
      })),
    skippedPlaces,
  };
}

export function tripExportFilename(trip, extension = 'md') {
  const title = String(trip?.title || 'travel')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'travel';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(trip?.date || '')) ? trip.date : 'trip';
  const suffix = String(extension || 'md').replace(/[^a-zA-Z0-9]/g, '') || 'md';
  return `${title}-${date}.${suffix}`;
}

export function buildTripMarkdown(trip) {
  const data = buildTripExport(trip);
  if (!data) return '';
  const lines = [`# ${data.title}`, ''];
  lines.push(`- 日期：${data.date || '未填写'}`);
  if (data.destination) lines.push(`- 目的地：${data.destination}`);
  lines.push(`- 当前方案：${data.planName}${data.recommended ? '（推荐）' : ''}`);
  if (data.planSummary) lines.push(`- 方案说明：${data.planSummary}`);
  if (data.points !== null) lines.push(`- 覆盖景点：${data.points} 个`);
  if (data.steps !== null && data.steps !== undefined) lines.push(`- 总步数：约 ${formatNumber(data.steps)} 步`);
  if (data.costCnyPerPerson !== null && data.costCnyPerPerson !== undefined) lines.push(`- 人均合计：¥${data.costCnyPerPerson}/人`);
  if (data.localTransport) lines.push(`- 当地交通：${data.localTransport}`);
  if (data.manualTime) lines.push('- 时间：已在本机手动调整，尚未重新求解');
  lines.push('');
  for (const group of data.groups) {
    lines.push(`## ${group.title}${group.dateLabel ? ` · ${group.dateLabel}` : ''}`, '');
    for (const item of group.items) {
      lines.push(`- **${item.time || '时间待定'}** ${item.title || '未命名安排'}${item.detail ? ` — ${item.detail}` : ''}`);
    }
    lines.push('');
  }
  if (data.pendingGaps.length || data.unresolvedEvidence.length) {
    lines.push('## 出发前待核实', '');
    for (const gap of data.pendingGaps) {
      lines.push(`- 缺口${gap.blocking ? '（阻塞）' : ''}：${gap.title}${gap.detail ? ` — ${gap.detail}` : ''}`);
    }
    for (const item of data.unresolvedEvidence) {
      lines.push(`- 证据：${item.title}${item.value ? ` — ${item.value}` : ''}${item.source ? `（来源：${item.source}）` : ''}`);
    }
    lines.push('');
  }
  if (data.skippedPlaces.length) {
    lines.push('## 已跳过景点', '');
    for (const place of data.skippedPlaces) lines.push(`- ${place.name}（${place.stageLabel}）`);
    lines.push('');
  }
  lines.push('---');
  lines.push('由「行旅 · 工具手记」在本机生成。时间、步数和费用来自当前计划，出行前请自行核实开放时间、交通和价格。');
  return lines.join('\n');
}

export function buildTripPrintHtml(trip) {
  const data = buildTripExport(trip);
  if (!data) return '';
  const metrics = [];
  if (data.points !== null) metrics.push(`覆盖 ${data.points} 个景点`);
  if (data.steps !== null && data.steps !== undefined) metrics.push(`约 ${formatNumber(data.steps)} 步`);
  if (data.costCnyPerPerson !== null && data.costCnyPerPerson !== undefined) metrics.push(`人均 ¥${data.costCnyPerPerson}`);
  if (data.localTransport) metrics.push(`当地交通 ${data.localTransport}`);
  const days = data.groups.map((group) => `
<section class="print-day">
  <h2>${escapeHtml(group.title)}${group.dateLabel ? ` · ${escapeHtml(group.dateLabel)}` : ''}</h2>
  <ul class="print-events">
    ${group.items.map((item) => `
    <li>
      <span class="print-time">${escapeHtml(item.time || '时间待定')}</span>
      <div class="print-event-body">
        <strong class="print-event-title">${escapeHtml(item.title || '未命名安排')}</strong>
        ${item.detail ? `<p class="print-event-detail">${escapeHtml(item.detail)}</p>` : ''}
      </div>
    </li>`).join('')}
  </ul>
</section>`).join('');
  const pending = data.pendingGaps.length || data.unresolvedEvidence.length
    ? `<section class="print-pending">
  <h2>出发前待核实</h2>
  <ul>
    ${data.pendingGaps.map((gap) => `<li><strong>缺口${gap.blocking ? '（阻塞）' : ''}：</strong>${escapeHtml(gap.title)}${gap.detail ? ` — ${escapeHtml(gap.detail)}` : ''}</li>`).join('')}
    ${data.unresolvedEvidence.map((item) => `<li><strong>证据：</strong>${escapeHtml(item.title)}${item.value ? ` — ${escapeHtml(item.value)}` : ''}${item.source ? `（来源：${escapeHtml(item.source)}）` : ''}</li>`).join('')}
  </ul>
</section>` : '';
  const skipped = data.skippedPlaces.length
    ? `<section class="print-skipped">
  <h2>已跳过景点</h2>
  <ul>${data.skippedPlaces.map((place) => `<li>${escapeHtml(place.name)}（${escapeHtml(place.stageLabel)}）</li>`).join('')}</ul>
</section>` : '';
  return `
<article class="print-sheet">
  <header class="print-head">
    <p class="print-kicker">行旅 · 工具手记</p>
    <h1 class="print-title">${escapeHtml(data.title)}</h1>
    <p class="print-meta">${escapeHtml(data.date || '未填写日期')}${data.destination ? ` · ${escapeHtml(data.destination)}` : ''}</p>
    <p class="print-plan">当前方案：${escapeHtml(data.planName)}${data.recommended ? '（推荐）' : ''}</p>
    ${data.planSummary ? `<p class="print-summary">${escapeHtml(data.planSummary)}</p>` : ''}
    ${metrics.length ? `<p class="print-metrics">${escapeHtml(metrics.join(' · '))}</p>` : ''}
    ${data.manualTime ? '<p class="print-warning">时间已在本机手动调整，尚未重新求解。</p>' : ''}
  </header>
  ${days}
  ${pending}
  ${skipped}
  <footer class="print-footer">由「行旅 · 工具手记」在本机生成。时间、步数和费用来自当前计划，出行前请自行核实开放时间、交通和价格。</footer>
</article>`;
}
