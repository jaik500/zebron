import { describe, expect, it, vi } from 'vitest';

import { settleWrite, withCacheFallback } from '../../src/app/core/services/offline-timing';

const never = <T>() => new Promise<T>(() => undefined);
const later = <T>(ms: number, value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));
const failLater = (ms: number, message: string) =>
  new Promise<never>((_, reject) => setTimeout(() => reject(new Error(message)), ms));

describe('settleWrite (writes that do not hang offline)', () => {
  it('says sent when the server answers in time', async () => {
    await expect(settleWrite(later(5, undefined), vi.fn(), 50)).resolves.toBe('sent');
  });

  it('throws a refusal that comes in time, as before', async () => {
    await expect(settleWrite(failLater(5, 'permission-denied'), vi.fn(), 50)).rejects.toThrow('permission-denied');
  });

  it('says queued when the server is slow, and reports a later refusal', async () => {
    const onLateError = vi.fn();
    await expect(settleWrite(failLater(40, 'refused'), onLateError, 10)).resolves.toBe('queued');
    expect(onLateError).not.toHaveBeenCalled();
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(onLateError).toHaveBeenCalledOnce();
  });

  it('says queued for a write that never settles (offline)', async () => {
    await expect(settleWrite(never(), vi.fn(), 10)).resolves.toBe('queued');
  });
});

describe('withCacheFallback (reads that show saved data on a weak signal)', () => {
  it('uses the server answer when it comes in time', async () => {
    const cache = vi.fn(async () => 'saved');
    await expect(withCacheFallback(later(5, 'fresh'), cache, 50)).resolves.toBe('fresh');
    expect(cache).not.toHaveBeenCalled();
  });

  it('shows saved data when the server is slow', async () => {
    await expect(withCacheFallback(never<string>(), async () => 'saved', 10)).resolves.toBe('saved');
  });

  it('keeps waiting for the server when nothing is saved', async () => {
    const cache = async (): Promise<string> => {
      throw new Error('Nothing saved.');
    };
    await expect(withCacheFallback(later(30, 'fresh'), cache, 10)).resolves.toBe('fresh');
  });

  it('passes on a server error that comes in time', async () => {
    await expect(withCacheFallback(failLater(5, 'denied'), async () => 'saved', 50)).rejects.toThrow('denied');
  });
});
