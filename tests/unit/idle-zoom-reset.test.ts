import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startIdleZoomReset, ZoomResetHost } from '../../src/app/core/services/idle-zoom';

const ORIGINAL = 'width=device-width, initial-scale=1';

function setup() {
  const listeners = new Map<string, Set<() => void>>();
  const on = (type: string, fn: () => void) => {
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type)!.add(fn);
  };
  const off = (type: string, fn: () => void) => listeners.get(type)?.delete(fn);
  const viewport = {
    scale: 1,
    addEventListener: (type: string, fn: () => void) => on(`vv:${type}`, fn),
    removeEventListener: (type: string, fn: () => void) => off(`vv:${type}`, fn),
  };
  const host = {
    visualViewport: viewport,
    addEventListener: on,
    removeEventListener: off,
    setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms) as unknown as number,
    clearTimeout: (id: number | undefined) => clearTimeout(id),
  } as unknown as ZoomResetHost;
  let content = ORIGINAL;
  const history: string[] = [];
  const meta = {
    getAttribute: () => content,
    setAttribute: (_: string, value: string) => {
      content = value;
      history.push(value);
    },
  };
  const fire = (type: string) => listeners.get(type)?.forEach((fn) => fn());
  return { viewport, host, meta, history, fire, content: () => content, listeners };
}

describe('startIdleZoomReset', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('zooms back out after 20 seconds without movement, then lets people zoom again', () => {
    const t = setup();
    startIdleZoomReset(t.host, t.meta);
    t.viewport.scale = 2.5;
    t.fire('vv:resize');
    vi.advanceTimersByTime(19_999);
    expect(t.history).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(t.content()).toBe(`${ORIGINAL}, maximum-scale=1`);
    vi.advanceTimersByTime(300);
    expect(t.content()).toBe(ORIGINAL);
  });

  it('starts the 20 seconds again on every touch, scroll or key press', () => {
    const t = setup();
    startIdleZoomReset(t.host, t.meta);
    t.viewport.scale = 2;
    t.fire('vv:resize');
    vi.advanceTimersByTime(15_000);
    t.fire('touchmove');
    vi.advanceTimersByTime(15_000);
    t.fire('keydown');
    vi.advanceTimersByTime(15_000);
    expect(t.history).toEqual([]);
    vi.advanceTimersByTime(5_000);
    expect(t.history).toHaveLength(1);
  });

  it('does nothing at normal size', () => {
    const t = setup();
    startIdleZoomReset(t.host, t.meta);
    t.fire('touchstart');
    t.fire('vv:scroll');
    vi.advanceTimersByTime(60_000);
    expect(t.history).toEqual([]);
  });

  it('does nothing when the person zoomed back out before the 20 seconds', () => {
    const t = setup();
    startIdleZoomReset(t.host, t.meta);
    t.viewport.scale = 2;
    t.fire('vv:resize');
    vi.advanceTimersByTime(10_000);
    t.viewport.scale = 1;
    vi.advanceTimersByTime(10_000);
    expect(t.history).toEqual([]);
  });

  it('stops listening when stopped', () => {
    const t = setup();
    const stop = startIdleZoomReset(t.host, t.meta);
    t.viewport.scale = 2;
    t.fire('vv:resize');
    stop();
    vi.advanceTimersByTime(30_000);
    expect(t.history).toEqual([]);
    expect([...t.listeners.values()].every((set) => set.size === 0)).toBe(true);
  });
});
