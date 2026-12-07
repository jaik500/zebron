import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import {
  CanActivateFn,
  Router,
} from '@angular/router';

import { AuthService } from '../services/auth.service';
import { ACCEPT_POLICIES_PATH } from '../policies/policy.guard';
import { PolicyService } from '../policies/policy.service';

/**
 * Protect routes that require an authenticated
 * Firebase user.
 *
 * This guard is intentionally different from
 * adminGuard. It allows any authenticated Zebron
 * user to access the route.
 *
 * Signed-in people must also have accepted the platform's required
 * policies (Terms of Use, Privacy Policy); if not, they go to "Accept to
 * continue" first and come back (src/app/core/policies).
 */
export const authGuard: CanActivateFn = async (_route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const policies = inject(PolicyService);
  const inBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  // Wait until AuthService has finished resolving
  // the current Firebase authentication state.
  while (authService.isLoading()) {
    await new Promise((resolve) =>
      setTimeout(resolve, 50)
    );
  }


  // Authentication is based on Firebase Auth.
  if (authService.firebaseUser()) {
    const missing = inBrowser ? await policies.missing('platform') : [];
    if (missing.length) {
      return router.createUrlTree([ACCEPT_POLICIES_PATH], { queryParams: { for: 'platform', return: state.url } });
    }

    return true;
  }


  return router.createUrlTree(['/login']);
};