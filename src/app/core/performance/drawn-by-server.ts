import { DOCUMENT, isPlatformServer } from '@angular/common';
import { PLATFORM_ID, REQUEST_CONTEXT, inject } from '@angular/core';
import { Router } from '@angular/router';

import { ZebronRequestContext } from '../country/country';

/** The longest the page drawn by the server waits for its data in the browser before the app takes over. */
const WAIT_MS = 6000;
/** The longest the server waits: a server that has just started may still be reading the list. */
const SERVER_WAIT_MS = 4000;

/**
 * For a route resolver of a page drawn by the server (app.routes.server.ts).
 * Waits for the page's data on the server, and in the browser only while the
 * server's page is still on screen: the app then takes it over without
 * showing "Loading" first. Opened from a link inside Zebron, or from the
 * installed app's own copy, the page shows at once and loads as usual.
 * Never fails: the page shows its own error. A page sent without its data is
 * marked unfinished, and the next visitor gets a new one (server.ts).
 */
export async function forServerPage(load: () => Promise<unknown>): Promise<true> {
  const onServer = isPlatformServer(inject(PLATFORM_ID));
  const takingOver = !inject(Router).navigated && !!inject(DOCUMENT).querySelector('app-root[ng-server-context]');
  if (!onServer && !takingOver) return true;
  const context = inject(REQUEST_CONTEXT, { optional: true }) as ZebronRequestContext | null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let done = false;
  const enough = new Promise<void>((resolve) => (timer = setTimeout(resolve, onServer ? SERVER_WAIT_MS : WAIT_MS)));
  try {
    await Promise.race([load().then(() => (done = true)), enough]);
  } catch {
    // The page loads it again and says what went wrong.
  } finally {
    clearTimeout(timer);
    if (context && !done) context.unfinished = true;
  }
  return true;
}
