/** How long a zoomed-in phone screen may stay still before it goes back to normal size. */
export const ZOOM_IDLE_MS = 20_000;

/** Zoom above this counts as zoomed in (pinch zoom, or the browser zooming into a form field). */
const ZOOMED_IN_SCALE = 1.01;

/** How long the zoom lock stays on while the browser resets the zoom. */
const RESET_HOLD_MS = 300;

const ACTIVITY_EVENTS = ['touchstart', 'touchmove', 'pointerdown', 'keydown', 'input', 'wheel'] as const;

/** The parts of `window` this needs; a plain object in tests. */
export interface ZoomResetHost {
  visualViewport: Pick<VisualViewport, 'scale' | 'addEventListener' | 'removeEventListener'> | null;
  addEventListener(type: string, listener: () => void, options?: AddEventListenerOptions): void;
  removeEventListener(type: string, listener: () => void, options?: EventListenerOptions): void;
  setTimeout(handler: () => void, ms: number): number;
  clearTimeout(id: number | undefined): void;
}

/** The page's `<meta name="viewport">`, or null. */
export interface ViewportMeta {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
}

/**
 * On phones: when the person has zoomed in (pinched, or the browser zoomed
 * into a form field) and then nothing moves on the screen for `idleMs`
 * (no touch, scroll, zoom, key press or typing), the page goes back to its
 * normal size so the whole form fits the screen again.
 *
 * Browsers have no "set zoom" call, so the reset briefly adds
 * `maximum-scale=1` to the viewport tag (which makes the browser zoom back
 * out) and then restores the original tag, so people can still zoom in.
 *
 * Returns a function that stops it.
 */
export function startIdleZoomReset(
  host: ZoomResetHost,
  meta: ViewportMeta,
  idleMs = ZOOM_IDLE_MS,
): () => void {
  const viewport = host.visualViewport;
  if (!viewport) return () => undefined;

  let idleTimer: number | undefined;
  let holdTimer: number | undefined;
  let resetting = false;
  const original = meta.getAttribute('content') ?? 'width=device-width, initial-scale=1';

  const zoomedIn = () => viewport.scale > ZOOMED_IN_SCALE;

  const resetZoom = () => {
    idleTimer = undefined;
    if (!zoomedIn()) return;
    resetting = true;
    meta.setAttribute('content', `${original}, maximum-scale=1`);
    holdTimer = host.setTimeout(() => {
      holdTimer = undefined;
      meta.setAttribute('content', original);
      resetting = false;
    }, RESET_HOLD_MS);
  };

  /** Any movement: start the 20 seconds again while zoomed in; nothing to do at normal size. */
  const onActivity = () => {
    if (resetting) return;
    host.clearTimeout(idleTimer);
    idleTimer = zoomedIn() ? host.setTimeout(resetZoom, idleMs) : undefined;
  };

  const passive: AddEventListenerOptions = { passive: true, capture: true };
  // Zooming and panning the zoomed page move the visual viewport.
  viewport.addEventListener('resize', onActivity);
  viewport.addEventListener('scroll', onActivity);
  host.addEventListener('scroll', onActivity, passive);
  for (const type of ACTIVITY_EVENTS) host.addEventListener(type, onActivity, passive);

  return () => {
    host.clearTimeout(idleTimer);
    host.clearTimeout(holdTimer);
    if (resetting) meta.setAttribute('content', original);
    viewport.removeEventListener('resize', onActivity);
    viewport.removeEventListener('scroll', onActivity);
    host.removeEventListener('scroll', onActivity, passive);
    for (const type of ACTIVITY_EVENTS) host.removeEventListener(type, onActivity, passive);
  };
}
