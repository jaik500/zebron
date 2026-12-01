import { DestroyRef, PLATFORM_ID, inject } from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';

/** How long without a touch, scroll or key press before the screen may sleep again. */
export const READING_IDLE_MS = 3 * 60 * 1000;

const ACTIVITY_EVENTS = ['pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll'] as const;

/**
 * Keeps the screen on while the person is actively reading this page
 * (Screen Wake Lock API). Call it in an injection context, for example a
 * component constructor; it stops when the component is destroyed.
 *
 * - Takes the lock when the page opens and on every touch, scroll or key press.
 * - Lets it go after `idleMs` without activity, so a phone left on a table still sleeps.
 * - The browser drops the lock when the tab is hidden; it is taken again when the
 *   page is visible and the person interacts.
 * - Does nothing on the server, on browsers without the API (older iOS Safari)
 *   or on insecure origins, and ignores refusals (for example battery saver).
 */
export function keepScreenAwakeWhileReading(idleMs = READING_IDLE_MS): void {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
  const doc = inject(DOCUMENT);
  const destroyRef = inject(DestroyRef);
  const view = doc.defaultView;
  const wakeLock = view?.isSecureContext ? view.navigator.wakeLock : undefined;
  if (!view || !wakeLock) return;

  let sentinel: WakeLockSentinel | null = null;
  let requesting = false;
  let destroyed = false;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  let lastActivity = 0;

  const release = () => {
    const current = sentinel;
    sentinel = null;
    current?.release().catch(() => undefined);
  };

  const acquire = async () => {
    if (destroyed || sentinel || requesting || doc.visibilityState !== 'visible') return;
    requesting = true;
    try {
      const lock = await wakeLock.request('screen');
      if (destroyed) {
        lock.release().catch(() => undefined);
        return;
      }
      sentinel = lock;
      lock.addEventListener('release', () => {
        if (sentinel === lock) sentinel = null;
      });
    } catch {
      // Refused (battery saver, permissions policy, page not visible): the screen sleeps as usual.
    } finally {
      requesting = false;
    }
  };

  const onActivity = () => {
    const now = Date.now();
    if (now - lastActivity < 1000) return; // scroll fires many times a second
    lastActivity = now;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(release, idleMs);
    void acquire();
  };

  const onVisibilityChange = () => {
    if (doc.visibilityState === 'visible') {
      lastActivity = 0;
      onActivity();
    } else {
      clearTimeout(idleTimer);
      release();
    }
  };

  // Capture phase so scrolling inside any panel of the page counts too.
  const listenerOptions: AddEventListenerOptions = { capture: true, passive: true };
  for (const type of ACTIVITY_EVENTS) doc.addEventListener(type, onActivity, listenerOptions);
  doc.addEventListener('visibilitychange', onVisibilityChange);

  destroyRef.onDestroy(() => {
    destroyed = true;
    for (const type of ACTIVITY_EVENTS) doc.removeEventListener(type, onActivity, listenerOptions);
    doc.removeEventListener('visibilitychange', onVisibilityChange);
    clearTimeout(idleTimer);
    release();
  });

  onActivity();
}
