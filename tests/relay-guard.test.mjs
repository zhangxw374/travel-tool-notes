import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clientAddress,
  createRateLimiter,
  isAllowedRelayHost,
  parseHostAllowlist,
} from '../relay/guard.mjs';

test('relay host validation allows the configured host and loopback only for loopback clients', () => {
  const allowed = parseHostAllowlist(undefined, ['preview-1723e70eb5eef967.up.railway.app']);
  assert.equal(isAllowedRelayHost('preview-1723e70eb5eef967.up.railway.app', allowed, '203.0.113.9'), true);
  assert.equal(isAllowedRelayHost('preview-1723e70eb5eef967.up.railway.app:443', allowed, '203.0.113.9'), true);
  assert.equal(isAllowedRelayHost('evil.example', allowed, '203.0.113.9'), false);
  assert.equal(isAllowedRelayHost('', allowed, '127.0.0.1'), false);
  assert.equal(isAllowedRelayHost('127.0.0.1:8877', allowed, '127.0.0.1'), true);
  assert.equal(isAllowedRelayHost('localhost:8787', allowed, '::1'), true);
  assert.equal(isAllowedRelayHost('127.0.0.1:8877', allowed, '203.0.113.9'), false);
});

test('relay rate limiter enforces a per-key fixed window and reports retry time', () => {
  const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });
  assert.equal(limiter.take('ip-a', 0).allowed, true);
  assert.equal(limiter.take('ip-a', 10).allowed, true);
  const blocked = limiter.take('ip-a', 20);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSeconds, 1);
  assert.equal(limiter.take('ip-b', 20).allowed, true);
  assert.equal(limiter.take('ip-a', 1000).allowed, true);
});

test('relay client address uses the first forwarded address and falls back to the socket', () => {
  assert.equal(clientAddress({ 'x-forwarded-for': '203.0.113.7, 10.0.0.2' }, '10.0.0.1'), '203.0.113.7');
  assert.equal(clientAddress({}, '127.0.0.1'), '127.0.0.1');
  assert.equal(clientAddress({}, ''), 'unknown');
});
