import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FixedWindowRateLimiter } from '../src/lib/rateLimiter';

test('bloqueia após o limite e libera quando a janela expira', () => {
  const limiter = new FixedWindowRateLimiter(2, 1000);
  assert.equal(limiter.hit('ip', 0).allowed, true);
  assert.equal(limiter.hit('ip', 10).allowed, true);
  const blocked = limiter.hit('ip', 20);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSeconds, 1);
  assert.equal(limiter.hit('outro-ip', 20).allowed, true);
  assert.equal(limiter.hit('ip', 1001).allowed, true);
});

test('reset libera a chave imediatamente', () => {
  const limiter = new FixedWindowRateLimiter(1, 60_000);
  limiter.hit('k', 0);
  assert.equal(limiter.hit('k', 1).allowed, false);
  limiter.reset('k');
  assert.equal(limiter.hit('k', 2).allowed, true);
});
