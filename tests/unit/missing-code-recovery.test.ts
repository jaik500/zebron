import { describe, expect, it } from 'vitest';

import {
  MISSING_CODE_RELOAD_GAP_MS,
  MISSING_CODE_TRIES,
  nextMissingCodeTry,
} from '../../src/app/core/services/missing-code-recovery';

/**
 * A page's code missing after a deployment (PwaService.recoverFromMissingCode):
 * try 1 updates and reloads, try 2 reloads without the service worker, then stop.
 */
describe('missing page code recovery', () => {
  const now = 1_000_000;

  it('starts at the first try', () => {
    expect(nextMissingCodeTry(null, now)).toEqual({ tries: 1, stored: `${now}:1` });
  });

  it('counts tries within the minute and keeps the first time', () => {
    const first = nextMissingCodeTry(null, now);
    const second = nextMissingCodeTry(first.stored, now + 5_000);
    const third = nextMissingCodeTry(second.stored, now + 10_000);
    expect(second).toEqual({ tries: 2, stored: `${now}:2` });
    expect(third.tries).toBe(3);
    expect(third.tries).toBeGreaterThan(MISSING_CODE_TRIES);
  });

  it('starts again after the minute', () => {
    expect(nextMissingCodeTry(`${now}:3`, now + MISSING_CODE_RELOAD_GAP_MS).tries).toBe(1);
  });

  it('reads the time-only value older copies stored as one try', () => {
    expect(nextMissingCodeTry(String(now), now + 1_000).tries).toBe(2);
  });

  it('starts again on a broken or future value', () => {
    expect(nextMissingCodeTry('nonsense', now).tries).toBe(1);
    expect(nextMissingCodeTry(`${now + 5_000}:1`, now).tries).toBe(1);
  });
});
