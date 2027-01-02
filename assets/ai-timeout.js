export const AI_IDLE_TIMEOUT_MS = 120000;
export const AI_MAX_TIMEOUT_MS = 300000;
export const AI_PLAN_MAX_TIMEOUT_MS = 600000;

export function aiRequestBudget({ autoPlan = false } = {}) {
  return {
    idleMs: AI_IDLE_TIMEOUT_MS,
    maxMs: autoPlan ? AI_PLAN_MAX_TIMEOUT_MS : AI_MAX_TIMEOUT_MS,
  };
}

export function nextAiTimeout({ startedAt, lastActivityAt, now = Date.now(), idleMs, maxMs }) {
  const idleDeadline = lastActivityAt + idleMs;
  const maxDeadline = startedAt + maxMs;
  const reason = idleDeadline <= maxDeadline ? 'idle' : 'max';
  return {
    delay: Math.max(0, (reason === 'idle' ? idleDeadline : maxDeadline) - now),
    reason,
  };
}

export function aiTimeoutMessage(reason = 'idle', { maxMs = AI_MAX_TIMEOUT_MS } = {}) {
  if (reason === 'max') {
    return `模型请求超时：本次生成超过 ${Math.round(maxMs / 1000)} 秒仍未完成，请稍后重试。`;
  }
  return `模型请求超时：连续 ${Math.round(AI_IDLE_TIMEOUT_MS / 1000)} 秒没有收到新的输出，请检查网络或稍后重试。`;
}
