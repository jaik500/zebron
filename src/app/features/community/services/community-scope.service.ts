import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';

import { communityGroupIdFromUrl, communityOrganizationIdFromUrl } from './community-scope.util';

export { communityGroupIdFromUrl, communityOrganizationIdFromUrl };

/**
 * Which Community the user is in.
 *
 * - Public Zebron Community: organizationId is null.
 * - Organization community (/partner/org/:organizationId/community/...):
 *   private to that organization's members.
 *
 * Every post query filters on organizationId and new posts are stamped
 * with it; Firestore rules enforce the same boundary.
 *
 * The scope is read from the URL being navigated to (during navigation)
 * or the current URL, so services pick it up even while a page is still
 * being created.
 */
@Injectable({ providedIn: 'root' })
export class CommunityScopeService {
  private readonly router = inject(Router);

  organizationId(): string | null {
    return communityOrganizationIdFromUrl(this.url());
  }

  /**
   * The joinable community being viewed (/community/communities/:id, network
   * plan 1d), inside the public Community; null elsewhere. Its feed shows
   * only its posts, and new posts there belong to it.
   */
  communityId(): string | null {
    return communityGroupIdFromUrl(this.url());
  }

  private url(): string {
    const navigation = this.router.getCurrentNavigation();
    return navigation?.finalUrl
      ? this.router.serializeUrl(navigation.finalUrl)
      : this.router.url;
  }

  isOrganizationCommunity(): boolean {
    return this.organizationId() !== null;
  }

  /** Base route of the current Community (for links). */
  homeRoute(): string[] {
    const organizationId = this.organizationId();
    return organizationId ? ['/partner/org', organizationId, 'community'] : ['/community'];
  }
}
