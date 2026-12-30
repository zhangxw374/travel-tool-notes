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
let feedback = null;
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
  for (const key of ['plans', 'itinerary', 'evidence', 'gaps', 'constraints']) {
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

function committedFeedback(tone, text) {
  const saved = persistState();
  return {
    tone,
    text: saved ? text : `${text} 当前浏览器无法本地保存，刷新后会丢失改动。`,
  };
}

function currentTrip() {
  if (!workspace) return null;
  return workspace.trips.find((trip) => trip.id === selectedTripId) || workspace.trips[0] || null;
}

function deriveStatus(trip) {
  if (!trip.routeModel) return { code: 'unmodelled', text: '还没有路线模型；导入模型或完整行程后可重新求解。' };
  if (trip.replanRequested) return { code: 'stale', text: '有新信息或模型改动，等待重新求解。' };
  if (trip.solver?.status === 'infeasible') return { code: 'infeasible', text: '上一次求解没有可行方案，等待调整模型。' };
  if (!Array.isArray(trip.plans) || trip.plans.length === 0) return { code: 'ready', text: '路线模型已就绪，点「重新求解」生成方案。' };
  return { code: 'solved', text: '模型已求解；改动只保存在本机浏览器。' };
}

function renderFeedback() {
  if (!feedback) return '<div id="web-feedback"></div>';
  const tone = feedback.tone;
  const cls = tone === 'error' ? 'tp-ai-error' : tone === 'ok' ? 'tp-ai-status' : 'tp-ai-status web-info';
  const role = tone === 'error' ? 'alert' : 'status';
  return `<div id="web-feedback" class="${cls}" role="${role}">${esc(feedback.text)}</div>`;
}

function renderPlans(trip, macau) {
  if (!Array.isArray(trip.plans) || trip.plans.length === 0) {
    const message = !trip.routeModel
      ? '这趟行程目前只有基本条件。静态网页不进行联网研究，也不调用模型；请先把包含 routeModel 的 JSON 通过「导入」附到当前行程，再点「重新求解」。'
      : '路线模型已经载入，但还没有方案。点上方「重新求解」即可生成可行路线。';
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
  const items = itinerary.map((step, index) => {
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

function render() {
  if (!workspace) return;
  const trip = currentTrip();
  if (!trip) return;
  selectedTripId = trip.id;

  const recommended = Array.isArray(trip.plans)
    ? (trip.plans.find((plan) => plan && plan.id === trip.recommendedPlanId) || trip.plans.find((plan) => plan?.recommended) || trip.plans[0])
    : null;
  const gaps = Array.isArray(trip.gaps) ? trip.gaps : [];
  const openGaps = gaps.filter((gap) => gap?.status !== 'resolved').length;
  const blockingGaps = gaps.filter((gap) => gap?.status !== 'resolved' && gap?.blocking === true).length;
  const macau = isMacauTrip(trip);
  const status = deriveStatus(trip);
  const hasPlans = Array.isArray(trip.plans) && trip.plans.length > 0;
  const multiple = workspace.trips.length > 1;
  const persistenceNote = storageOK
    ? '改动只保存在本机浏览器。'
    : '当前浏览器禁止本地保存，刷新后会丢失改动。';
  const hint = `${persistenceNote}${status.text}`;

  const tabs = TABS.map((tab) => `
<button type="button" role="tab" aria-label="${esc(tab.label)}" data-tab="${tab.id}" class="tp-tab" aria-selected="${tab.id === activeTab}" tabindex="${tab.id === activeTab ? '0' : '-1'}">${esc(tab.label)}</button>`).join('');

  const tripPicker = multiple
    ? `<label><span class="web-trip-label">行程</span><select id="trip-select" class="tp-trip-select" aria-label="切换行程">${workspace.trips.map((item) => `<option value="${esc(item.id)}"${item.id === trip.id ? ' selected' : ''}>${esc(item.title)} · ${esc(item.date)}</option>`).join('')}</select></label>`
    : '';

  const constraints = Array.isArray(trip.constraints) && trip.constraints.length
    ? `<ul class="tp-constraints" aria-label="行程条件">${trip.constraints.map((item) => `<li class="tp-constraint"><b>${esc(item?.label || '')}</b><span>${esc(item?.value || '')}</span></li>`).join('')}</ul>`
    : '';

  const gapNote = blockingGaps > 0 ? '有阻塞项待处理' : openGaps > 0 ? '均为非阻塞缺口' : '没有未决缺口';

  let panel = '';
  if (activeTab === 'itinerary') {
    panel = `
<section id="panel-itinerary" role="tabpanel" aria-label="行程">
  <p class="tp-section-note">时间均为计划值；步数按每步约0.7米估算。</p>
  ${renderTimeline(trip.itinerary)}
</section>`;
  } else if (activeTab === 'evidence') {
    panel = `
<section id="panel-evidence" role="tabpanel" aria-label="证据">
  <p class="tp-section-note">每条事实保留来源与可信状态；未核实的内容不会写成确定结论。</p>
  ${renderEvidence(trip.evidence)}
</section>`;
  } else if (activeTab === 'gaps') {
    panel = `
<section id="panel-gaps" role="tabpanel" aria-label="缺口">
  <p class="tp-section-note">需要额外调查的问题；先在台账里查证，再把结果写回。</p>
  ${renderGaps(gaps)}
</section>`;
  } else {
    panel = renderPlans(trip, macau);
  }

  app.innerHTML = `
<div class="tp-root">
  <div class="tp-shell">
    <header class="tp-hero">
      <div class="tp-hero-main">
        ${COMPASS_MARK}
        <div>
          <div class="tp-eyebrow">行旅 · 工具手记</div>
          <h1 class="tp-title">${esc(trip.title)}</h1>
          ${trip.summary ? `<p class="tp-subtitle">${esc(trip.summary)}</p>` : ''}
        </div>
      </div>
      <div class="tp-hero-side">
        <div class="tp-date"><small>行程日期</small><strong>${esc(trip.date)}</strong></div>
      </div>
    </header>
    ${macau ? BORDER_GATE : '<div class="tp-border-rule tp-border-rule-plain" aria-hidden="true"></div>'}
    <div class="tp-kpis">
      <div class="tp-kpi">
        <div class="tp-kpi-label">地图点</div>
        <div class="tp-kpi-value">${hasPlans ? `${esc(trip.pointsCovered ?? '—')} / ${esc(trip.pointsTotal ?? '—')}` : '— / —'}</div>
        <div class="tp-kpi-note">首选方案覆盖</div>
      </div>
      <div class="tp-kpi">
        <div class="tp-kpi-label">总步数</div>
        <div class="tp-kpi-value">${recommended?.steps !== undefined && recommended?.steps !== null ? `约 ${esc(formatSteps(recommended.steps))} 步` : '—'}</div>
        <div class="tp-kpi-note">首选方案</div>
      </div>
      <div class="tp-kpi">
        <div class="tp-kpi-label">往返城际</div>
        <div class="tp-kpi-value">${recommended?.costCnyPerPerson !== undefined && recommended?.costCnyPerPerson !== null ? `¥${esc(recommended.costCnyPerPerson)}` : '—'}</div>
        <div class="tp-kpi-note">每人；不含餐饮、门票</div>
      </div>
      <div class="tp-kpi">
        <div class="tp-kpi-label">待核实</div>
        <div class="tp-kpi-value">${openGaps} 项</div>
        <div class="tp-kpi-note">${gapNote}</div>
      </div>
    </div>
    ${constraints}
    <section class="tp-ai web-desk" aria-label="行程工具">
      <div class="tp-ai-head">
        <div>
          <div class="tp-ai-eyebrow">案头</div>
          <h2 class="tp-ai-label">继续这趟行程</h2>
        </div>
        <p class="tp-ai-hint">${esc(hint)}</p>
      </div>
      <div class="tp-ai-actions">
        <button type="button" class="tp-ai-submit" data-action="solve">重新求解</button>
        <div class="tp-ai-links">
          <button type="button" class="tp-ai-secondary" data-action="new-trip">新建一趟旅行</button>
          <button type="button" class="tp-ai-secondary" data-action="import">导入</button>
          <button type="button" class="tp-ai-secondary" data-action="export">导出</button>
        </div>
      </div>
      ${renderFeedback()}
    </section>
    ${trip.replanRequested ? '<div class="tp-alert">有新信息已记入台账，等待重新求解。</div>' : ''}
    <div class="tp-toolbar">
      <div class="tp-tabs" role="tablist" aria-label="行程视图">${tabs}</div>
      <div class="tp-meta">
        ${tripPicker}
        <span>状态更新 ${esc(formatDateTime(trip.updatedAt))}</span>
      </div>
    </div>
    ${panel}
    <footer class="tp-footer">
      <span>本机共保存 ${workspace.trips.length} 趟行程 · 静态网页不会自动联网研究；AI 研究与对话不在本页运行。</span>
      <span><a href="${esc(REPO_URL)}" target="_blank" rel="noopener noreferrer">GitHub 仓库</a> · 不订票 · 不登录 · 不包含实时余位</span>
    </footer>
  </div>
</div>`;
  document.title = `${trip.title} · 行旅 · 工具手记`;
}

function renderFatal(error) {
  const message = error && error.message ? error.message : String(error);
  app.innerHTML = `
<div class="tp-root">
  <div class="tp-shell">
    <div class="tp-empty tp-empty-guide">
      <strong>没能打开手记</strong>
      <p>${esc(message)}</p>
      <p>请通过 GitHub Pages 或本地 HTTP 服务打开页面；直接双击 index.html 时，浏览器会阻止读取 data/trips.json 和加载 ES 模块。</p>
    </div>
  </div>
</div>`;
}

function selectTrip(id) {
  if (!workspace.trips.some((trip) => trip.id === id)) return;
  selectedTripId = id;
  workspace.activeTripId = id;
  activeTab = 'plans';
  feedback = committedFeedback('info', `已切换到「${workspace.trips.find((trip) => trip.id === id).title}」。`);
  render();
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
  feedback = committedFeedback('info', `已新建「${title}」。它目前只有基本条件；导入包含 routeModel 的 JSON 后即可重新求解。`);
  render();
}

async function handleNewTripSubmit(event) {
  event.preventDefault();
  newTripError.textContent = '';
  try {
    createBlankTrip(new FormData(newTripForm));
    newTripForm.reset();
    newTripDialog.close();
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
  const count = added + updated;
  feedback = committedFeedback('ok', `已导入 ${count} 趟行程（新增 ${added}，更新 ${updated}）。`);
  importDialog.close();
  render();
}

function applyRouteModelToCurrent(rawModel) {
  const trip = currentTrip();
  if (!trip) throw new Error('当前没有可以应用模型的行程。');
  validateRouteModel(rawModel);
  trip.routeModel = rawModel;
  trip.solver = null;
  trip.replanRequested = true;
  trip.updatedAt = new Date().toISOString();
  activeTab = 'plans';
  feedback = committedFeedback('info', '路线模型已应用到当前行程；点「重新求解」生成最新方案。');
  importDialog.close();
  render();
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

function solveCurrent() {
  const trip = currentTrip();
  if (!trip) return;
  const blocking = (trip.gaps || []).filter((gap) => gap?.status !== 'resolved' && gap?.blocking === true);
  if (blocking.length) {
    feedback = {
      tone: 'error',
      text: `还有阻塞性缺口：${blocking.map((gap) => gap.title || gap.id).join('、')}。请先处理后再重新求解。`,
    };
    render();
    return;
  }
  if (!trip.routeModel) {
    feedback = { tone: 'error', text: '这趟行程还没有路线模型。请在「导入」里粘贴包含 routeModel 的 JSON。' };
    render();
    return;
  }

  let result;
  try {
    validateRouteModel(trip.routeModel);
    result = solveModel(trip.routeModel, { date: trip.date });
  } catch (error) {
    feedback = { tone: 'error', text: `路线模型无法求解：${String(error?.message || error)}` };
    render();
    return;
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
    feedback = committedFeedback('ok', `已按当前模型重算：${result.plans.length} 个方案已更新。`);
  } else {
    trip.replanRequested = true;
    trip.updatedAt = now;
    const reason = result.reports.find((report) => report.feasible === false)?.reason || '';
    feedback = committedFeedback('error', `当前模型下没有可行方案，原方案未被覆盖。${reason ? ` ${reason}` : ''}`);
  }
  render();
}

function exportState() {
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
  feedback = { tone: 'info', text: `已导出 ${workspace.trips.length} 趟行程：${filename}` };
  render();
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
      render();
      if (event.detail === 0) app.querySelector(`[data-tab="${activeTab}"]`)?.focus();
      return;
    }
    const actionButton = event.target.closest('[data-action]');
    if (!actionButton) return;
    const action = actionButton.getAttribute('data-action');
    if (action === 'solve') solveCurrent();
    else if (action === 'new-trip') {
      newTripForm.reset();
      newTripError.textContent = '';
      newTripDialog.showModal();
    } else if (action === 'import') {
      importForm.reset();
      importError.textContent = '';
      importDialog.showModal();
    } else if (action === 'export') exportState();
  });

  app.addEventListener('change', (event) => {
    if (event.target && event.target.id === 'trip-select') selectTrip(event.target.value);
  });

  app.addEventListener('keydown', (event) => {
    const current = event.target.closest('[data-tab]');
    if (!current) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const index = TABS.findIndex((tab) => tab.id === activeTab);
    const offset = event.key === 'ArrowRight' ? 1 : -1;
    const next = TABS[(index + offset + TABS.length) % TABS.length];
    activeTab = next.id;
    render();
    app.querySelector(`[data-tab="${activeTab}"]`)?.focus();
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
    if (restoreError) {
      feedback = {
        tone: 'error',
        text: `浏览器里的旧行程无法读取，已先载入内置示例：${String(restoreError?.message || restoreError)}`,
      };
    }
  }
  render();
}

init();
