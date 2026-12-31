import { Injectable, computed, inject, signal, untracked } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, ResolveEnd, Router } from '@angular/router';

import { I18nService } from '../i18n/i18n.service';
import { isOrganizationPagePath, organizationHeaderTitle } from './organization-header-title';
import { PartnerOrganizationContextService } from './partner-organization-context.service';
 
/**
 * Default title shown by the global Zebron header.
 */
export const DEFAULT_PAGE_TITLE = 'Zebron';
 
@Injectable({
  providedIn: 'root',
})
export class PageTitleService {
 
  private readonly titleState = signal(DEFAULT_PAGE_TITLE);

  private readonly i18n = inject(I18nService);

  private readonly router = inject(Router);

  private readonly documentTitle = inject(Title);

  private readonly organizationContext = inject(PartnerOrganizationContextService);

  /**
   * Organization pages (/partner/org/:organizationId/...) show the
   * organization's name in the global header; the page itself names the app
   * or task. The name comes from the organization already loaded.
   */
  private readonly organizationHeaderId = signal<string | null>(null);

  /** What the organization page asked for with setTitle(), if anything. */
  private readonly organizationPageTitle = signal<string | null>(null);

  /** Whether the current page belongs to an organization. */
  readonly organizationPage = computed(() => this.organizationHeaderId() !== null);

  private readonly organizationHeaderName = computed(() => {
    const id = this.organizationHeaderId();
    if (!id) {
      return null;
    }
    const selected = this.organizationContext.organization();
    const organization =
      this.organizationContext.organizations().find((item) => item.id === id) ??
      (selected?.id === id ? selected : null);
    return organization?.name ?? null;
  });

  constructor() {
    /*
     * Every navigation starts from the destination route's title
     * (data.title, without the "Admin | " / "Zebron | " prefix), before
     * the new page is created. Pages that call setTitle() still override
     * it, and pages that don't no longer keep the previous page's title.
     */
    this.router.events.subscribe((event) => {
      if (event instanceof ResolveEnd) {
        this.applyRoute(event.state.root);
      }
    });
    // Opened directly on a page: the first navigation may have resolved
    // before this service existed, so read the current route once too
    // (header only: the page may already have set the tab title).
    this.applyRoute(this.router.routerState.snapshot.root, false);
  }

  /** Header and tab title from a route's data.title / data.header. */
  private applyRoute(root: ActivatedRouteSnapshot, setDocumentTitle = true): void {
    {
      const routeTitle = this.routeTitle(root);
      const header = this.routeData<string>(root, 'header');

      this.titleState.set(header ?? (routeTitle ? this.headerTitle(routeTitle) : DEFAULT_PAGE_TITLE));
      this.organizationHeaderId.set(
        this.isOrganizationPage(root) ? this.routeParam(root, 'organizationId') : null,
      );
      this.organizationPageTitle.set(null);

      if (routeTitle && setDocumentTitle) {
        this.documentTitle.setTitle(this.translateTitle(routeTitle));
      }
    }
  }

  /** Title from the deepest route that declares data.title. */
  private routeTitle(snapshot: ActivatedRouteSnapshot): string | null {
    let route: ActivatedRouteSnapshot | null = snapshot;
    let title: string | null = null;

    while (route) {
      const value = route.data?.['title'];
      if (typeof value === 'string' && value.trim()) {
        title = value.trim();
      }
      route = route.firstChild;
    }

    return title;
  }

  /** Deepest route value of data[key] (string values must be non-blank). */
  private routeData<T>(snapshot: ActivatedRouteSnapshot, key: string): T | null {
    let route: ActivatedRouteSnapshot | null = snapshot;
    let value: T | null = null;

    while (route) {
      const candidate = route.data?.[key];
      if (candidate !== undefined && candidate !== null && candidate !== '') {
        value = candidate as T;
      }
      route = route.firstChild;
    }

    return value;
  }

  private isOrganizationPage(snapshot: ActivatedRouteSnapshot): boolean {
    let route: ActivatedRouteSnapshot | null = snapshot;

    while (route) {
      if (isOrganizationPagePath(route.routeConfig?.path)) {
        return true;
      }
      route = route.firstChild;
    }

    return false;
  }

  private routeParam(snapshot: ActivatedRouteSnapshot, name: string): string | null {
    let route: ActivatedRouteSnapshot | null = snapshot;
    let value: string | null = null;

    while (route) {
      value = route.paramMap.get(name) ?? value;
      route = route.firstChild;
    }

    return value;
  }

  /** "Admin | Test Center Topics" -> "Test Center Topics". */
  /**
   * Titles are set in English ("Partner | Training Groups"). A title with a
   * French entry of its own uses it; otherwise each part is translated.
   */
  private translateTitle(title: string): string {
    const whole = this.i18n.t(title);
    if (whole !== title || !title.includes(' | ')) return whole;
    return title.split(' | ').map((part) => this.i18n.t(part)).join(' | ');
  }

  private headerTitle(routeTitle: string): string {
    return routeTitle.replace(/^(admin|zebron)\s*\|\s*/i, '').trim() || DEFAULT_PAGE_TITLE;
  }

  /**
   * Read-only page title for consumers such as the global header,
   * in the selected language (titles are set in English).
   */
  readonly title = computed(() =>
    this.organizationPage()
      ? organizationHeaderTitle(
          this.organizationHeaderName(),
          this.organizationPageTitle(),
          this.i18n.t('Partner Portal'),
        )
      : this.translateTitle(this.titleState()),
  );
 
  /**
   * Set the title displayed in the global header.
   * A blank title falls back to the default. On organization pages the
   * header keeps the organization's name: a title is shown there only when
   * it starts with that name (organization-header-title.ts).
   */
  setTitle(title: string): void {
    // Pages call this from effects: don't make them depend on the route.
    if (untracked(this.organizationPage)) {
      this.organizationPageTitle.set(title);
      return;
    }
    this.titleState.set(title.trim() || DEFAULT_PAGE_TITLE);
  }

  /**
   * Set only the browser tab title (for example an article's title),
   * leaving the global header on the app's name.
   */
  setDocumentTitle(title: string): void {
    if (title.trim()) {
      this.documentTitle.setTitle(`${title.trim()} | Zebron`);
    }
  }
 
  /**
   * Reset the global header title to the default.
   */
  reset(): void {
    this.organizationHeaderId.set(null);
    this.organizationPageTitle.set(null);
    this.titleState.set(DEFAULT_PAGE_TITLE);
  }
}
 