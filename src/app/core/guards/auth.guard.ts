import { inject } from '@angular/core';
import {
  CanActivateFn,
  Router,
} from '@angular/router';

import { AuthService } from '../services/auth.service';

/**
 * Protect routes that require an authenticated
 * Firebase user.
 *
 * This guard is intentionally different from
 * adminGuard. It allows any authenticated Zebron
 * user to access the route.
 */
export const authGuard: CanActivateFn = async () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // Wait until AuthService has finished resolving
  // the current Firebase authentication state.
  while (authService.isLoading()) {
    await new Promise((resolve) =>
      setTimeout(resolve, 50)
    );
  }


  // Authentication is based on Firebase Auth.
  if (authService.firebaseUser()) {

    return true;
  }


  return router.createUrlTree(['/login']);
};