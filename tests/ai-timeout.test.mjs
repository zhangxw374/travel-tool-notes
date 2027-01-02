import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AI_IDLE_TIMEOUT_MS,
  AI_MAX_TIMEOUT_MS,
  AI_PLAN_MAX_TIMEOUT_MS,
  aiRequestBudget,
  aiTimeoutMessage,
  nextAiTimeout,
} from '../assets/ai-timeout.js';

test('route-plan requests get a longer total budget while idle timeout stays bounded', () => {
  assert.deepEqual(aiRequestBudget(), { idleMs: AI_IDLE_TIMEOUT_MS, maxMs: AI_MAX_TIMEOUT_MS });
  assert.deepEqual(aiRequestBudget({ autoPlan: true }), { idleMs: AI_IDLE_TIMEOUT_MS, maxMs: AI_PLAN_MAX_TIMEOUT_MS });
  assert.ok(AI_PLAN_MAX_TIMEOUT_MS > AI_MAX_TIMEOUT_MS);
});

test('recent streaming or tool activity extends the idle deadline', () => {
  const budget = aiRequestBudget({ autoPlan: true });
  const startedAt = 1_000_000;
  const first = nextAiTimeout({ startedAt, lastActivityAt: startedAt, now: startedAt, ...budget });
  assert.deepEqual(first, { delay: AI_IDLE_TIMEOUT_MS, reason: 'idle' });

  const activeAt = startedAt + 90_000;
  const afterActivity = nextAiTimeout({ startedAt, lastActivityAt: activeAt, now: activeAt, ...budget });
  assert.deepEqual(afterActivity, { delay: AI_IDLE_TIMEOUT_MS, reason: 'idle' });
  assert.ok(activeAt + afterActivity.delay > startedAt + AI_IDLE_TIMEOUT_MS);
});

test('the overall cap still stops a request that keeps producing activity forever', () => {
  const budget = aiRequestBudget({ autoPlan: true });
  const startedAt = 1_000_000;
  const lastActivityAt = startedAt + AI_PLAN_MAX_TIMEOUT_MS - 10_000;
  const result = nextAiTimeout({ startedAt, lastActivityAt, now: lastActivityAt, ...budget });
  assert.deepEqual(result, { delay: 10_000, reason: 'max' });
  assert.match(aiTimeoutMessage(result.reason, { maxMs: budget.maxMs }), /600 秒/);
});

test('idle timeout text explains no new output instead of a fixed total wait', () => {
  assert.match(aiTimeoutMessage('idle'), /连续 120 秒没有收到新的输出/);
  assert.match(aiTimeoutMessage('idle'), /稍后重试/);
});
