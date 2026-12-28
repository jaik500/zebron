// What the zoom reset (idle-zoom.ts) asks the page and the device. No Angular here: plain unit tests.

/** localStorage: '1' when the person keeps their zoom on this device (Profile → Settings → Appearance). */
const KEEP_ZOOM_KEY = 'zebron.keep-zoom';

/** For this visit when the browser blocks storage. */
let keepForNow = false;

export function keepsZoom(): boolean {
  try {
    return localStorage.getItem(KEEP_ZOOM_KEY) === '1' || keepForNow;
  } catch {
    return keepForNow;
  }
}

export function setKeepsZoom(keep: boolean): void {
  keepForNow = keep;
  try {
    if (keep) localStorage.setItem(KEEP_ZOOM_KEY, '1');
    else localStorage.removeItem(KEEP_ZOOM_KEY);
  } catch {
    // Storage blocked: the choice lasts until the page is closed.
  }
}

/** Phones and tablets: the main way to point is a finger. */
export function isTouchScreen(view: Window | null): boolean {
  return !!view?.matchMedia?.('(pointer: coarse)').matches;
}

const DIALOGS = '[aria-modal="true"], dialog[open]';
const FIELDS =
  'input:not([type="button"], [type="submit"], [type="reset"], [type="checkbox"], [type="radio"], [type="image"]), textarea, select, [contenteditable]:not([contenteditable="false"]), iframe';

/**
 * true while the page must not change size: a dialog or photo viewer is open,
 * something fills the screen (video), text is selected, or a field is being
 * filled in. A field left behind out of sight (a search box above the table
 * being read) keeps the focus on phones, so it only counts while it shows.
 */
export function pageIsBusy(doc: Document, view: Window): boolean {
  if (doc.fullscreenElement) return true;
  if (Array.from(doc.querySelectorAll(DIALOGS)).some((dialog) => dialog.getClientRects().length > 0)) return true;
  const selection = doc.getSelection();
  if (selection && !selection.isCollapsed) return true;

  const field = doc.activeElement?.closest(FIELDS);
  if (!field) return false;
  const shown = view.visualViewport;
  if (!shown) return true;
  const box = field.getBoundingClientRect();
  return (
    box.right > shown.offsetLeft &&
    box.left < shown.offsetLeft + shown.width &&
    box.bottom > shown.offsetTop &&
    box.top < shown.offsetTop + shown.height
  );
}
