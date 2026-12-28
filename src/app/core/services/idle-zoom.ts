/** How long a zoomed-in phone screen may stay still before it goes back to normal size. */
export const ZOOM_IDLE_MS = 10_000;

/** Zoom above this counts as zoomed in (pinch zoom, or the browser zooming into a form field). */
const ZOOMED_IN_SCALE = 1.01;

/** How long the way back to normal size takes. */
export const ZOOM_GLIDE_MS = 250;

/**
 * The last step before the original tag comes back. Not 1: the browser only
 * moves when the tag's scale really changes.
 */
const LAST_STEP_SCALE = 1.001;

/** How long the last step stays, for browsers that read the tag a little later. */
const RESET_HOLD_MS = 300;

const ACTIVITY_EVENTS = [
  'touchstart',
  'touchmove',
  'touchend',
  'touchcancel',
  'pointerdown',
  'keydown',
  'input',
  'wheel',
  'focusout',
  'selectionchange',
  'scroll',
] as const;

type ActivityListener = (event?: Event) => void;

/** The parts of `window` this needs; a plain object in tests. */
export interface ZoomResetHost {
  visualViewport: Pick<VisualViewport, 'scale' | 'addEventListener' | 'removeEventListener'> | null;
  addEventListener(type: string, listener: ActivityListener, options?: AddEventListenerOptions): void;
  removeEventListener(type: string, listener: ActivityListener, options?: EventListenerOptions): void;
  setTimeout(handler: () => void, ms: number): number;
  clearTimeout(id: number | undefined): void;
  requestAnimationFrame(handler: () => void): number;
  cancelAnimationFrame(id: number): void;
  performance: { now(): number };
}

/** The page's `<meta name="viewport">`, or null. */
export interface ViewportMeta {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
}

export interface IdleZoomOptions {
  idleMs?: number;
  /** true while the page must stay as it is (a field, selected text, a dialog): asked again `idleMs` later. */
  busy?: () => boolean;
  /** true when the person chose to keep their zoom. */
  keepZoom?: () => boolean;
  /** true when the device asks for less motion: no glide. */
  reducedMotion?: () => boolean;
}

/** The viewport tag with another starting (and largest) scale. */
export function viewportAtScale(content: string, scale: number): string {
  const kept = content
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part && !/^(initial|maximum)-scale\s*=/i.test(part));
  const value = scale.toFixed(3);
  return [...kept, `initial-scale=${value}`, `maximum-scale=${value}`].join(', ');
}

/**
 * On phones and tablets: when the person has zoomed in (pinched, or the
 * browser zoomed into a form field) and then nothing moves on the screen for
 * `idleMs` (no touch, scroll, zoom, key press or typing), the page glides back
 * to its normal size so it fits the screen again. Never while a finger is on
 * the screen or while `busy()`.
 *
 * Browsers have no "set zoom" call. Changing `initial-scale` in the viewport
 * tag makes Chrome apply that scale at once and keep the scroll position, so
 * the scale is walked down to 1 and the original tag put back: people can
 * always zoom in again. (Adding only `maximum-scale=1`, as before December
 * 27, 2026, limits the next pinch but leaves a zoomed page as it is.)
 *
 * Returns a function that stops it.
 */
export function startIdleZoomReset(
  host: ZoomResetHost,
  meta: ViewportMeta,
  options: IdleZoomOptions = {},
): () => void {
  const viewport = host.visualViewport;
  if (!viewport) return () => undefined;

  const { idleMs = ZOOM_IDLE_MS, busy, keepZoom, reducedMotion } = options;
  const original = meta.getAttribute('content') ?? 'width=device-width, initial-scale=1';
  let idleTimer: number | undefined;
  let holdTimer: number | undefined;
  let frame: number | undefined;
  let resetting = false;
  let touching = false;

  const zoomedIn = () => viewport.scale > ZOOMED_IN_SCALE;

  const arm = () => {
    host.clearTimeout(idleTimer);
    idleTimer = zoomedIn() ? host.setTimeout(onIdle, idleMs) : undefined;
  };

  /** Puts the original tag back; from the middle of the glide this also goes straight to normal size. */
  const finish = () => {
    if (frame !== undefined) host.cancelAnimationFrame(frame);
    host.clearTimeout(holdTimer);
    frame = holdTimer = undefined;
    if (resetting) meta.setAttribute('content', original);
    resetting = false;
  };

  const lastStep = () => {
    frame = undefined;
    meta.setAttribute('content', viewportAtScale(original, LAST_STEP_SCALE));
    holdTimer = host.setTimeout(finish, RESET_HOLD_MS);
  };

  const resetZoom = () => {
    resetting = true;
    if (reducedMotion?.()) return lastStep();
    const from = viewport.scale;
    const start = host.performance.now();
    const step = () => {
      const progress = Math.max(0, (host.performance.now() - start) / ZOOM_GLIDE_MS);
      if (progress >= 1) return lastStep();
      meta.setAttribute('content', viewportAtScale(original, Math.max(LAST_STEP_SCALE, from ** (1 - progress))));
      frame = host.requestAnimationFrame(step);
    };
    frame = host.requestAnimationFrame(step);
  };

  const onIdle = () => {
    idleTimer = undefined;
    if (!zoomedIn() || keepZoom?.()) return;
    if (touching || busy?.()) return arm();
    resetZoom();
  };

  /** Any movement: start the 10 seconds again while zoomed in; nothing to do at normal size. */
  const onActivity: ActivityListener = (event) => {
    const touches = (event as TouchEvent | undefined)?.touches;
    if (touches) touching = touches.length > 0;
    if (resetting) {
      // A finger during the glide: don't fight it.
      if (event?.type === 'touchstart') finish();
      return;
    }
    arm();
  };

  const passive: AddEventListenerOptions = { passive: true, capture: true };
  // Zooming and panning the zoomed page move the visual viewport.
  viewport.addEventListener('resize', onActivity);
  viewport.addEventListener('scroll', onActivity);
  for (const type of ACTIVITY_EVENTS) host.addEventListener(type, onActivity, passive);

  return () => {
    host.clearTimeout(idleTimer);
    finish();
    viewport.removeEventListener('resize', onActivity);
    viewport.removeEventListener('scroll', onActivity);
    for (const type of ACTIVITY_EVENTS) host.removeEventListener(type, onActivity, passive);
  };
}
