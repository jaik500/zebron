import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CanActivateFn, Router, UrlTree } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { PolicyScope } from './policies';
import { PolicyService } from './policy.service';

/** The page where people accept policies before continuing. */
export const ACCEPT_POLICIES_PATH = '/policies/accept';

/**
 * Before a signed-in person opens a page of this scope: if a required
 * policy is not accepted yet (or was renewed by a material change), send
 * them to "Accept to continue", then back here. Signed-out people and the
 * server's render pass through (authGuard handles signing in).
 */
export async function checkPolicies(scope: PolicyScope, returnUrl: string): Promise<true | UrlTree> {
  const router = inject(Router);
  const auth = inject(AuthService);
  const policies = inject(PolicyService);
  if (!isPlatformBrowser(inject(PLATFORM_ID))) return true;

  while (auth.isLoading()) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  if (!auth.firebaseUser()) return true;

  const missing = await policies.missing(scope);
  if (!missing.length) return true;
  return router.createUrlTree([ACCEPT_POLICIES_PATH], { queryParams: { for: scope, return: returnUrl } });
}

/** Route guard: the policies of an application (with the platform's). */
export function policyGuard(scope: PolicyScope): CanActivateFn {
  return (_route, state) => checkPolicies(scope, state.url);
}
