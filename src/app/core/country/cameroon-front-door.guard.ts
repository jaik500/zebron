import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';

import { CountryService } from './country.service';

/**
 * The global home page (/) sends visitors in Cameroon to Zebron Cameroon
 * (/cm), so the global page stays global for everyone else.
 *
 * - Browser only: the server renders the global page (robots and link
 *   previews keep it; the server doesn't know a country chosen on the device).
 *   It sends the empty shell to IP addresses in Cameroon (src/server.ts), and
 *   index.html hides the rendered page when the device says Cameroon
 *   (zb-home-wait), so nobody sees the global page before /cm.
 * - Cameroon from any source (profile, the person's choice, IP address, time
 *   zone), except a visit that is Cameroon only because it opened /cm
 *   (source 'frontDoor'): those visitors go home to the global page.
 * - "Zebron international" on /cm (CountryService.stayOnGlobalHome) keeps
 *   the global page for the rest of the visit.
 * - replaceUrl, so Back doesn't return to / and bounce again.
 */
export const cameroonFrontDoorGuard: CanActivateFn = () => {
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return true;
  const country = inject(CountryService);
  if (country.country() !== 'CM' || country.source() === 'frontDoor' || country.staysOnGlobalHome()) return true;
  const router = inject(Router);
  return new RedirectCommand(router.parseUrl('/cm'), { replaceUrl: true });
};
