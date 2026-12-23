import '@angular/compiler';
import { createEnvironmentInjector, EnvironmentInjector, Injector } from '@angular/core';
import { describe, expect, it, vi } from 'vitest';

const listeners = vi.hoisted(() => new Set<unknown>());

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: (_auth: unknown, listener: unknown) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
}));
vi.mock('firebase/firestore', () => ({}));
vi.mock('../../src/app/core/services/firebase-config', () => ({ firebaseAuth: {}, firestore: {} }));
vi.mock('../../src/app/core/services/audit.service', () => ({ AuditService: class {} }));
vi.mock('../../src/app/core/services/logger.service', () => ({ LoggerService: class {} }));
vi.mock('../../src/app/core/country/country.service', () => ({ CountryService: class {} }));
vi.mock('../../src/app/core/appearance/appearance.service', () => ({ AppearanceService: class {} }));

import { AppearanceService } from '../../src/app/core/appearance/appearance.service';
import { CountryService } from '../../src/app/core/country/country.service';
import { AuditService } from '../../src/app/core/services/audit.service';
import { AuthService } from '../../src/app/core/services/auth.service';
import { LoggerService } from '../../src/app/core/services/logger.service';

/**
 * On the server every rendered page is its own application, while the
 * Firebase sign-in object is shared by all of them: a listener left on it
 * keeps the whole page in memory.
 */
describe('AuthService on the server', () => {
  it('leaves no listener behind when a rendered page is destroyed', () => {
    for (let page = 0; page < 5; page++) {
      const application = createEnvironmentInjector(
        [AuthService, AuditService, LoggerService, CountryService, AppearanceService].map((service) => ({
          provide: service,
          useFactory: () => new (service as new () => object)(),
        })),
        Injector.NULL as EnvironmentInjector,
      );
      application.get(AuthService);
      expect(listeners.size).toBe(1);
      application.destroy();
      expect(listeners.size).toBe(0);
    }
  });
});
