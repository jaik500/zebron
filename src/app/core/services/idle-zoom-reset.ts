import { DestroyRef, PLATFORM_ID, inject } from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { ZOOM_IDLE_MS, ZoomResetHost, startIdleZoomReset } from './idle-zoom';

/**
 * Starts {@link startIdleZoomReset} for this page on touch screens (phones
 * and tablets). Call it once in an injection context (the root component);
 * it does nothing on the server or with a mouse.
 */
export function resetZoomWhenIdle(idleMs = ZOOM_IDLE_MS): void {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
  const doc = inject(DOCUMENT);
  const view = doc.defaultView;
  const meta = doc.querySelector('meta[name="viewport"]');
  if (!view || !meta || !view.matchMedia?.('(pointer: coarse)').matches) return;
  const stop = startIdleZoomReset(view as unknown as ZoomResetHost, meta, idleMs);
  inject(DestroyRef).onDestroy(stop);
}
