import '@angular/compiler';
import { createEnvironmentInjector, EnvironmentInjector, Injector, PLATFORM_ID, runInInjectionContext } from '@angular/core';
import { Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const firebase = vi.hoisted(() => ({
  answer: null as null | ((user: unknown) => Promise<void>),
  getDoc: vi.fn(),
}));

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: (_auth: unknown, listener: (user: unknown) => Promise<void>) => {
    firebase.answer = listener;
    return () => undefined;
  },
}));
vi.mock('firebase/firestore', () => ({
  doc: (_db: unknown, ...path: string[]) => path.join('/'),
  getDoc: firebase.getDoc,
}));
vi.mock('../../src/app/core/services/firebase-config', () => ({
  firebaseAuth: {},
  firestore: {},
  markOfflineDataForClearing: () => undefined,
}));
vi.mock('../../src/app/core/services/audit.service', () => ({ AuditService: class {} }));
vi.mock('../../src/app/core/services/logger.service', () => ({
  LoggerService: class {
    debug() {}
    info() {}
    warn() {}
    error() {}
  },
}));
vi.mock('../../src/app/core/country/country.service', () => ({
  CountryService: class {
    chosen = () => false;
    useProfileCountry() {}
  },
}));
vi.mock('../../src/app/core/appearance/appearance.service', () => ({
  AppearanceService: class {
    chosen = () => false;
  },
}));
vi.mock('../../src/app/core/policies/policy.service', () => ({
  PolicyService: class {
    missing = async () => [];
  },
}));

import { AppearanceService } from '../../src/app/core/appearance/appearance.service';
import { CountryService } from '../../src/app/core/country/country.service';
import { authGuard } from '../../src/app/core/guards/auth.guard';
import { PolicyService } from '../../src/app/core/policies/policy.service';
import { AuditService } from '../../src/app/core/services/audit.service';
import { AuthService } from '../../src/app/core/services/auth.service';
import { LoggerService } from '../../src/app/core/services/logger.service';

const HINT = 'zebron.signedIn';

function storage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  };
}

const reload = vi.fn();

/** A page load: a new application, with the storage the browser kept. */
function openPage() {
  const application = createEnvironmentInjector(
    [
      ...[AuthService, AuditService, LoggerService, CountryService, AppearanceService, PolicyService].map((service) => ({
        provide: service,
        useFactory: () => new (service as new () => object)(),
      })),
      { provide: PLATFORM_ID, useValue: 'browser' },
      { provide: Router, useValue: { createUrlTree: (path: string[]) => path[0] } },
    ],
    Injector.NULL as EnvironmentInjector,
  );
  const auth = application.get(AuthService);
  let guard: unknown = 'waiting';
  void runInInjectionContext(
    application,
    () => authGuard({} as never, { url: '/partner/org/o1/educore' } as never) as Promise<unknown>,
  ).then((answer) => (guard = answer));
  return { auth, guard: () => guard };
}

const person = { uid: 'u1' };
const found = (data: object) => ({ exists: () => true, id: 'u1', data: () => data });
const refused = Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' });

describe('AuthService on a slow or failing start', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('localStorage', storage());
    vi.stubGlobal('sessionStorage', storage());
    vi.stubGlobal('window', { location: { reload } });
    reload.mockReset();
    firebase.getDoc.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('opens the page again instead of /login when a saved sign-in was not found, and only once', async () => {
    localStorage.setItem(HINT, '1');

    const first = openPage();
    await firebase.answer!(null);
    await vi.advanceTimersByTimeAsync(1000);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(first.guard()).toBe('waiting');
    expect(localStorage.getItem(HINT)).toBe('1');

    const second = openPage();
    await firebase.answer!(null);
    await vi.advanceTimersByTimeAsync(1000);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(second.guard()).toBe('/login');
    expect(localStorage.getItem(HINT)).toBeNull();
  });

  it('can try again on a later visit once the sign-in was found', async () => {
    localStorage.setItem(HINT, '1');
    firebase.getDoc.mockResolvedValue(found({}));

    openPage();
    await firebase.answer!(null);
    const second = openPage();
    await firebase.answer!(person);
    await vi.advanceTimersByTimeAsync(1000);
    expect(second.guard()).toBe(true);

    openPage();
    await firebase.answer!(null);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('sends a visitor who was never signed in to /login at once', async () => {
    const page = openPage();
    await firebase.answer!(null);
    await vi.advanceTimersByTimeAsync(100);
    expect(reload).not.toHaveBeenCalled();
    expect(page.guard()).toBe('/login');
  });

  it('does not reopen the page when session storage is blocked (it could never stop)', async () => {
    localStorage.setItem(HINT, '1');
    vi.stubGlobal('sessionStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
    });
    const page = openPage();
    await firebase.answer!(null);
    await vi.advanceTimersByTimeAsync(100);
    expect(reload).not.toHaveBeenCalled();
    expect(page.guard()).toBe('/login');
  });

  it('reads a refused profile once more before any page opens, so an administrator stays one', async () => {
    firebase.getDoc.mockRejectedValueOnce(refused).mockResolvedValue(found({ platformRole: 'platform-admin' }));
    const page = openPage();
    const answered = firebase.answer!(person);
    await vi.advanceTimersByTimeAsync(5000);
    expect(page.guard()).toBe('waiting');
    await vi.advanceTimersByTimeAsync(2000);
    await answered;
    expect(page.guard()).toBe(true);
    expect(page.auth.isAdmin).toBe(true);
  });

  it('reads it only once more, and not at all after another error', async () => {
    firebase.getDoc.mockRejectedValue(refused);
    openPage();
    let answered = firebase.answer!(person);
    await vi.advanceTimersByTimeAsync(20_000);
    await answered;
    expect(firebase.getDoc).toHaveBeenCalledTimes(2);

    firebase.getDoc.mockReset().mockRejectedValue(Object.assign(new Error('offline'), { code: 'unavailable' }));
    const page = openPage();
    answered = firebase.answer!(person);
    await vi.advanceTimersByTimeAsync(100);
    await answered;
    expect(firebase.getDoc).toHaveBeenCalledTimes(1);
    expect(page.guard()).toBe(true);
  });
});
