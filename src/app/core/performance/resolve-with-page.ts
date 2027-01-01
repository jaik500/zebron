import { EnvironmentInjector, inject, runInInjectionContext } from '@angular/core';
import { ResolveFn } from '@angular/router';

/**
 * A route's data loader that is downloaded with its page instead of with the
 * startup code. The page's file exports the loader, so there is no extra file:
 *
 *   resolve: { job: resolveWithPage(() => import('./job-detail.component').then((m) => m.jobResolver)) },
 *   loadComponent: () => import('./job-detail.component').then((m) => m.JobDetailComponent),
 *
 * A loader imported at the top of app.routes.ts puts its services and stores in
 * what every page downloads (tests/unit/startup-code.test.ts).
 */
export function resolveWithPage<T>(load: () => Promise<ResolveFn<T>>): ResolveFn<T> {
  return async (route, state) => {
    // Taken before waiting: inject() works only while the router is calling.
    const injector = inject(EnvironmentInjector);
    const resolver = await load();
    return runInInjectionContext(injector, () => resolver(route, state)) as Promise<T>;
  };
}
