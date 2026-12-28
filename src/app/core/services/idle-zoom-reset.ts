import { DestroyRef, PLATFORM_ID, inject } from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { ZoomResetHost, startIdleZoomReset } from './idle-zoom';
import { isTouchScreen, keepsZoom, pageIsBusy } from './idle-zoom-page';

/**
 * Starts {@link startIdleZoomReset} for this page on touch screens (phones
 * and tablets). Call it once in an injection context (the root component);
 * it does nothing on the server or with a mouse.
 */
export function resetZoomWhenIdle(): void {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
  const doc = inject(DOCUMENT);
  const view = doc.defaultView;
  const meta = doc.querySelector('meta[name="viewport"]');
  if (!view || !meta || !isTouchScreen(view)) return;
  const stop = startIdleZoomReset(view as unknown as ZoomResetHost, meta, {
    busy: () => pageIsBusy(doc, view),
    keepZoom: keepsZoom,
    reducedMotion: () => view.matchMedia('(prefers-reduced-motion: reduce)').matches,
  });
  inject(DestroyRef).onDestroy(stop);
}
