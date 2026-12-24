import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { SITE_OPEN, applicationOfUrl, blockedPage, cleanSiteStatus } from '../../src/app/core/site-status/site-status';

const maintenance = { maintenance: true, message: 'Back at 6 pm.', off: {}, pricing: false };
const closed = { maintenance: false, message: '', off: { blog: 'disabled', 'jobs-training': 'maintenance' } as const, pricing: false };

describe('site status (maintenance mode and application switches)', () => {
  it('closes nothing when everything is on', () => {
    expect(blockedPage(SITE_OPEN, '/jobs', null, false)).toBeNull();
  });

  it('closes every page to visitors in maintenance mode, not to platform administrators', () => {
    expect(blockedPage(maintenance, '/', null, false)?.reason).toBe('platform');
    expect(blockedPage(maintenance, '/partner/org/a/dashboard', null, false)?.reason).toBe('platform');
    expect(blockedPage(maintenance, '/jobs', null, true)).toBeNull();
  });

  it('never closes sign-in, the admin area, help or the legal pages', () => {
    for (const url of ['/login?returnUrl=/admin', '/admin', '/admin/configuration/maintenance', '/support', '/contact', '/privacy', '/terms']) {
      expect(blockedPage(maintenance, url, null, false), url).toBeNull();
    }
    expect(blockedPage({ ...SITE_OPEN, off: { 'test-center': 'disabled' } }, '/admin/test-center', 'test-center', true)).toBeNull();
    expect(blockedPage(maintenance, '/administrator-jobs', null, false)?.reason).toBe('platform');
  });

  it('closes one application: Off to everyone, Maintenance to everyone but administrators', () => {
    expect(blockedPage(closed, '/blog/my-post', null, true)?.reason).toBe('disabled');
    expect(blockedPage(closed, '/jobs/123?x=1', null, false)).toEqual({ reason: 'maintenance', application: 'jobs-training' });
    expect(blockedPage(closed, '/jobs', null, true)).toBeNull();
    expect(blockedPage(closed, '/market', null, false)).toBeNull();
    expect(blockedPage(closed, '/partner/org/a/blog', 'blog', false)?.reason).toBe('disabled');
  });

  it('knows the application of pages whose routes do not name one', () => {
    expect(applicationOfUrl('/companies/zebron/jobs')).toBe('jobs-training');
    expect(applicationOfUrl('/companies/zebron/employees')).toBeNull();
    expect(applicationOfUrl('/companies/zebron')).toBeNull();
    expect(applicationOfUrl('/partner/org/o1/inventory/scan')).toBe('assets-inventory');
    expect(applicationOfUrl('/')).toBeNull();
  });

  it('treats anything unexpected as open', () => {
    expect(cleanSiteStatus(null)).toEqual(SITE_OPEN);
    expect(cleanSiteStatus({ maintenance: 'true', off: { blog: 'enabled', jobs: 3 } })).toEqual(SITE_OPEN);
    expect(cleanSiteStatus({ pricing: 'yes' }).pricing).toBe(false);
  });

  it('says when prices are published', () => {
    expect(cleanSiteStatus({ pricing: true }).pricing).toBe(true);
  });
});

describe('the page shell', () => {
  it('hides the page behind the notice and never removes the router outlet', () => {
    const shell = readFileSync('src/app/app.ts', 'utf8').replace(/\r/g, '');
    expect(shell).toMatch(/<div \[class\.contents\]="!closed\(\)" \[class\.hidden\]="!!closed\(\)">\s*<router-outlet \/>\s*<\/div>/);
  });
});
