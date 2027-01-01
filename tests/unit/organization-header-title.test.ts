import '@angular/compiler';
import { Injector, runInInjectionContext, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ResolveEnd, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/app/core/services/partner-organization-context.service', () => ({
  PartnerOrganizationContextService: class PartnerOrganizationContextService {},
}));
vi.mock('../../src/app/core/i18n/i18n.service', () => ({ I18nService: class I18nService {} }));

import { I18nService } from '../../src/app/core/i18n/i18n.service';
import {
  isOrganizationPagePath,
  organizationHeaderTitle,
} from '../../src/app/core/services/organization-header-title';
import { PageTitleService } from '../../src/app/core/services/page-title.service';
import { PartnerOrganizationContextService } from '../../src/app/core/services/partner-organization-context.service';

const NAME = 'Douala Supermarket';

describe('Header title rule of organization pages', () => {
  it('knows the pages of an organization', () => {
    expect(isOrganizationPagePath('partner/org/:organizationId/dashboards')).toBe(true);
    expect(isOrganizationPagePath('partner/org/:organizationId')).toBe(true);
    for (const path of [
      undefined,
      '',
      'partner',
      'partner/dashboard',
      'join/:organizationId/:groupId',
      'organization-unavailable/:organizationId',
    ]) {
      expect(isOrganizationPagePath(path)).toBe(false);
    }
  });

  it('shows the name, or the name with the application after it', () => {
    expect(organizationHeaderTitle(NAME, null, 'Partner Portal')).toBe(NAME);
    expect(organizationHeaderTitle(NAME, `${NAME} Learning`, 'Partner Portal')).toBe(`${NAME} Learning`);
    expect(organizationHeaderTitle(` ${NAME} `, 'Business Operations', 'Partner Portal')).toBe(NAME);
    expect(organizationHeaderTitle('Rond', 'RondConnect', 'Partner Portal')).toBe('Rond');
  });

  it('has a title before the name is known', () => {
    expect(organizationHeaderTitle(null, null, 'Partner Portal')).toBe('Partner Portal');
    expect(organizationHeaderTitle(' ', 'Community', 'Partner Portal')).toBe('Community');
  });
});

describe('PageTitleService', () => {
  const events = new Subject<unknown>();
  const organizations = signal<{ id: string; name: string }[]>([]);
  let service: PageTitleService;

  const open = (path: string, params: Record<string, string>, data: Record<string, unknown>) => {
    const root = {
      data: {},
      paramMap: new Map(),
      firstChild: {
        data,
        paramMap: new Map(Object.entries(params)),
        routeConfig: { path },
        firstChild: null,
      },
    };
    events.next(new ResolveEnd(1, '', '', { root } as never));
  };

  beforeEach(() => {
    organizations.set([{ id: 'a', name: NAME }]);
    const emptyRoot = { data: {}, paramMap: new Map(), firstChild: null };
    const injector = Injector.create({
      providers: [
        { provide: Router, useValue: { events, routerState: { snapshot: { root: emptyRoot } } } },
        { provide: Title, useValue: { setTitle: () => undefined } },
        { provide: I18nService, useValue: { t: (text: string) => text } },
        {
          provide: PartnerOrganizationContextService,
          useValue: { organizations, organization: signal(null) },
        },
      ],
    });
    service = runInInjectionContext(injector, () => new PageTitleService());
  });

  it('shows the organization on its pages, whatever the page asks for', () => {
    open(
      'partner/org/:organizationId/business-operations',
      { organizationId: 'a' },
      { title: 'Partner | Business Operations' },
    );
    expect(service.title()).toBe(NAME);
    expect(service.organizationPage()).toBe(true);
    service.setTitle('Business Operations');
    expect(service.title()).toBe(NAME);
    service.setTitle(`${NAME} Learning`);
    expect(service.title()).toBe(`${NAME} Learning`);
  });

  it('forgets the previous page and leaves other pages alone', () => {
    open('partner/org/:organizationId/courses', { organizationId: 'a' }, {});
    service.setTitle(`${NAME} Learning`);
    open('partner/org/:organizationId/dashboards', { organizationId: 'a' }, {});
    expect(service.title()).toBe(NAME);
    open('jobs', {}, { title: 'Zebron | Jobs' });
    expect(service.title()).toBe('Jobs');
    expect(service.organizationPage()).toBe(false);
    service.setTitle('RondConnect');
    expect(service.title()).toBe('RondConnect');
  });

  it('returns to Zebron after signing out on an organization page', () => {
    open('partner/org/:organizationId/dashboards', { organizationId: 'a' }, {});
    service.reset();
    expect(service.title()).toBe('Zebron');
  });
});
