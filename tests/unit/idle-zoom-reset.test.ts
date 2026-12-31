import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ZOOM_GLIDE_MS, startIdleZoomReset, viewportAtScale, ZoomResetHost } from '../../src/app/core/services/idle-zoom';
import { pageIsBusy } from '../../src/app/core/services/idle-zoom-page';

const ORIGINAL = 'width=device-width, initial-scale=1';

function setup() {
  type Listener = (event?: unknown) => void;
  const listeners = new Map<string, Set<Listener>>();
  const on = (type: string, fn: Listener) => {
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type)!.add(fn);
  };
  const off = (type: string, fn: Listener) => listeners.get(type)?.delete(fn);
  const viewport = {
    scale: 1,
    addEventListener: (type: string, fn: Listener) => on(`vv:${type}`, fn),
    removeEventListener: (type: string, fn: Listener) => off(`vv:${type}`, fn),
  };
  const host = {
    visualViewport: viewport,
    addEventListener: on,
    removeEventListener: off,
    setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms) as unknown as number,
    clearTimeout: (id: number | undefined) => clearTimeout(id),
    requestAnimationFrame: (fn: () => void) => setTimeout(fn, 16) as unknown as number,
    cancelAnimationFrame: (id: number) => clearTimeout(id),
    performance: { now: () => Date.now() },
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
  const fire = (type: string, touches?: number) =>
    listeners.get(type)?.forEach((fn) => fn({ type, ...(touches === undefined ? {} : { touches: { length: touches } }) }));
  return { viewport, host, meta, history, fire, content: () => content, listeners };
}

describe('startIdleZoomReset', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('zooms back out after 10 seconds without movement, then lets people zoom again', () => {
    const t = setup();
    startIdleZoomReset(t.host, t.meta);
    t.viewport.scale = 2.5;
    t.fire('vv:resize');
    vi.advanceTimersByTime(9_999);
    expect(t.history).toEqual([]);
    vi.advanceTimersByTime(1);
    vi.advanceTimersByTime(ZOOM_GLIDE_MS + 50);
    // It walks down from the person's zoom, and ends on a scale that is not the page's own.
    const scales = t.history.map((value) => Number(/initial-scale=([\d.]+)/.exec(value)![1]));
    expect(scales.length).toBeGreaterThan(5);
    expect(scales[0]).toBeLessThanOrEqual(2.5);
    expect(scales).toEqual([...scales].sort((a, b) => b - a));
    expect(scales.at(-1)).toBe(1.001);
    vi.advanceTimersByTime(300);
    expect(t.content()).toBe(ORIGINAL);
  });

  it('starts the 10 seconds again on every touch, scroll or key press', () => {
    const t = setup();
    startIdleZoomReset(t.host, t.meta);
    t.viewport.scale = 2;
    t.fire('vv:resize');
    vi.advanceTimersByTime(7_000);
    t.fire('touchmove');
    vi.advanceTimersByTime(7_000);
    t.fire('keydown');
    vi.advanceTimersByTime(7_000);
    expect(t.history).toEqual([]);
    vi.advanceTimersByTime(3_000 + 16);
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

  it('does nothing when the person zoomed back out before the 10 seconds', () => {
    const t = setup();
    startIdleZoomReset(t.host, t.meta);
    t.viewport.scale = 2;
    t.fire('vv:resize');
    vi.advanceTimersByTime(5_000);
    t.viewport.scale = 1;
    vi.advanceTimersByTime(5_000);
    expect(t.history).toEqual([]);
  });

  it('goes back in one step when the device asks for less motion', () => {
    const t = setup();
    startIdleZoomReset(t.host, t.meta, { reducedMotion: () => true });
    t.viewport.scale = 3;
    t.fire('vv:resize');
    vi.advanceTimersByTime(10_300);
    expect(t.history).toEqual([viewportAtScale(ORIGINAL, 1.001), ORIGINAL]);
  });

  it('waits while a finger rests on the screen, then 10 seconds more', () => {
    const t = setup();
    startIdleZoomReset(t.host, t.meta);
    t.viewport.scale = 2;
    t.fire('touchstart', 2);
    t.fire('touchend', 1);
    vi.advanceTimersByTime(45_000);
    expect(t.history).toEqual([]);
    t.fire('touchend', 0);
    vi.advanceTimersByTime(9_999);
    expect(t.history).toEqual([]);
    vi.advanceTimersByTime(400);
    expect(t.history.length).toBeGreaterThan(0);
  });

  it('waits while the page is busy, and asks again', () => {
    const t = setup();
    let busy = true;
    startIdleZoomReset(t.host, t.meta, { busy: () => busy });
    t.viewport.scale = 2;
    t.fire('input');
    vi.advanceTimersByTime(35_000);
    expect(t.history).toEqual([]);
    busy = false;
    vi.advanceTimersByTime(10_100);
    expect(t.history.length).toBeGreaterThan(0);
  });

  it('keeps the zoom when the person chose to', () => {
    const t = setup();
    startIdleZoomReset(t.host, t.meta, { keepZoom: () => true });
    t.viewport.scale = 2;
    t.fire('vv:resize');
    vi.advanceTimersByTime(60_000);
    expect(t.history).toEqual([]);
  });

  it('puts the page tag back at once when a finger lands during the way back', () => {
    const t = setup();
    startIdleZoomReset(t.host, t.meta);
    t.viewport.scale = 4;
    t.fire('vv:resize');
    vi.advanceTimersByTime(10_100);
    expect(t.content()).not.toBe(ORIGINAL);
    t.fire('touchstart', 1);
    expect(t.content()).toBe(ORIGINAL);
    const steps = t.history.length;
    vi.advanceTimersByTime(1_000);
    expect(t.history).toHaveLength(steps);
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

describe('viewportAtScale', () => {
  it('changes only the scales and never forbids zooming', () => {
    expect(viewportAtScale('width=device-width, initial-scale=1, maximum-scale=3, viewport-fit=cover', 1.5)).toBe(
      'width=device-width, viewport-fit=cover, initial-scale=1.500, maximum-scale=1.500',
    );
  });
});

describe('pageIsBusy', () => {
  const view = { visualViewport: { offsetLeft: 100, offsetTop: 200, width: 150, height: 300 } } as unknown as Window;
  const page = (over: object = {}) =>
    ({
      fullscreenElement: null,
      querySelectorAll: () => [],
      getSelection: () => ({ isCollapsed: true }),
      activeElement: null,
      ...over,
    }) as unknown as Document;
  const field = (left: number, top: number) => ({
    closest: () => ({ getBoundingClientRect: () => ({ left, top, right: left + 80, bottom: top + 40 }) }),
  });

  it('is free when nothing is going on', () => {
    expect(pageIsBusy(page(), view)).toBe(false);
    expect(pageIsBusy(page({ activeElement: { closest: () => null } }), view)).toBe(false);
  });

  it('is busy with an open dialog, selected text or a full-screen video, not with a hidden dialog', () => {
    expect(pageIsBusy(page({ querySelectorAll: () => [{ getClientRects: () => [{}] }] }), view)).toBe(true);
    expect(pageIsBusy(page({ querySelectorAll: () => [{ getClientRects: () => [] }] }), view)).toBe(false);
    expect(pageIsBusy(page({ getSelection: () => ({ isCollapsed: false }) }), view)).toBe(true);
    expect(pageIsBusy(page({ fullscreenElement: {} }), view)).toBe(true);
  });

  it('is busy with the field on the screen, not with one left out of sight', () => {
    expect(pageIsBusy(page({ activeElement: field(120, 250) }), view)).toBe(true);
    expect(pageIsBusy(page({ activeElement: field(120, 20) }), view)).toBe(false);
  });
});
