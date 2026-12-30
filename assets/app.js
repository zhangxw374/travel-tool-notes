import { solveModel, validateRouteModel } from './planner.js';

const STORAGE_KEY = 'travel-tool-notes.state.v1';
const DEFAULT_REPO = 'https://github.com/zhangxw374/travel-tool-notes';
const configText = document.getElementById('web-config')?.textContent || '{}';
const config = (() => {
  try { return JSON.parse(configText); } catch { return {}; }
})();
const REPO_URL = config.repo || DEFAULT_REPO;

const app = document.getElementById('app');
const newTripDialog = document.getElementById('new-trip-dialog');
const newTripForm = document.getElementById('new-trip-form');
const newTripError = document.getElementById('new-trip-error');
const importDialog = document.getElementById('import-dialog');
const importForm = document.getElementById('import-form');
const importFile = document.getElementById('import-file');
const importText = document.getElementById('import-text');
const importError = document.getElementById('import-error');

const TABS = [
  { id: 'plans', label: '方案' },
  { id: 'itinerary', label: '行程' },
  { id: 'evidence', label: '证据' },
  { id: 'gaps', label: '缺口' },
];

const EVIDENCE_STATUS = {
  verified: { label: '官方已核', tone: 'success' },
  user_confirmed: { label: '用户确认', tone: 'brand' },
  computed: { label: '计算得出', tone: 'neutral' },
  third_party: { label: '第三方', tone: 'warn' },
  unresolved: { label: '待核实', tone: 'error' },
};

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

let workspace = null;
let selectedTripId = null;
let activeTab = 'plans';
let sidebarQuery = '';
let sidebarOpen = typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: 901px)').matches : true;
let drafts = {};
let toastTimer = null;
let storageOK = probeStorage();

function probeStorage() {
  try {
    const key = '__ttn_storage_probe__';
    window.localStorage.setItem(key, '1');
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}

function formatSteps(value) {
  if (value === null || value === undefined || value === '') return '—';
  const number = Number(value);
  if (!Number.isFinite(number)) return esc(value);
  return number.toLocaleString('zh-CN');
}

function formatDateTime(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('zh-CN', { hour12: false });
}

function isMacauTrip(trip) {
  return /澳门|澳門|macau/i.test(`${trip?.id || ''} ${trip?.destination || ''} ${trip?.title || ''}`);
}

function isNarrow() {
  return typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 900px)').matches;
}

const COMPASS_MARK = `
<svg class="tp-compass" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" stroke-width="1.4"/>
  <circle cx="32" cy="32" r="20.5" fill="none" stroke="currentColor" stroke-width="0.8" opacity="0.55"/>
  <path d="M32 3.5v6M32 54.5v6M3.5 32h6M54.5 32h6" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
  <path d="M12.5 12.5l4 4M51.5 12.5l-4 4M51.5 51.5l-4-4M12.5 51.5l4-4" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" opacity="0.7"/>
  <g transform="rotate(32 32 32)">
    <path d="M32 12.5c5.1 0 7.6 5 5.7 10.8l-3.2 8.2v18.2l-2.5 6.3-2.5-6.3V31.5l-3.2-8.2C24.4 17.5 26.9 12.5 32 12.5Z" fill="currentColor" fill-opacity="0.13" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M32 23v18" stroke="currentColor" stroke-width="0.9" opacity="0.55"/>
  </g>
  <circle cx="32" cy="32" r="2.1" fill="var(--tp-clay)"/>
</svg>`;

const BORDER_GATE = `
<div class="tp-border-rule" aria-hidden="true">
  <svg viewBox="0 0 96 30" focusable="false">
    <path d="M3 26h90" stroke="currentColor" stroke-width="1" opacity="0.65" fill="none"/>
    <path d="M22 26V10h52v16M29 26V15h38v11" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round"/>
    <path d="M34 26v-5.3a14 14 0 0 1 28 0V26" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <path d="M39.5 26v-4.4a8.5 8.5 0 0 1 17 0V26" fill="none" stroke="currentColor" stroke-width="0.85" opacity="0.72"/>
    <path d="M18 10h60M28 10V6.5h40V10M48 3v3.5" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M19 13h3M74 13h3" stroke="currentColor" stroke-width="1" opacity="0.55" fill="none"/>
  </svg>
</div>`;

const PANEL_ICON = `
<svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true" focusable="false">
  <rect x="3" y="4.5" width="18" height="15" rx="2" stroke="currentColor" stroke-width="1.4"/>
  <path d="M9 4.5v15" stroke="currentColor" stroke-width="1.4"/>
  <path d="M5.3 8.6h1.4M5.3 11.5h1.4M5.3 14.4h1.4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
</svg>`;

const PLUS_ICON = `
<svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true" focusable="false">
  <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
</svg>`;

const SEARCH_ICON = `
<svg viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true" focusable="false">
  <circle cx="10.7" cy="10.7" r="6.2" stroke="currentColor" stroke-width="1.5"/>
  <path d="m15.4 15.4 4.1 4.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
</svg>`;

const CHAT_ICON = `
<svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true" focusable="false">
  <path d="M5.3 6.4h13.4v8.9h-7.2l-3.8 3.1v-3.1H5.3z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>
  <path d="M8.4 9.6h7.2M8.4 12.2h4.8" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" opacity="0.7"/>
</svg>`;

const SEND_ICON = `
<svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true" focusable="false">
  <path d="M12 19V5M6.4 10.6 12 5l5.6 5.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const IMPORT_ICON = `
<svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true" focusable="false">
  <path d="M12 4v10M8.2 11.1 12 15l3.8-3.9M5 19h14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const EXPORT_ICON = `
<svg viewBox="0 0 24 24" width="14" height="14" fill="none" aria-hidden="true" focusable="false">
  <path d="M12 15V5M8.2 8.9 12 5l3.8 3.9M5 19h14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

function eggTartSvg(size = 22) {
  return `
<svg viewBox="0 0 32 32" width="${size}" height="${size}" aria-hidden="true" focusable="false">
  <circle cx="16" cy="16" r="14.5" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="1.6 2.2"/>
  <path d="M7.8 18.1c.6-6 3.7-10.2 8.2-10.2s7.6 4.2 8.2 10.2c-2.4 1.6-5.2 2.4-8.2 2.4s-5.8-.8-8.2-2.4Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M9.9 17.5c1.7-2 3.8-3 6.1-3s4.4 1 6.1 3" fill="none" stroke="currentColor" stroke-width="0.8" opacity="0.8"/>
  <path d="M12 13.1c1.2.6 2.5.9 4 .9s2.8-.3 4-.9M10.7 20.6c1.8.9 3.6 1.3 5.3 1.3s3.5-.4 5.3-1.3" fill="none" stroke="currentColor" stroke-width="0.75" opacity="0.58"/>
</svg>`;
}

function normalizeTrip(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('行程必须是一个对象。');
  const id = String(raw.id || '').trim();
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(id)) throw new Error('trip.id 只能包含字母、数字、点、下划线和连字符。');
  const title = String(raw.title || '').trim();
  if (!title) throw new Error(`行程 ${id} 缺少 title。`);
  const date = String(raw.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`行程 ${id} 的 date 必须是 YYYY-MM-DD。`);

  const trip = { ...raw, id, title, date };
  trip.summary = typeof raw.summary === 'string' ? raw.summary : '';
  trip.destination = typeof raw.destination === 'string' ? raw.destination : '';
  for (const key of ['plans', 'itinerary', 'evidence', 'gaps', 'constraints', 'chat']) {
    if (!Array.isArray(raw[key])) trip[key] = [];
    else trip[key] = raw[key].filter((item) => item && typeof item === 'object');
  }
  if (raw.routeModel === null || raw.routeModel === undefined) {
    trip.routeModel = null;
  } else {
    validateRouteModel(raw.routeModel);
    trip.routeModel = raw.routeModel;
  }
  trip.solver = raw.solver && typeof raw.solver === 'object' && !Array.isArray(raw.solver) ? raw.solver : null;
  trip.pointsTotal = Number.isFinite(raw.pointsTotal) ? raw.pointsTotal : 0;
  const recommended = trip.plans.find((plan) => plan && plan.recommended);
  trip.pointsCovered = Number.isFinite(raw.pointsCovered) ? raw.pointsCovered : (recommended?.points ?? 0);
  trip.recommendedPlanId = typeof raw.recommendedPlanId === 'string'
    ? raw.recommendedPlanId
    : (recommended?.id ?? null);
  trip.replanRequested = Boolean(raw.replanRequested);
  trip.updatedAt = typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : new Date().toISOString();
  return trip;
}

function normalizeState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Array.isArray(raw.trips) || raw.trips.length === 0) {
    throw new Error('导入文件里没有可用的 trips。');
  }
  const trips = raw.trips.map(normalizeTrip);
  const ids = new Set();
  for (const trip of trips) {
    if (ids.has(trip.id)) throw new Error(`存在重复的行程 id：${trip.id}`);
    ids.add(trip.id);
  }
  const activeTripId = typeof raw.activeTripId === 'string' && ids.has(raw.activeTripId)
    ? raw.activeTripId
    : trips[0].id;
  return { schemaVersion: 1, activeTripId, trips };
}

function persistState() {
  if (!storageOK) return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    return true;
  } catch {
    storageOK = false;
    return false;
  }
}

function showToast(text, tone = 'info') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  root.textContent = text;
  root.classList.toggle('is-error', tone === 'error');
  root.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    root.classList.remove('is-visible');
    root.classList.remove('is-error');
  }, 4200);
}

function currentTrip() {
  if (!workspace) return null;
  return workspace.trips.find((trip) => trip.id === selectedTripId) || workspace.trips[0] || null;
}

function addChatMessage(trip, role, text) {
  if (!Array.isArray(trip.chat)) trip.chat = [];
  const now = new Date().toISOString();
  trip.chat.push({
    id: `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    text: String(text || ''),
    time: now,
  });
  trip.updatedAt = now;
}

function timestampOf(trip) {
  const value = Date.parse(trip?.updatedAt || '');
  return Number.isFinite(value) ? value : 0;
}

function dayGroup(updatedAt) {
  const time = Date.parse(updatedAt || '');
  if (!Number.isFinite(time)) return '更早';
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (time >= today) return '今天';
  if (time >= today - 24 * 60 * 60 * 1000) return '昨天';
  if (time >= today - 7 * 24 * 60 * 60 * 1000) return '7 天内';
  return '更早';
}

function sidebarTrips() {
  const query = sidebarQuery.trim().toLowerCase();
  const trips = workspace.trips.filter((trip) => {
    if (!query) return true;
    return [trip.title, trip.destination, trip.date, trip.summary, ...(trip.constraints || []).map((item) => item?.value)]
      .some((value) => String(value || '').toLowerCase().includes(query));
  });
  return trips.sort((left, right) => timestampOf(right) - timestampOf(left));
}

function renderConversationItem(trip) {
  const active = trip.id === selectedTripId;
  const meta = [trip.destination, trip.date].filter(Boolean).join(' · ');
  return `
<button type="button" class="chat-conversation${active ? ' is-active' : ''}" data-action="select-trip" data-trip-id="${esc(trip.id)}" aria-current="${active ? 'true' : 'false'}">
  <span class="chat-conversation-mark" aria-hidden="true">${CHAT_ICON}</span>
  <span class="chat-conversation-body">
    <span class="chat-conversation-title">${esc(trip.title)}</span>
    ${meta ? `<span class="chat-conversation-meta">${esc(meta)}</span>` : ''}
  </span>
</button>`;
}

function renderConversationList() {
  const trips = sidebarTrips();
  if (trips.length === 0) return '<div class="chat-side-empty">没有匹配的对话</div>';
  const groups = new Map();
  for (const trip of trips) {
    const label = dayGroup(trip.updatedAt);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(trip);
  }
  return ['今天', '昨天', '7 天内', '更早']
    .filter((label) => groups.has(label))
    .map((label) => `
<div class="chat-group">
  <div class="chat-group-label">${label}</div>
  ${groups.get(label).map(renderConversationItem).join('')}
</div>`)
    .join('');
}

function renderPlans(trip, macau) {
  if (!Array.isArray(trip.plans) || trip.plans.length === 0) {
    const message = !trip.routeModel
      ? '这趟旅行目前只有基本条件。静态网页不进行联网研究，也不调用模型；请先把包含 routeModel 的 JSON 通过「导入」附到当前行程，再在下方输入「重新求解」。'
      : '路线模型已经载入，但还没有方案。在下方输入「重新求解」即可生成可行路线。';
    return `
<section id="panel-plans" role="tabpanel" aria-label="方案">
  <div class="tp-empty tp-empty-guide">
    <strong>还没有方案</strong>
    <p>${esc(message)}</p>
  </div>
</section>`;
  }

  return `
<section id="panel-plans" role="tabpanel" aria-label="方案">
  <div class="tp-plans">
    ${trip.plans.map((plan) => renderPlanCard(plan, macau)).join('')}
  </div>
</section>`;
}

function renderPlanCard(plan, macau) {
  const recommended = Boolean(plan.recommended);
  const stamp = recommended
    ? (macau
      ? `<span class="tp-stamp">${eggTartSvg(22)}<span>推荐</span></span>`
      : '<span class="tp-chip tp-chip-brand">推荐</span>')
    : '';
  const summary = plan.summary ? `<p class="tp-plan-summary">${esc(plan.summary)}</p>` : '';
  const stepMetric = plan.steps === undefined || plan.steps === null ? '—' : `约 ${esc(formatSteps(plan.steps))} 步`;
  const extraBits = [];
  if (plan.localTransport || plan.tickets) {
    extraBits.push(`当地交通 ${esc(plan.localTransport || '—')} · 门票 ${esc(plan.tickets || '—')}`);
    if (plan.costCnyGroup !== undefined && plan.costCnyGroup !== null) {
      extraBits.push(`团队总计 ¥${esc(plan.costCnyGroup)}`);
    }
  }
  const extra = extraBits.length ? `<p class="tp-plan-extra">${extraBits.join(' · ')}</p>` : '';
  const tradeoffs = Array.isArray(plan.tradeoffs) && plan.tradeoffs.length
    ? `<p class="tp-plan-extra">取舍：${esc(plan.tradeoffs.join('；'))}</p>`
    : '';
  const badges = Array.isArray(plan.badges) && plan.badges.length
    ? `<div class="tp-badges">${plan.badges.map((item) => `<span class="tp-chip tp-chip-neutral">${esc(item)}</span>`).join('')}</div>`
    : '';
  return `
<article class="tp-plan${recommended ? ' tp-plan-recommended' : ''}">
  <div class="tp-plan-head">
    <div>
      <div class="tp-plan-kicker">方案 ${esc(plan.id || '')}</div>
      <h2 class="tp-plan-name">${esc(plan.name || '未命名方案')}</h2>
    </div>
    ${stamp}
  </div>
  <div class="tp-plan-metrics">
    <div class="tp-metric"><span>覆盖</span><strong>${plan.points === undefined || plan.points === null ? '—' : `${esc(plan.points)} 个点`}</strong></div>
    <div class="tp-metric"><span>步数</span><strong>${stepMetric}</strong></div>
    <div class="tp-metric"><span>往返城际</span><strong>¥${esc(plan.costCnyPerPerson ?? '—')}/人</strong></div>
  </div>
  ${summary}
  ${extra}
  ${tradeoffs}
  ${badges}
</article>`;
}

function renderTimeline(itinerary) {
  if (!Array.isArray(itinerary) || itinerary.length === 0) {
    return '<div class="tp-empty">暂无逐时行程。</div>';
  }
  const items = itinerary.map((step) => {
    const kind = String(step.kind || 'transfer').replace(/[^a-zA-Z0-9_-]/g, '') || 'transfer';
    const chips = [];
    if (step.stepsFromPrev !== undefined && step.stepsFromPrev !== null) {
      chips.push(`上一段约 ${esc(formatSteps(step.stepsFromPrev))} 步`);
    } else if (step.stepsAfter !== undefined && step.stepsAfter !== null) {
      chips.push(`之后约 ${esc(formatSteps(step.stepsAfter))} 步`);
    }
    return `
<li class="tp-step tp-step-${kind}">
  <div class="tp-step-time">${esc(step.time || '')}</div>
  <div class="tp-step-dot" aria-hidden="true"></div>
  <div class="tp-step-body">
    <div class="tp-step-title">${esc(step.title || '')}</div>
    ${step.detail ? `<p class="tp-step-detail">${esc(step.detail)}</p>` : ''}
    ${chips.length ? `<span class="tp-step-steps">${chips.join(' · ')}</span>` : ''}
  </div>
</li>`;
  }).join('');
  return `<ol class="tp-timeline">${items}</ol>`;
}

function renderEvidence(evidence) {
  if (!Array.isArray(evidence) || evidence.length === 0) {
    return '<div class="tp-empty">还没有来源记录。</div>';
  }
  return `
<div class="tp-evidence">
  ${evidence.map((item) => {
    const meta = EVIDENCE_STATUS[item?.status] || { label: '未知', tone: 'neutral' };
    return `
<article class="tp-evidence-item">
  <div class="tp-evidence-top">
    <h3 class="tp-evidence-title">${esc(item?.title || item?.id || '')}</h3>
    <span class="tp-chip tp-chip-${meta.tone}">${esc(meta.label)}</span>
  </div>
  <p class="tp-evidence-value">${esc(item?.value || '')}</p>
  <p class="tp-evidence-source">来源：${esc(item?.source || '未写来源')}${item?.checked ? ` · ${esc(item.checked)}` : ''}</p>
</article>`;
  }).join('')}
</div>`;
}

function renderGaps(gaps) {
  if (!Array.isArray(gaps) || gaps.length === 0) {
    return '<div class="tp-empty">没有待核实项。</div>';
  }
  return `
<div class="tp-gaps">
  ${gaps.map((gap) => {
    const resolved = gap?.status === 'resolved';
    return `
<article class="tp-gap">
  <div class="tp-gap-head">
    <span class="tp-gap-title">${esc(gap?.title || gap?.id || '')}</span>
    <span class="tp-chip ${resolved ? 'tp-chip-success' : 'tp-chip-warn'}">${resolved ? '已解决' : '待核实'}</span>
    ${gap?.blocking === true ? '<span class="tp-chip tp-chip-error">阻塞</span>' : ''}
    ${gap?.impact ? `<span class="tp-chip tp-chip-neutral">影响：${esc(gap.impact)}</span>` : ''}
  </div>
  ${gap?.detail ? `<p class="tp-gap-detail">${esc(gap.detail)}</p>` : ''}
  ${gap?.resolution ? `<p class="tp-gap-resolution">处理：${esc(gap.resolution)}</p>` : ''}
</article>`;
  }).join('')}
</div>`;
}

function artifactPanel(trip, macau) {
  if (activeTab === 'itinerary') {
    return `
<section id="panel-itinerary" role="tabpanel" aria-label="行程">
  <p class="tp-section-note">时间均为计划值；步数按每步约0.7米估算。</p>
  ${renderTimeline(trip.itinerary)}
</section>`;
  }
  if (activeTab === 'evidence') {
    return `
<section id="panel-evidence" role="tabpanel" aria-label="证据">
  <p class="tp-section-note">每条事实保留来源与可信状态；未核实的内容不会写成确定结论。</p>
  ${renderEvidence(trip.evidence)}
</section>`;
  }
  if (activeTab === 'gaps') {
    return `
<section id="panel-gaps" role="tabpanel" aria-label="缺口">
  <p class="tp-section-note">需要额外调查的问题；先在台账里查证，再把结果写回。</p>
  ${renderGaps(trip.gaps)}
</section>`;
  }
  return renderPlans(trip, macau);
}

function initialIntro(trip, hasPlans) {
  if (trip.replanRequested) {
    return hasPlans
      ? '有未重算的新信息或模型改动，下面暂时仍是上一次的结果。输入“重新求解”更新。'
      : '有未重算的新信息或模型改动，当前还没有新的方案。输入“重新求解”生成结果。';
  }
  if (hasPlans) return `当前模型已求解，共 ${trip.plans.length} 个方案。`;
  if (trip.routeModel) return '路线模型已经载入，但还没有求解结果。输入“重新求解”生成方案。';
  return '这趟旅行目前只有基本条件，还没有可计算的路线模型。这个静态网页不联网研究；可以用“导入”附上 routeModel JSON，再输入“重新求解”。';
}

function renderArtifact(trip, recommended, hasPlans, openGaps, blockingGaps) {
  const macau = isMacauTrip(trip);
  const pointsValue = hasPlans
    ? `${trip.pointsCovered ?? '—'} / ${trip.pointsTotal ?? '—'}`
    : '— / —';
  const stepValue = recommended?.steps !== undefined && recommended?.steps !== null
    ? `约 ${esc(formatSteps(recommended.steps))} 步`
    : '—';
  const costValue = recommended?.costCnyPerPerson !== undefined && recommended?.costCnyPerPerson !== null
    ? `¥${esc(recommended.costCnyPerPerson)}`
    : '—';
  const gapNote = blockingGaps > 0 ? '有阻塞项待处理' : openGaps > 0 ? '均为非阻塞缺口' : '没有未决缺口';
  const tabButtons = TABS.map((tab) => `
<button type="button" role="tab" aria-label="${esc(tab.label)}" data-tab="${tab.id}" class="tp-tab" aria-selected="${tab.id === activeTab}" tabindex="${tab.id === activeTab ? '0' : '-1'}">${esc(tab.label)}</button>`).join('');

  return `
<div class="chat-result-card">
  ${macau ? BORDER_GATE : '<div class="tp-border-rule tp-border-rule-plain" aria-hidden="true"></div>'}
  <div class="tp-kpis chat-kpis">
    <div class="tp-kpi">
      <div class="tp-kpi-label">地图点</div>
      <div class="tp-kpi-value">${esc(pointsValue)}</div>
      <div class="tp-kpi-note">首选方案覆盖</div>
    </div>
    <div class="tp-kpi">
      <div class="tp-kpi-label">总步数</div>
      <div class="tp-kpi-value">${stepValue}</div>
      <div class="tp-kpi-note">首选方案</div>
    </div>
    <div class="tp-kpi">
      <div class="tp-kpi-label">往返城际</div>
      <div class="tp-kpi-value">${costValue}</div>
      <div class="tp-kpi-note">每人；不含餐饮、门票</div>
    </div>
    <div class="tp-kpi">
      <div class="tp-kpi-label">待核实</div>
      <div class="tp-kpi-value">${openGaps} 项</div>
      <div class="tp-kpi-note">${gapNote}</div>
    </div>
  </div>
  <div class="tp-toolbar chat-result-toolbar">
    <div class="tp-tabs" role="tablist" aria-label="行程视图">${tabButtons}</div>
    <div class="tp-meta"><span>状态更新 ${esc(formatDateTime(trip.updatedAt))}</span></div>
  </div>
  ${artifactPanel(trip, macau)}
</div>`;
}

function renderStoredChat(trip, artifactHtml, lastAssistantIndex) {
  const messages = Array.isArray(trip.chat) ? trip.chat : [];
  const rendered = messages.map((message, index) => {
    if (message.role === 'user') {
      return `
<div class="chat-row chat-row-user">
  <div class="chat-user-bubble"><p class="chat-text">${esc(message.text || '')}</p></div>
</div>`;
    }
    return `
<article class="chat-row chat-row-assistant">
  <div class="chat-avatar" aria-hidden="true">${COMPASS_MARK}</div>
  <div class="chat-assistant-body">
    <p class="chat-text">${esc(message.text || '')}</p>
    ${index === lastAssistantIndex ? artifactHtml : ''}
  </div>
</article>`;
  }).join('');
  if (messages.length > 0 && lastAssistantIndex < 0 && artifactHtml) {
    return `${rendered}
<article class="chat-row chat-row-assistant">
  <div class="chat-avatar" aria-hidden="true">${COMPASS_MARK}</div>
  <div class="chat-assistant-body">
    <p class="chat-text">当前结果</p>
    ${artifactHtml}
  </div>
</article>`;
  }
  return rendered;
}

function render(scrollMode = 'preserve') {
  if (!workspace) return;
  const trip = currentTrip();
  if (!trip) return;
  selectedTripId = trip.id;

  const previousTripId = app.dataset.tripId || null;
  const oldScroller = app.querySelector('#chat-scroll');
  const oldScrollTop = oldScroller ? oldScroller.scrollTop : null;

  const plans = Array.isArray(trip.plans) ? trip.plans : [];
  const recommended = plans.find((plan) => plan && plan.id === trip.recommendedPlanId)
    || plans.find((plan) => plan?.recommended)
    || plans[0]
    || null;
  const hasPlans = plans.length > 0;
  const gaps = Array.isArray(trip.gaps) ? trip.gaps : [];
  const openGaps = gaps.filter((gap) => gap?.status !== 'resolved').length;
  const blockingGaps = gaps.filter((gap) => gap?.status !== 'resolved' && gap?.blocking === true).length;
  const hasArtifact = Boolean(trip.routeModel)
    || hasPlans
    || (Array.isArray(trip.itinerary) && trip.itinerary.length > 0)
    || (Array.isArray(trip.evidence) && trip.evidence.length > 0)
    || gaps.length > 0;

  const intro = initialIntro(trip, hasPlans);
  const storedChat = Array.isArray(trip.chat) ? trip.chat : [];
  const lastAssistantIndex = storedChat.reduce((found, message, index) => (
    message?.role !== 'user' ? index : found
  ), -1);
  const artifactHtml = hasArtifact ? renderArtifact(trip, recommended, hasPlans, openGaps, blockingGaps) : '';
  const mainInert = isNarrow() && sidebarOpen ? ' inert' : '';
  const initialAssistant = `
<article class="chat-row chat-row-assistant">
  <div class="chat-avatar" aria-hidden="true">${COMPASS_MARK}</div>
  <div class="chat-assistant-body">
    <p class="chat-text">${esc(intro)}</p>
    ${lastAssistantIndex < 0 ? artifactHtml : ''}
  </div>
</article>`;

  const summary = trip.summary?.trim() || `我想规划「${trip.title}」。`;
  const constraints = Array.isArray(trip.constraints) ? trip.constraints : [];
  const userInitial = `
<div class="chat-row chat-row-user">
  <div class="chat-user-bubble">
    <p class="chat-text">${esc(summary)}</p>
    ${constraints.length ? `<div class="chat-user-constraints">${constraints.map((item) => `<span class="chat-user-constraint"><b>${esc(item?.label || '')}</b>${esc(item?.value || '')}</span>`).join('')}</div>` : ''}
  </div>
</div>`;

  const draft = drafts[trip.id] || '';
  const destinationMeta = [trip.destination, trip.date].filter(Boolean).join(' · ');
  const storageLabel = storageOK ? '本机保存' : '仅本次会话';

  app.innerHTML = `
<div class="tp-root chat-app${sidebarOpen ? ' sidebar-open' : ''}">
  <aside class="chat-sidebar" aria-label="对话列表"${sidebarOpen ? '' : ' inert'}>
    <div class="chat-brand">
      <div class="chat-brand-main">
        ${COMPASS_MARK}
        <div>
          <div class="chat-brand-name">行旅</div>
          <div class="chat-brand-sub">工具手记</div>
        </div>
      </div>
      <button type="button" class="chat-icon-button" data-action="toggle-sidebar" aria-label="收起对话列表" aria-expanded="${sidebarOpen}" aria-controls="sidebar-list" title="收起对话列表">${PANEL_ICON}</button>
    </div>
    <button type="button" class="chat-new" data-action="new-trip">${PLUS_ICON}<span>新建旅行</span></button>
    <label class="chat-search">
      ${SEARCH_ICON}
      <input id="sidebar-search" type="search" value="${esc(sidebarQuery)}" placeholder="搜索对话" aria-label="搜索对话" autocomplete="off">
    </label>
    <nav id="sidebar-list" class="chat-sessions" aria-label="对话">${renderConversationList()}</nav>
    <div class="chat-side-footer">
      <button type="button" class="chat-side-action" data-action="import">${IMPORT_ICON}<span>导入</span></button>
      <button type="button" class="chat-side-action" data-action="export">${EXPORT_ICON}<span>导出</span></button>
      <span class="chat-storage"><i class="chat-storage-dot"></i>${esc(storageLabel)}</span>
    </div>
  </aside>

  <button type="button" class="chat-scrim" data-action="close-sidebar" tabindex="-1" aria-label="关闭对话列表"></button>

  <main class="chat-main"${mainInert}>
    <header class="chat-topbar">
      <button type="button" class="chat-icon-button" data-action="toggle-sidebar" aria-label="${sidebarOpen ? '收起对话列表' : '打开对话列表'}" aria-expanded="${sidebarOpen}" aria-controls="sidebar-list" title="对话列表">${PANEL_ICON}</button>
      <div class="chat-topbar-title">
        <h1>${esc(trip.title)}</h1>
        ${destinationMeta ? `<div class="chat-topbar-meta">${esc(destinationMeta)}</div>` : ''}
      </div>
      <span class="chat-topbar-mode" title="这个静态网页不调用语言模型">本地求解器</span>
    </header>

    <div id="chat-scroll" class="chat-scroll">
      <div class="chat-thread">
        ${userInitial}
        ${initialAssistant}
        ${renderStoredChat(trip, artifactHtml, lastAssistantIndex)}
      </div>
    </div>

    <div class="chat-composer-area">
      <form id="composer-form" class="chat-composer">
        <label class="chat-sr-only" for="composer-input">输入消息或本地指令</label>
        <textarea id="composer-input" rows="1" placeholder="输入本地指令，例如：重新求解" autocomplete="off" spellcheck="false">${esc(draft)}</textarea>
        <div class="chat-composer-bar">
          <span class="chat-mode" title="静态网页：不联网研究，不调用 AI 模型"><i class="chat-mode-dot"></i>本地模式 · 未连接 AI</span>
          <div class="chat-quick">
            <button type="button" class="chat-quick-button" data-action="quick-command" data-command="重新求解">重新求解</button>
            <button type="button" class="chat-quick-button" data-action="new-trip">新建旅行</button>
            <button type="button" class="chat-quick-button" data-action="quick-command" data-command="帮助">帮助</button>
          </div>
          <button type="submit" class="chat-send" aria-label="发送" title="发送"${draft.trim() ? '' : ' disabled'}>${SEND_ICON}</button>
        </div>
      </form>
      <p class="chat-disclaimer">静态网页预览：不联网研究、不调用 AI 模型。<a href="${esc(REPO_URL)}" target="_blank" rel="noopener noreferrer">GitHub 仓库</a> · 数据保存在本机浏览器。</p>
    </div>
  </main>
</div>`;

  app.dataset.tripId = trip.id;
  document.title = `${trip.title} · 行旅 · 工具手记`;

  const scroller = app.querySelector('#chat-scroll');
  if (scroller) {
    if (scrollMode === 'bottom') scroller.scrollTop = scroller.scrollHeight;
    else if (scrollMode === 'latest') {
      const rows = app.querySelectorAll('.chat-thread .chat-row');
      const latestAssistant = rows[rows.length - 1];
      let target = latestAssistant;
      if (latestAssistant?.classList.contains('chat-row-assistant')) {
        const previous = latestAssistant.previousElementSibling;
        if (previous?.classList.contains('chat-row-user')) target = previous;
      }
      if (target) {
        const offset = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 16;
        scroller.scrollTop = Math.max(0, offset);
      } else {
        scroller.scrollTop = 0;
      }
    }
    else if (scrollMode === 'artifact') {
      const resultCard = app.querySelector('.chat-result-card');
      if (resultCard) {
        const offset = resultCard.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 20;
        scroller.scrollTop = Math.max(0, offset);
      } else {
        scroller.scrollTop = 0;
      }
    } else if (scrollMode === 'top') {
      scroller.scrollTop = 0;
    } else if (previousTripId === trip.id && oldScrollTop !== null) {
      scroller.scrollTop = oldScrollTop;
    } else {
      scroller.scrollTop = 0;
    }
  }
  resizeComposer();
}

function resizeComposer() {
  const input = app.querySelector('#composer-input');
  if (!input) return;
  input.style.height = 'auto';
  input.style.height = `${Math.min(160, Math.max(24, input.scrollHeight))}px`;
}

function renderFatal(error) {
  const message = error && error.message ? error.message : String(error);
  app.innerHTML = `
<div class="tp-root">
  <div class="tp-shell">
    <div class="tp-empty tp-empty-guide">
      <strong>没能打开手记</strong>
      <p>${esc(message)}</p>
      <p>请通过本地 HTTP 服务或 GitHub Pages 打开页面；直接双击 index.html 时，浏览器会阻止读取 ES 模块和示例数据。</p>
    </div>
  </div>
</div>`;
}

function selectTrip(id) {
  if (!workspace.trips.some((trip) => trip.id === id)) return;
  if (id === selectedTripId) {
    if (isNarrow()) {
      sidebarOpen = false;
      render('preserve');
    }
    return;
  }
  selectedTripId = id;
  workspace.activeTripId = id;
  activeTab = 'plans';
  if (isNarrow()) sidebarOpen = false;
  persistState();
  render('top');
}

function downloadState() {
  const stamp = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  const filename = `travel-tool-notes-${stamp}.json`;
  const blob = new Blob([`${JSON.stringify(workspace, null, 2)}\n`], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

const HELP_TEXT = '可用的是本地指令，不是联网 AI：\n• 重新求解 — 重算当前路线模型\n• 查看方案 / 行程 / 证据 / 缺口 — 切换结果视图\n• 新建旅行 — 打开新行程表单\n• 导入 / 导出 — 本机 JSON 数据\n• 帮助 — 显示这条说明\n\n这个静态网页没有连接模型，不会联网搜索或自动改写路线。自然语言研究和建模由配套的 DSH 插件完成。';

const UNKNOWN_TEXT = '这个静态网页没有连接 AI 模型，不能理解自由文本的规划、联网研究或自动改写路线。\n\n可以输入本地指令：重新求解、查看方案、查看行程、查看证据、查看缺口、新建旅行、导入、导出、帮助。';

function solveTrip(trip) {
  const blocking = (trip.gaps || []).filter((gap) => gap?.status !== 'resolved' && gap?.blocking === true);
  if (blocking.length) {
    return {
      ok: false,
      text: `还有阻塞性缺口：${blocking.map((gap) => gap.title || gap.id).join('、')}。请先处理后再重新求解。`,
    };
  }
  if (!trip.routeModel) {
    return { ok: false, text: '这趟旅行还没有路线模型。可以在「导入」里粘贴包含 routeModel 的 JSON。' };
  }

  let result;
  try {
    validateRouteModel(trip.routeModel);
    result = solveModel(trip.routeModel, { date: trip.date });
  } catch (error) {
    return { ok: false, text: `路线模型无法求解：${String(error?.message || error)}` };
  }

  const now = new Date().toISOString();
  trip.solver = {
    status: result.plans.length > 0 ? 'solved' : 'infeasible',
    solvedAt: now,
    modelVersion: trip.routeModel.version ?? 1,
    reports: result.reports,
  };
  if (result.plans.length > 0) {
    trip.plans = result.plans;
    trip.itinerary = result.itinerary;
    trip.recommendedPlanId = result.recommendedPlanId;
    trip.pointsTotal = result.totalPoints;
    trip.pointsCovered = result.plans.find((plan) => plan.id === result.recommendedPlanId)?.points ?? 0;
    trip.replanRequested = false;
    trip.updatedAt = now;
    const details = result.plans
      .map((plan) => `${plan.id} ${plan.name}：约 ${formatSteps(plan.steps)} 步，当地交通 ${plan.localTransport}`)
      .join('；');
    return { ok: true, text: `已按当前模型重算：${result.plans.length} 个方案已更新。${details}。` };
  }

  trip.replanRequested = true;
  trip.updatedAt = now;
  const reason = result.reports.find((report) => report.feasible === false)?.reason || '';
  return {
    ok: false,
    text: `当前模型下没有可行方案，原方案未被覆盖。${reason ? ` ${reason}` : ''}`,
  };
}

function handleInstruction(trip, text) {
  const cleaned = String(text || '').replace(/[。.!！?？、，,]/g, '').replace(/\s+/g, '').toLowerCase();
  if (!cleaned) return { reply: HELP_TEXT, scroll: 'latest' };

  if (/^(重新求解|重算|重算当前模型|求解|recompute|solve)$/.test(cleaned)) {
    const result = solveTrip(trip);
    return { reply: result.text, scroll: 'latest' };
  }
  if (/^(帮助|\?|help)$/.test(cleaned)) {
    return { reply: HELP_TEXT, scroll: 'latest' };
  }

  const view = cleaned.match(/^(?:查看|打开|切换到|切到|看看|show)?(方案|行程|证据|缺口)$/);
  if (view) {
    const tab = TABS.find((item) => item.label === view[1]);
    const hasArtifact = Boolean(trip.routeModel)
      || (Array.isArray(trip.plans) && trip.plans.length > 0)
      || (Array.isArray(trip.itinerary) && trip.itinerary.length > 0)
      || (Array.isArray(trip.evidence) && trip.evidence.length > 0)
      || (Array.isArray(trip.gaps) && trip.gaps.length > 0);
    if (!tab || !hasArtifact) {
      return { reply: '当前还没有可查看的结果视图。导入 routeModel 并重新求解后再看。', scroll: 'latest' };
    }
    activeTab = tab.id;
    return { reply: `已切换到「${tab.label}」视图。`, scroll: 'latest' };
  }

  if (/^(新建旅行|新建一趟旅行|新建一趟|新建对话|newtrip|new)$/.test(cleaned)) {
    return { reply: '已打开新建旅行表单。填写后会创建一趟独立的空白行程。', scroll: 'latest', open: 'new' };
  }
  if (/^(导入|import)$/.test(cleaned)) {
    return { reply: '已打开导入对话框。可以粘贴完整的行程文件、单趟 Trip 或 routeModel JSON。', scroll: 'latest', open: 'import' };
  }
  if (/^(导出|export)$/.test(cleaned)) {
    const filename = downloadState();
    return { reply: `已导出当前全部行程：${filename}。`, scroll: 'latest' };
  }
  return { reply: UNKNOWN_TEXT, scroll: 'latest' };
}

function openNewTripDialog() {
  newTripForm.reset();
  newTripError.textContent = '';
  newTripDialog.showModal();
}

function openImportDialog() {
  importForm.reset();
  importError.textContent = '';
  importDialog.showModal();
}

function sendChatMessage(overrideText) {
  const trip = currentTrip();
  if (!trip) return;
  const text = String(overrideText === undefined ? (drafts[trip.id] || '') : overrideText).trim();
  if (!text) return;

  addChatMessage(trip, 'user', text);
  drafts[trip.id] = '';
  const outcome = handleInstruction(trip, text);
  if (outcome.reply) addChatMessage(trip, 'assistant', outcome.reply);

  const saved = persistState();
  render(outcome.scroll || 'bottom');
  if (outcome.open === 'new') openNewTripDialog();
  else if (outcome.open === 'import') openImportDialog();
  else app.querySelector('#composer-input')?.focus();
  if (!saved) showToast('已更新，但当前浏览器无法本地保存；刷新后会丢失改动。', 'error');
}

function createBlankTrip(formData) {
  const title = String(formData.get('title') || '').trim();
  const date = String(formData.get('date') || '');
  const destination = String(formData.get('destination') || '').trim();
  const travelers = String(formData.get('travelers') || '').trim();
  const preferences = String(formData.get('preferences') || '').trim();
  if (!title) throw new Error('请填写行程名称。');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('请填写有效的日期。');

  const base = `trip-${date.replaceAll('-', '')}`;
  let id = base;
  let suffix = 2;
  while (workspace.trips.some((trip) => trip.id === id)) {
    id = `${base}-${suffix}`;
    suffix += 1;
  }

  const constraints = [];
  if (travelers) constraints.push({ id: 'travelers', label: '同行与起点', value: travelers });
  if (preferences) constraints.push({ id: 'preferences', label: '偏好与约束', value: preferences });
  const summaryBits = [];
  if (travelers) summaryBits.push(`同行与起点：${travelers}`);
  if (preferences) summaryBits.push(`偏好与约束：${preferences}`);
  const now = new Date().toISOString();

  const trip = normalizeTrip({
    id,
    title,
    destination,
    date,
    summary: summaryBits.join('；'),
    constraints,
    plans: [],
    itinerary: [],
    evidence: [],
    gaps: [],
    chat: [],
    routeModel: null,
    solver: null,
    pointsTotal: 0,
    pointsCovered: 0,
    recommendedPlanId: null,
    replanRequested: false,
    updatedAt: now,
  });
  workspace.trips.push(trip);
  workspace.activeTripId = id;
  selectedTripId = id;
  activeTab = 'plans';
  sidebarQuery = '';
  if (isNarrow()) sidebarOpen = false;
  return trip;
}

async function handleNewTripSubmit(event) {
  event.preventDefault();
  newTripError.textContent = '';
  try {
    const trip = createBlankTrip(new FormData(newTripForm));
    newTripForm.reset();
    newTripDialog.close();
    const saved = persistState();
    render('top');
    app.querySelector('#composer-input')?.focus();
    showToast(`已新建「${trip.title}」。`, saved ? 'info' : 'error');
    if (!saved) showToast('已新建，但当前浏览器无法本地保存；刷新后会丢失。', 'error');
  } catch (error) {
    newTripError.textContent = String(error?.message || error);
  }
}

function mergeImportedState(incoming) {
  let added = 0;
  let updated = 0;
  for (const trip of incoming.trips) {
    const index = workspace.trips.findIndex((item) => item.id === trip.id);
    if (index >= 0) {
      workspace.trips[index] = trip;
      updated += 1;
    } else {
      workspace.trips.push(trip);
      added += 1;
    }
  }
  const target = incoming.activeTripId && workspace.trips.some((trip) => trip.id === incoming.activeTripId)
    ? incoming.activeTripId
    : (incoming.trips[incoming.trips.length - 1]?.id || selectedTripId);
  workspace.activeTripId = target;
  selectedTripId = target;
  activeTab = 'plans';
  sidebarQuery = '';
  if (isNarrow()) sidebarOpen = false;
  importDialog.close();
  const count = added + updated;
  const saved = persistState();
  render('top');
  app.querySelector('#composer-input')?.focus();
  showToast(`已导入 ${count} 趟行程（新增 ${added}，更新 ${updated}）。`, saved ? 'info' : 'error');
}

function applyRouteModelToCurrent(rawModel) {
  const trip = currentTrip();
  if (!trip) throw new Error('当前没有可以应用模型的行程。');
  validateRouteModel(rawModel);
  trip.routeModel = rawModel;
  trip.solver = null;
  trip.replanRequested = true;
  activeTab = 'plans';
  addChatMessage(trip, 'assistant', '路线模型已应用到当前行程。输入“重新求解”生成最新方案。');
  importDialog.close();
  const saved = persistState();
  render('latest');
  app.querySelector('#composer-input')?.focus();
  if (!saved) showToast('已应用模型，但当前浏览器无法本地保存；刷新后会丢失改动。', 'error');
}

function handleImportSubmit(event) {
  event.preventDefault();
  importError.textContent = '';
  const rawText = importText.value.trim();
  if (!rawText) {
    importError.textContent = '请选择文件或粘贴 JSON。';
    return;
  }
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (error) {
    importError.textContent = `JSON 解析失败：${String(error?.message || error)}`;
    return;
  }
  try {
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && Array.isArray(parsed.trips)) {
      mergeImportedState(normalizeState(parsed));
    } else if (Array.isArray(parsed)) {
      const incoming = normalizeState({ trips: parsed, activeTripId: parsed[0]?.id });
      mergeImportedState(incoming);
    } else if (parsed && typeof parsed === 'object' && parsed.id && parsed.title && parsed.date) {
      const trip = normalizeTrip(parsed);
      mergeImportedState(normalizeState({ trips: [trip], activeTripId: trip.id }));
    } else if (parsed && typeof parsed === 'object' && parsed.places && parsed.stages && parsed.variants) {
      applyRouteModelToCurrent(parsed);
    } else {
      throw new Error('无法识别这份 JSON。需要完整导出文件（含 trips）、单趟 Trip，或一个 routeModel。');
    }
  } catch (error) {
    importError.textContent = String(error?.message || error);
  }
}

function wireStaticUi() {
  for (const button of document.querySelectorAll('[data-close]')) {
    button.addEventListener('click', () => button.closest('dialog')?.close());
  }
  for (const dialog of [newTripDialog, importDialog]) {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }
  newTripForm.addEventListener('submit', handleNewTripSubmit);
  importForm.addEventListener('submit', handleImportSubmit);
  importFile.addEventListener('change', async () => {
    const file = importFile.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      importError.textContent = '文件过大；导入文件请控制在 5 MB 以内。';
      importFile.value = '';
      return;
    }
    try {
      importText.value = await file.text();
      importError.textContent = '';
    } catch (error) {
      importError.textContent = `文件读取失败：${String(error?.message || error)}`;
    }
  });

  app.addEventListener('click', (event) => {
    const tabButton = event.target.closest('[data-tab]');
    if (tabButton) {
      const nextTab = tabButton.getAttribute('data-tab');
      if (!TABS.some((tab) => tab.id === nextTab) || nextTab === activeTab) return;
      activeTab = nextTab;
      render('preserve');
      if (event.detail === 0) app.querySelector(`[data-tab="${activeTab}"]`)?.focus();
      return;
    }

    const actionButton = event.target.closest('[data-action]');
    if (!actionButton) return;
    const action = actionButton.getAttribute('data-action');
    if (action === 'toggle-sidebar') {
      sidebarOpen = !sidebarOpen;
      render('preserve');
      const focusTarget = sidebarOpen
        ? app.querySelector('.chat-brand [data-action="toggle-sidebar"]')
        : app.querySelector('.chat-topbar [data-action="toggle-sidebar"]');
      focusTarget?.focus();
    } else if (action === 'close-sidebar') {
      sidebarOpen = false;
      render('preserve');
      app.querySelector('.chat-topbar [data-action="toggle-sidebar"]')?.focus();
    } else if (action === 'select-trip') {
      selectTrip(actionButton.getAttribute('data-trip-id') || '');
    } else if (action === 'new-trip') {
      openNewTripDialog();
    } else if (action === 'import') {
      openImportDialog();
    } else if (action === 'export') {
      const filename = downloadState();
      showToast(`已导出 ${workspace.trips.length} 趟行程：${filename}`);
    } else if (action === 'quick-command') {
      sendChatMessage(actionButton.getAttribute('data-command') || '');
    }
  });

  app.addEventListener('input', (event) => {
    if (event.target?.id === 'sidebar-search') {
      sidebarQuery = event.target.value;
      const list = app.querySelector('#sidebar-list');
      if (list) list.innerHTML = renderConversationList();
      return;
    }
    if (event.target?.id === 'composer-input') {
      const trip = currentTrip();
      if (trip) drafts[trip.id] = event.target.value;
      const send = app.querySelector('.chat-send');
      if (send) send.disabled = !event.target.value.trim();
      resizeComposer();
    }
  });

  app.addEventListener('submit', (event) => {
    if (event.target?.id !== 'composer-form') return;
    event.preventDefault();
    sendChatMessage();
  });

  app.addEventListener('keydown', (event) => {
    if (event.target?.id === 'composer-input') {
      if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        sendChatMessage();
      }
      return;
    }
    const current = event.target.closest('[data-tab]');
    if (!current || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    const index = TABS.findIndex((tab) => tab.id === activeTab);
    const offset = event.key === 'ArrowRight' ? 1 : -1;
    const next = TABS[(index + offset + TABS.length) % TABS.length];
    activeTab = next.id;
    render('preserve');
    app.querySelector(`[data-tab="${activeTab}"]`)?.focus();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !sidebarOpen || !isNarrow()) return;
    if (document.querySelector('dialog[open]')) return;
    event.preventDefault();
    sidebarOpen = false;
    render('preserve');
    app.querySelector('.chat-topbar [data-action="toggle-sidebar"]')?.focus();
  });
}

async function init() {
  wireStaticUi();
  let restoreError = null;
  if (storageOK) {
    let saved = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      restoreError = error;
      storageOK = false;
    }
    if (saved) {
      try {
        workspace = normalizeState(JSON.parse(saved));
        selectedTripId = workspace.activeTripId;
      } catch (error) {
        restoreError = error;
      }
    }
  }

  if (!workspace) {
    try {
      const response = await fetch('./data/trips.json', { cache: 'no-store' });
      if (!response.ok) throw new Error(`读取示例行程失败：HTTP ${response.status}`);
      workspace = normalizeState(await response.json());
      selectedTripId = workspace.activeTripId;
    } catch (error) {
      renderFatal(error);
      return;
    }
  }

  render('top');
  if (restoreError) {
    showToast(`浏览器里的旧行程无法读取，已先载入内置示例：${String(restoreError?.message || restoreError)}`, 'error');
  }
}

init();
