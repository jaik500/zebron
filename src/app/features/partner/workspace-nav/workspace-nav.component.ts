import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ApplicationRegistryService } from '../../../core/services/application-registry.service';
import { PartnerAccessService } from '../../../core/services/partner-access.service';
import { OrganizationContextStore } from '../../organizations/stores/organization-context.store';

interface WorkspaceLink {
  id: string;
  title: string;
  icon: string;
  route: string;
}

/**
 * The Workspace button on the left of a partner page's header: a menu with
 * the organization's dashboard, its applications and its administration pages.
 * It reads only what the page has already loaded. The applications and roles
 * are those of the dashboard cards (PartnerAdminComponent.dashboardCards);
 * keep the two in step. The route guards still decide who may open a page.
 */
@Component({
  selector: 'app-workspace-nav',
  imports: [MatIconModule, MatMenuModule, RouterLink, RouterLinkActive, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (organizationStore.selectedOrganizationId()) {
      <button
        type="button"
        [matMenuTriggerFor]="workspaceMenu"
        data-testid="workspace-nav"
        [attr.aria-label]="'Open the workspace menu' | t"
        class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-3 text-sm font-semibold text-white hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">workspaces</mat-icon>
        {{ 'Workspace' | t }}
        <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">expand_more</mat-icon>
      </button>

      <mat-menu #workspaceMenu="matMenu" xPosition="after">
        <a mat-menu-item [routerLink]="base() + '/dashboard'" routerLinkActive="!bg-teal-50" ariaCurrentWhenActive="page">
          <mat-icon aria-hidden="true">space_dashboard</mat-icon>
          <span>{{ 'Dashboard' | t }}</span>
        </a>
        @if (access.isStaffOrAbove()) {
          <a mat-menu-item [routerLink]="base() + '/work'" routerLinkActive="!bg-teal-50" ariaCurrentWhenActive="page">
            <mat-icon aria-hidden="true">task_alt</mat-icon>
            <span>{{ 'My work' | t }}</span>
          </a>
        }

        @if (applications().length) {
          <p class="border-t border-gray-100 px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-gray-500">{{ 'Applications' | t }}</p>
          @for (link of applications(); track link.id) {
            <a mat-menu-item [routerLink]="link.route" routerLinkActive="!bg-teal-50" ariaCurrentWhenActive="page">
              <mat-icon aria-hidden="true">{{ link.icon }}</mat-icon>
              <span>{{ link.title | t }}</span>
            </a>
          }
        }

        @if (access.seesAboutPage()) {
          <a mat-menu-item [routerLink]="base() + '/about'" routerLinkActive="!bg-teal-50" ariaCurrentWhenActive="page" class="!border-t !border-gray-100">
            <mat-icon aria-hidden="true">info</mat-icon>
            <span>{{ access.aboutPageName() | t }}</span>
          </a>
        }

        @if (administration().length) {
          <p class="border-t border-gray-100 px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-gray-500">{{ 'Administration' | t }}</p>
          @for (link of administration(); track link.id) {
            <a mat-menu-item [routerLink]="link.route" routerLinkActive="!bg-teal-50" ariaCurrentWhenActive="page">
              <mat-icon aria-hidden="true">{{ link.icon }}</mat-icon>
              <span>{{ link.title | t }}</span>
            </a>
          }
        }
      </mat-menu>
    }
  `,
})
export class WorkspaceNavComponent {
  protected readonly organizationStore = inject(OrganizationContextStore);
  protected readonly access = inject(PartnerAccessService);
  private readonly registry = inject(ApplicationRegistryService);

  protected readonly base = computed(() => `/partner/org/${this.organizationStore.selectedOrganizationId()}`);

  /** The dashboard's cards; none until the organization's setup is complete. */
  protected readonly applications = computed<WorkspaceLink[]>(() => {
    if (this.organizationStore.onboarding()?.status !== 'completed') return [];
    const all = this.registry.getEnabledApplications();
    const active = (id: string) => this.organizationStore.hasActiveApplication(id);
    return all
      .filter((app) => app.requiresOrganization && app.route.includes(':organizationId') && !app.parent && app.id !== 'mailbox')
      .filter((app) => {
        const capabilities = all.filter((other) => other.parent === app.id);
        return capabilities.length ? capabilities.some((other) => active(other.id)) : active(app.id);
      })
      .filter((app) => this.access.seesApplication(app.id, this.organizationStore.organizationApplications().find((item) => item.applicationId === app.id)?.access))
      .map((app) => ({
        id: app.id,
        title: app.name,
        icon: app.icon ?? 'apps',
        route: app.id === 'learning' ? this.learningRoute() : app.route.replace('/partner/org/:organizationId', this.base()),
      }));
  });

  protected readonly administration = computed<WorkspaceLink[]>(() => {
    const links: WorkspaceLink[] = [];
    if (this.access.canAccessAdministration()) {
      links.push({ id: 'administration', title: 'Organization Management', icon: 'admin_panel_settings', route: `${this.base()}/settings` });
    }
    if (this.access.isManagerOrAbove()) {
      links.push({ id: 'employees', title: 'Employees', icon: 'badge', route: `/companies/${this.organizationStore.selectedOrganizationId()}/employees` });
    }
    if (this.access.can('billing.manage')) {
      links.push({ id: 'contract', title: 'Contract & Billing', icon: 'handshake', route: `${this.base()}/contract` });
      links.push({ id: 'support', title: 'Support Tickets', icon: 'confirmation_number', route: `${this.base()}/support` });
    }
    if (this.access.isStaffOrAbove() && this.organizationStore.hasActiveApplication('mailbox')) {
      links.push({ id: 'mailbox', title: 'Mailbox', icon: 'mail', route: `${this.base()}/mailbox` });
    }
    return links;
  });

  /** Learning opens what the organization has: courses, tests, live sessions or groups. */
  private learningRoute(): string {
    const active = (id: string) => this.organizationStore.hasActiveApplication(id);
    const page = active('courses') ? 'courses' : active('test-center') ? 'learn/test-center' : active('virtual-classroom') ? 'live' : 'training-groups';
    return `${this.base()}/${page}`;
  }
}
