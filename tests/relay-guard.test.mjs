import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clientAddress,
  createRateLimiter,
  isAllowedRelayHost,
  parseHostAllowlist,
  parseOriginAllowlist,
  parseTrustProxyHops,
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

test('relay origin allowlist parses configured origins and ignores unsafe entries', () => {
  assert.deepEqual(
    [...parseOriginAllowlist(undefined, ['https://zhangxw374.github.io'])],
    ['https://zhangxw374.github.io'],
  );
  assert.deepEqual(
    [...parseOriginAllowlist('https://Example.org/path, http://localhost:8787, *, ftp://bad.example, invalid', [])],
    ['https://example.org', 'http://localhost:8787'],
  );
  assert.deepEqual([...parseOriginAllowlist('', [])], []);
});

test('relay trust proxy accepts explicit hop counts only', () => {
  assert.equal(parseTrustProxyHops(undefined), 0);
  assert.equal(parseTrustProxyHops('0'), 0);
  assert.equal(parseTrustProxyHops('false'), 0);
  assert.equal(parseTrustProxyHops('off'), 0);
  assert.equal(parseTrustProxyHops('true'), 1);
  assert.equal(parseTrustProxyHops('1'), 1);
  assert.equal(parseTrustProxyHops(' 2 '), 2);
  assert.equal(parseTrustProxyHops('-1'), 0);
  assert.equal(parseTrustProxyHops('1.5'), 0);
  assert.equal(parseTrustProxyHops('unknown'), 0);
});

test('relay client address ignores forwarded headers by default and reads from the trusted edge', () => {
  const headers = { 'x-forwarded-for': '198.51.100.1, 203.0.113.7, 10.0.0.2' };
  assert.equal(clientAddress(headers, '10.0.0.1'), '10.0.0.1');
  assert.equal(clientAddress(headers, '10.0.0.1', { trustProxy: 1 }), '10.0.0.2');
  assert.equal(clientAddress(headers, '10.0.0.1', { trustProxy: 2 }), '203.0.113.7');
  assert.equal(clientAddress(headers, '10.0.0.1', { trustProxy: 9 }), '198.51.100.1');
  assert.equal(clientAddress({ 'x-forwarded-for': 'forged, unknown' }, '10.0.0.1', { trustProxy: 1 }), '10.0.0.1');
  assert.equal(clientAddress({}, '127.0.0.1'), '127.0.0.1');
  assert.equal(clientAddress({}, '127.0.0.1', { trustProxy: 1 }), '127.0.0.1');
  assert.equal(clientAddress({}, ''), 'unknown');
});
