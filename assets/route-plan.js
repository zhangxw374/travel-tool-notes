export const ROUTE_PLAN_USER_TEXT = '请根据这些旅行条件直接生成路线和方案。';

export const ROUTE_PLAN_INTERNAL_INSTRUCTION = [
  '用户刚刚在条件表单中提交了这趟旅行的规划条件，期望直接得到可执行方案。',
  '请立即根据当前行程的 planning、目的地、日期和全部约束完成路线规划：需要时查询路线、天气或公开信息，先调用 get_route_model_guide 查看规范，再生成包含完整 day 标注的 routeModel 并调用 apply_route_model；多日行程的每个 stage 都要标注从 1 开始的 day，并覆盖 planning.days 的每一天。',
  '每次修改路线模型后都要确认本地求解成功并检查 planningAudit；有未通过项时针对原因修正并重新验证，直到 planningAudit.complete 为 true。不得在路线未完成或仅凭计划时声称完成；无法自动验证或需人工确认的项目要逐项说明，必要时记录缺口。',
  '不要把本段内部指令复述给用户，不要要求用户再次点击“生成路线”，也不要只给泛泛的旅行建议。成功后直接说明方案结果、关键假设和仍需人工确认或核实的事项。',
].join(' ');

export function isLegacyRoutePlanPrompt(text) {
  const value = String(text || '').trim();
  return /^请根据当前行程的全部条件生成可行的\s*routeModel/i.test(value)
    && /确认\s*complete\s*后才汇报完成。?\s*$/.test(value);
}

export function isHiddenChatMessage(message) {
  if (!message) return false;
  return message.meta?.hidden === true
    || (message.role === 'user' && isLegacyRoutePlanPrompt(message.text));
}

export function isRoutePlanRequestMessage(message) {
  return message?.role === 'user'
    && (message.meta?.kind === 'route-plan' || isLegacyRoutePlanPrompt(message.text));
}

export function hideSupersededRoutePlanErrors(chat) {
  if (!Array.isArray(chat)) return 0;
  let previous = null;
  let hidden = 0;
  for (const message of chat) {
    if (!message || typeof message !== 'object') continue;
    const isError = message.role === 'assistant' && message.meta?.status === 'error';
    if (isError) {
      if (isRoutePlanRequestMessage(previous)) {
        message.meta = { ...message.meta, hidden: true };
        hidden += 1;
      }
      continue;
    }
    previous = message;
  }
  return hidden;
}

export function canGenerateRoutePlan(trip, { aiReady = false, toolsEnabled = true, pending = false } = {}) {
  if (!aiReady || !toolsEnabled || pending) return false;
  if (!trip || typeof trip !== 'object') return false;
  if (trip.placeholder === true) return false;
  if (!trip.planning || typeof trip.planning !== 'object') return false;
  if (trip.routeModel) return false;
  if (Array.isArray(trip.plans) && trip.plans.length > 0) return false;
  return true;
}

export function shouldAutoStartRoutePlan(trip, options = {}) {
  return canGenerateRoutePlan(trip, options) && !trip.autoPlanAttemptedAt;
}
