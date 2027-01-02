import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ROUTE_PLAN_INTERNAL_INSTRUCTION,
  ROUTE_PLAN_USER_TEXT,
  canGenerateRoutePlan,
  hideSupersededRoutePlanErrors,
  isHiddenChatMessage,
  isLegacyRoutePlanPrompt,
  shouldAutoStartRoutePlan,
} from '../assets/route-plan.js';

const planningTrip = (extra = {}) => ({
  id: 'trip-1',
  title: '崇左过年',
  destination: '崇左',
  planning: { days: 5, adults: 20 },
  routeModel: null,
  plans: [],
  chat: [],
  ...extra,
});

test('a formal trip with planning and no route is auto-planned once when AI tools are ready', () => {
  const trip = planningTrip();
  assert.equal(canGenerateRoutePlan(trip, { aiReady: true, toolsEnabled: true }), true);
  assert.equal(shouldAutoStartRoutePlan(trip, { aiReady: true, toolsEnabled: true }), true);
  assert.equal(shouldAutoStartRoutePlan({ ...trip, autoPlanAttemptedAt: '2027-01-02T10:00:00Z' }, { aiReady: true }), false);
  assert.equal(shouldAutoStartRoutePlan(trip, { aiReady: false }), false);
  assert.equal(shouldAutoStartRoutePlan(trip, { aiReady: true, toolsEnabled: false }), false);
  assert.equal(shouldAutoStartRoutePlan(trip, { aiReady: true, pending: true }), false);
});

test('placeholder, already planned or route-bearing trips are not auto-planned', () => {
  assert.equal(shouldAutoStartRoutePlan(planningTrip({ placeholder: true }), { aiReady: true }), false);
  assert.equal(shouldAutoStartRoutePlan(planningTrip({ planning: null }), { aiReady: true }), false);
  assert.equal(shouldAutoStartRoutePlan(planningTrip({ routeModel: { places: {} } }), { aiReady: true }), false);
  assert.equal(shouldAutoStartRoutePlan(planningTrip({ plans: [{ id: 'A' }] }), { aiReady: true }), false);
  assert.equal(canGenerateRoutePlan(planningTrip({ chat: [{ role: 'user', text: 'hello' }] }), { aiReady: true }), true);
});

test('the technical route-plan prompt is never shown as user-facing chat', () => {
  const legacy = '请根据当前行程的全部条件生成可行的 routeModel，为多日阶段标注 day，运行本地求解器，并根据 planningAudit 修正未通过项；确认 complete 后才汇报完成。';
  assert.equal(isLegacyRoutePlanPrompt(legacy), true);
  assert.equal(isHiddenChatMessage({ role: 'user', text: legacy }), true);
  assert.equal(isHiddenChatMessage({ role: 'user', text: '我想规划 5 天的崇左行程。' }), false);
  assert.equal(isHiddenChatMessage({ role: 'user', text: ROUTE_PLAN_USER_TEXT, meta: { hidden: true } }), true);
  assert.match(ROUTE_PLAN_INTERNAL_INSTRUCTION, /planningAudit\.complete 为 true/);
  assert.match(ROUTE_PLAN_INTERNAL_INSTRUCTION, /多日行程的每个 stage 都要标注/);
});

test('old failed attempts for an automatic plan are hidden when a retry replaces them', () => {
  const legacy = { role: 'user', text: '请根据当前行程的全部条件生成可行的 routeModel，为多日阶段标注 day，确认 complete 后才汇报完成。' };
  const failed = { role: 'assistant', text: '模型请求超时', meta: { kind: 'ai', status: 'error' } };
  const hiddenRequest = { role: 'user', text: ROUTE_PLAN_USER_TEXT, meta: { hidden: true, kind: 'route-plan' } };
  const normalError = { role: 'assistant', text: '普通问答失败', meta: { kind: 'ai', status: 'error' } };
  const normalUser = { role: 'user', text: '普通问题' };
  assert.equal(hideSupersededRoutePlanErrors([legacy, failed]), 1);
  assert.equal(failed.meta.hidden, true);
  assert.equal(failed.meta.status, 'error');
  const next = { role: 'assistant', text: '新结果', meta: { kind: 'ai', status: 'ok' } };
  assert.equal(hideSupersededRoutePlanErrors([hiddenRequest, { ...failed, meta: { kind: 'ai', status: 'error' } }, next]), 1);
  assert.equal(hideSupersededRoutePlanErrors([normalUser, normalError]), 0);
  assert.equal(normalError.meta.hidden, undefined);
});
