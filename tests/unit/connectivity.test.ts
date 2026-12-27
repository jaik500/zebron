import '@angular/compiler';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { ConnectivityService } from '../../src/app/core/services/connectivity.service';

/** The pages the server sends must not say "You're offline" (seen on zebron.org, 27 December 2026). */
describe('ConnectivityService', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is online on the server, where navigator has no onLine', () => {
    vi.stubGlobal('navigator', { userAgent: 'Node.js/24' });
    expect(new ConnectivityService().online()).toBe(true);
  });

  it('is online where there is no navigator at all', () => {
    vi.stubGlobal('navigator', undefined);
    expect(new ConnectivityService().online()).toBe(true);
  });

  it('says what the browser reports at the start, then follows its events', () => {
    const browser = new EventTarget();
    vi.stubGlobal('window', browser);
    vi.stubGlobal('navigator', { onLine: false });
    const service = new ConnectivityService();
    expect(service.online()).toBe(false);
    browser.dispatchEvent(new Event('online'));
    expect(service.online()).toBe(true);
    browser.dispatchEvent(new Event('offline'));
    expect(service.online()).toBe(false);
  });
});
