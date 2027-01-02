import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { RouterLink, ActivatedRoute, Router } from '@angular/router';
import { FormsModule, NgForm } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { httpsCallable } from 'firebase/functions';

import {
  OrganizationMembership,
  OrganizationMembershipRole,
} from '../../../../core/models/organization-membership.model';
import { OrganizationMembershipService } from '../../../../core/services/organization-membership.service';
import { OrganizationContextStore } from '../../../organizations/stores/organization-context.store';
import { PartnerAccessService } from '../../../../core/services/partner-access.service';
import { AuthService } from '../../../../core/services/auth.service';
import { PageTitleService } from '../../../../core/services/page-title.service';
import { firebaseFunctions } from '../../../../core/services/firebase-config';

import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { SentInvitationsComponent } from '../../invitations/sent-invitations.component';
import { inviteEmailErrors } from '../../invitations/invite-email-errors';
import { ApplicationAccessComponent } from '../../application-access/application-access.component';
import { DemoSpaceComponent } from '../../demo/demo-space.component';
import { isDemoOrganization } from '../../../../core/demo/demo-space';
import { WorkspaceNavComponent } from '../../workspace-nav/workspace-nav.component';
import { AnnouncementManagerComponent } from '../../announcements/announcement-manager.component';
import { OrganizationAuditLogComponent } from '../../audit/organization-audit-log.component';
import { OrganizationDataExportComponent } from '../../data-export/organization-data-export.component';
import { DATA_APPLICATION_IDS } from '../../data-export/organization-data-texts';
import {
  OrganizationMailboxService,
  organizationMailboxAddress,
} from '../../mailbox/organization-mailbox.service';
interface CreateOrganizationInvitationRequest {
  organizationId: string;
  email: string;
  role: Exclude<OrganizationMembershipRole, 'org_owner'>;
  canUseTill?: boolean;
}

interface CreateOrganizationInvitationResponse {
  success: boolean;
  invitationId: string;
  organizationId: string;
  email: string;
  role: Exclude<OrganizationMembershipRole, 'org_owner'>;
  status: 'pending';
  expiresAt: string;
  createdByUserId: string;
}

interface MemberDirectoryEntry {
  userId: string;
  displayName: string | null;
  email: string | null;
}

type MemberStatusFilter = 'all' | 'active' | 'inactive';
type MemberSummaryFilter = 'all' | 'active' | 'administrators' | 'managers' | 'staff';

interface RoleGroup {
  role: OrganizationMembershipRole;
  title: string;
  description: string;
  icon: string;
}

import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { invitationAcceptUrl, whatsappShareUrl } from '../../../../shared/whatsapp/whatsapp-share';
import { GroupFilter, TrainingGroupService } from '../../../training-groups/training-group.service';
import { ACCENT_PRESETS, BACKGROUND_PRESETS, DEFAULT_ACCENT, DEFAULT_BACKGROUND, LOGO_TYPES, OrganizationBrandingService, accentPreset, accentStyle, backgroundPreset, pageBackground } from '../../branding/organization-branding';
import { HomeDesignDrawingComponent } from '../../branding/home-design-drawing.component';
import { DEFAULT_HOME_DESIGN, HOME_DESIGNS, HomeDesignKey, homeDesign } from '../../branding/home-designs';

/** One thing the page search can find. */
interface PageSearchTarget {
  /** Element id to scroll to. */
  scroll?: string;
  /** Section to open first. */
  expand?: 'appearance' | 'announcements' | 'access' | 'application-access' | 'members' | 'audit' | 'data' | 'demo';
  /** Open the invitation form. */
  invite?: boolean;
  /** Fill the staff filter, or the regular members filter. */
  member?: string;
  regularMember?: string;
  /** Another page. */
  route?: unknown[];
}

interface PageSearchItem {
  key: string;
  title: string;
  subtitle: string;
  icon: string;
  keywords: string;
  target: PageSearchTarget;
  /** Fixed labels are translated; names and emails are not. */
  translate: boolean;
}

@Component({
  selector: 'app-organization-management',
  standalone: true,
  imports: [
    TranslatePipe,RouterLink, FormsModule, MatButtonModule, MatCheckboxModule, MatIconModule, MatFormFieldModule, MatInputModule, MatSelectModule, AnnouncementManagerComponent, OrganizationAuditLogComponent, OrganizationDataExportComponent, SentInvitationsComponent, WorkspaceNavComponent, ApplicationAccessComponent, DemoSpaceComponent, HomeDesignDrawingComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="min-h-screen bg-gray-50 pt-16" [style]="accentStyle()">
      <header class="border-b border-white/10 bg-gradient-to-r from-[color:var(--zb-accent,#007979)] via-[color:var(--zb-accent-dark,#00706f)] to-[color:var(--zb-accent-end,#2a835f)]">
        <div class="mx-auto max-w-7xl px-4 py-1 sm:px-6 lg:px-8">
          <div class="flex flex-wrap items-center gap-x-3 gap-y-2 py-1">
            <app-workspace-nav />

            <!-- Page description: no room for it on phones -->
            <p class="min-w-0 flex-1 text-sm text-white/80 max-sm:hidden">
              {{ 'Manage organization setup, configuration, staff, and access.' | t }}
            </p>

            <!-- Phones: the search icon (top right) shows or hides the search bar. -->
            <button
              type="button"
              class="ml-auto inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white hover:bg-white/10 sm:hidden"
              [attr.aria-expanded]="mobileSearchOpen()"
              aria-controls="organization-page-search"
              [attr.aria-label]="(mobileSearchOpen() ? 'Close search' : 'Search this page') | t"
              [title]="(mobileSearchOpen() ? 'Close search' : 'Search this page') | t"
              (click)="toggleMobileSearch()"
            >
              <mat-icon aria-hidden="true">{{ mobileSearchOpen() ? 'close' : 'search' }}</mat-icon>
            </button>

            <!-- Search this page (what this person's role can see). Phones: only when opened. -->
            <div
              id="organization-page-search"
              role="search"
              [class]="mobileSearchOpen() ? 'relative w-full sm:w-80 sm:shrink-0' : 'relative w-full sm:w-80 sm:shrink-0 max-sm:hidden'"
            >
              <mat-icon class="pointer-events-none absolute left-3 top-1/2 !h-5 !w-5 -translate-y-1/2 !text-[20px] text-white/70" aria-hidden="true">search</mat-icon>
              <input
                #pageSearchInput
                type="search"
                autocomplete="off"
                class="h-10 w-full rounded-lg border border-white/30 bg-white/10 pl-10 pr-3 text-sm text-white placeholder:text-white/60 focus:border-white focus:bg-white/15 focus:outline-none"
                [placeholder]="'Search this page' | t"
                [attr.aria-label]="'Search this page' | t"
                aria-controls="organization-page-search-results"
                [value]="pageSearch()"
                (input)="pageSearch.set($any($event.target).value)"
                (keydown.escape)="closePageSearch()"
                (keydown.enter)="pageSearchResults()[0] && openSearchResult(pageSearchResults()[0])"
              />
              @if (pageSearch().trim()) {
                <div id="organization-page-search-results" class="absolute left-0 right-0 top-full z-30 mt-1 max-h-[60vh] overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 text-left shadow-lg">
                  @for (result of pageSearchResults(); track result.key) {
                    <button type="button" class="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-gray-50 focus:bg-gray-50 focus:outline-none" (click)="openSearchResult(result)">
                      <mat-icon class="!h-5 !w-5 shrink-0 !text-[20px] text-[color:var(--zb-accent,#007979)]" aria-hidden="true">{{ result.icon }}</mat-icon>
                      <span class="min-w-0 flex-1">
                        <span class="block truncate text-sm font-semibold text-gray-900">{{ result.translate ? (result.title | t) : result.title }}</span>
                        <span class="block truncate text-xs text-gray-500">{{ result.translate ? (result.subtitle | t) : result.subtitle }}</span>
                      </span>
                    </button>
                  } @empty {
                    <p class="px-3 py-3 text-sm text-gray-500">{{ 'Nothing on this page matches.' | t }}</p>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      </header>

      <div class="mx-auto max-w-7xl px-4 py-2 sm:px-6 lg:px-8">
        @if (
          organizationStore.contextLoading() ||
          organizationStore.onboardingLoading() ||
          organizationStore.settingsLoading()
        ) {
          <section
            class="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-600 shadow-sm"
          >
            {{ 'Loading organization management details…' | t }}
          </section>
        } @else if (organizationStore.contextError()) {
          <section class="rounded-xl border border-red-200 bg-white p-6 shadow-sm">
            <h2 class="font-semibold text-red-800">{{ 'Unable to load organization' | t }}</h2>

            <p class="mt-2 text-sm text-red-700">
              {{ organizationStore.contextError() | t }}
            </p>
          </section>
        } @else {
          <section class="mb-6">
            <h2 class=" text-2xl font-bold text-gray-900">
              {{ organizationStore.selectedOrganization()?.name ?? ('Organization' | t) }}
            </h2>

            <p class=" text-sm text-gray-500">
              @if (canManageOrganization()) {
                {{ 'Review onboarding, configuration, and organization membership.' | t }}
              } @else {
                {{ 'Manage staff, access, and organization members.' | t }}
              }
            </p>
          </section>

          <!-- CONTRACT & BILLING and MAILBOX: side by side on larger screens -->
          <div class="mb-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          @if (canManageBilling()) {
            <a
              [routerLink]="['/partner/org', organizationStore.selectedOrganizationId(), 'contract']"
              class="flex h-full items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white px-5 py-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[color:var(--zb-accent,#007979)]/40 hover:shadow-md sm:px-6"
            >
              <span class="flex min-w-0 items-center gap-3">
                <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-700">
                  <mat-icon>handshake</mat-icon>
                </span>
                <span class="min-w-0">
                  <span class="block text-xs font-semibold uppercase tracking-wider text-[color:var(--zb-accent,#007979)]">{{ 'Zebron partnership' | t }}</span>
                  <span class="mt-1 block text-lg font-bold text-gray-900">{{ 'Contract & Billing' | t }}</span>
                  <span class="mt-1 block text-sm text-gray-600">{{ 'Your agreement, applications, billing contact and requests to Zebron.' | t }}</span>
                </span>
              </span>
              <mat-icon class="shrink-0 text-[color:var(--zb-accent,#007979)]">arrow_forward</mat-icon>
            </a>
          }

          <!-- SUPPORT TICKETS: managers and above -->
          @if (canManageBilling()) {
            <a
              [routerLink]="['/partner/org', organizationStore.selectedOrganizationId(), 'support']"
              class="flex h-full items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white px-5 py-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[color:var(--zb-accent,#007979)]/40 hover:shadow-md sm:px-6"
            >
              <span class="flex min-w-0 items-center gap-3">
                <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
                  <mat-icon>confirmation_number</mat-icon>
                </span>
                <span class="min-w-0">
                  <span class="block text-xs font-semibold uppercase tracking-wider text-[color:var(--zb-accent,#007979)]">{{ 'Zebron support' | t }}</span>
                  <span class="mt-1 block text-lg font-bold text-gray-900">{{ 'Support Tickets' | t }}</span>
                  <span class="mt-1 block text-sm text-gray-600">{{ 'Report issues, request services and track their status.' | t }}</span>
                </span>
              </span>
              <mat-icon class="shrink-0 text-[color:var(--zb-accent,#007979)]">arrow_forward</mat-icon>
            </a>
          }

          <!-- MAILBOX: managers and above -->
          @if (canUseMailbox()) {
            <a
              [routerLink]="['/partner/org', organizationStore.selectedOrganizationId(), 'mailbox']"
              class="flex h-full items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white px-5 py-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[color:var(--zb-accent,#007979)]/40 hover:shadow-md sm:px-6"
            >
              <span class="flex min-w-0 items-center gap-3">
                <span class="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                  <mat-icon>mail</mat-icon>
                  @if (mailboxUnread() > 0) {
                    <span class="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-[color:var(--zb-accent,#007979)] px-1.5 text-center text-[11px] font-bold leading-5 text-white">
                      {{ mailboxUnread() > 99 ? '99+' : mailboxUnread() }}
                    </span>
                  }
                </span>
                <span class="min-w-0">
                  <span class="block text-xs font-semibold uppercase tracking-wider text-[color:var(--zb-accent,#007979)]">{{ 'Communication' | t }}</span>
                  <span class="mt-1 block text-lg font-bold text-gray-900">{{ 'Mailbox' | t }}</span>
                  <span class="mt-1 block break-all text-sm text-gray-600">
                    {{ mailboxAddress() ? ('Send and receive email at {0}.' | t: [mailboxAddress()]) : ('Send and receive email.' | t) }}
                  </span>
                </span>
              </span>
              <mat-icon class="shrink-0 text-[color:var(--zb-accent,#007979)]">arrow_forward</mat-icon>
            </a>
          }

          </div>

          <!-- APPEARANCE: the dashboard accent color (owners and administrators) -->
          @if (canManageOrganization()) {
            <section id="organization-appearance" class="mb-8 scroll-mt-24 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <!-- Header: shows or hides the color picker (hidden by default; opened by ?section=appearance) -->
              <button
                type="button"
                class="flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition hover:bg-gray-50 sm:px-6"
                [attr.aria-expanded]="appearanceExpanded()"
                aria-controls="organization-appearance-panel"
                (click)="appearanceExpanded.set(!appearanceExpanded())"
              >
                <span class="flex min-w-0 items-center gap-3">
                  <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-white" [style.background]="accentPreset(savedAccent()).base" aria-hidden="true">
                    <mat-icon>palette</mat-icon>
                  </span>
                  <span class="min-w-0">
                    <span class="block text-lg font-bold text-gray-900">{{ 'Appearance' | t }}</span>
                    <span class="mt-0.5 block text-sm text-gray-500">
                      {{ 'Color: {0}' | t: [(accentPreset(savedAccent()).label | t)] }} ·
                      {{ 'Background: {0}' | t: [(backgroundPreset(savedBackground()).label | t)] }} ·
                      {{ 'Home page: {0}' | t: [(homeDesign(savedHomeDesign()).label | t)] }} ·
                      {{ (branding.logoUrl() ? 'Logo uploaded' : 'No logo') | t }}
                    </span>
                  </span>
                </span>
                <span class="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[color:var(--zb-accent,#007979)]">
                  <span class="max-sm:sr-only">{{ (appearanceExpanded() ? 'Hide' : 'Show') | t }}</span>
                  <mat-icon aria-hidden="true">{{ appearanceExpanded() ? 'expand_less' : 'expand_more' }}</mat-icon>
                </span>
              </button>

              @if (appearanceExpanded()) {
              <div id="organization-appearance-panel" class="border-t border-gray-200 px-5 pb-5 pt-4 sm:px-6">
              <!-- Logo -->
              <div class="mb-5 flex flex-wrap items-center gap-4 border-b border-gray-100 pb-5">
                <span class="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                  @if (branding.logoUrl(); as logo) {
                    <img [src]="logo" [alt]="'Organization logo' | t" class="h-full w-full object-contain p-1" />
                  } @else {
                    <mat-icon class="text-gray-400" aria-hidden="true">business</mat-icon>
                  }
                </span>
                <!-- Title and file hints: hidden on phones (the picture and buttons are enough there) -->
                <div class="min-w-0 flex-1 max-md:hidden">
                  <p class="font-semibold text-gray-900">{{ 'Logo' | t }}</p>
                  <p class="text-sm text-gray-500">{{ 'PNG, JPEG or WebP, up to 5 MB. A square image works best; it is resized to 256 pixels.' | t }}</p>
                </div>
                <div class="flex flex-wrap gap-2">
                  <label
                    class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 px-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                    [class.pointer-events-none]="logoBusy()"
                    [class.opacity-60]="logoBusy()"
                  >
                    <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">upload</mat-icon>
                    {{ (logoBusy() ? 'Uploading...' : branding.logoUrl() ? 'Replace logo' : 'Upload logo') | t }}
                    <input type="file" class="sr-only" [accept]="logoTypes" [disabled]="logoBusy()" (change)="onLogoPicked($event)" />
                  </label>
                  @if (branding.logoUrl()) {
                    <button
                      type="button"
                      (click)="removeLogo()"
                      [disabled]="logoBusy()"
                      class="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
                    >
                      <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">delete</mat-icon>
                      {{ 'Remove' | t }}
                    </button>
                  }
                </div>
                @if (logoMessage(); as message) {
                  <p class="w-full text-sm" [class]="message.error ? 'text-rose-700' : 'text-emerald-700'" role="status">{{ message.text | t }}</p>
                }
              </div>

              <div class="flex flex-wrap items-center justify-between gap-3">
                <p class="text-sm text-gray-500">{{ 'Choose the color and page background members see on every page of your organization.' | t }}</p>
                <button
                  mat-flat-button
                  type="button"
                  class="!bg-[color:var(--zb-accent,#007979)] !text-white"
                  [disabled]="(accent() === savedAccent() && background() === savedBackground() && design() === savedHomeDesign()) || savingAccent()"
                  (click)="saveAccent()"
                >
                  {{ savingAccent() ? ('Saving...' | t) : ('Save' | t) }}
                </button>
              </div>

              <div role="radiogroup" [attr.aria-label]="'Accent color' | t" class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                @for (preset of accentPresets; track preset.key) {
                  <button
                    type="button"
                    role="radio"
                    [attr.aria-checked]="accent() === preset.key"
                    (click)="accent.set(preset.key)"
                    class="flex items-center gap-2 rounded-xl border p-2.5 text-left text-sm transition"
                    [class]="accent() === preset.key ? 'border-gray-900 ring-2 ring-gray-900/20' : 'border-gray-200 hover:border-gray-400'"
                  >
                    <span
                      class="h-8 w-8 shrink-0 rounded-lg"
                      [style.background]="'linear-gradient(135deg, ' + preset.base + ', ' + preset.end + ')'"
                      aria-hidden="true"
                    ></span>
                    <span class="min-w-0 flex-1 truncate font-medium text-gray-800">{{ preset.label | t }}</span>
                    @if (accent() === preset.key) {
                      <mat-icon class="!h-5 !w-5 !text-[20px] text-gray-900" aria-hidden="true">check_circle</mat-icon>
                    }
                  </button>
                }
              </div>

              <!-- Page background -->
              <p class="mt-5 text-sm font-semibold text-gray-900">{{ 'Page background' | t }}</p>
              <div role="radiogroup" [attr.aria-label]="'Page background' | t" class="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                @for (preset of backgroundPresets; track preset.key) {
                  <button
                    type="button"
                    role="radio"
                    [attr.aria-checked]="background() === preset.key"
                    (click)="background.set(preset.key)"
                    class="flex items-center gap-2 rounded-xl border p-2.5 text-left text-sm transition"
                    [class]="background() === preset.key ? 'border-gray-900 ring-2 ring-gray-900/20' : 'border-gray-200 hover:border-gray-400'"
                  >
                    <span class="h-8 w-8 shrink-0 rounded-lg border border-gray-300" [style.background]="backgroundColor(preset.key)" aria-hidden="true"></span>
                    <span class="min-w-0 flex-1 truncate font-medium text-gray-800">{{ preset.label | t }}</span>
                    @if (background() === preset.key) {
                      <mat-icon class="!h-5 !w-5 !text-[20px] text-gray-900" aria-hidden="true">check_circle</mat-icon>
                    }
                  </button>
                }
              </div>
              <p class="mt-2 text-xs text-gray-500">{{ 'Only light shades are offered, so titles and text on the page stay readable.' | t }}</p>

              <!-- Preview: the dashboard header band and a card -->
              <div class="mt-4 overflow-hidden rounded-xl border border-gray-200" aria-hidden="true">
                <div class="flex items-center gap-2 px-4 py-3 text-sm font-semibold text-white" [style.background]="'linear-gradient(to right, ' + accentPreview().base + ', ' + accentPreview().dark + ', ' + accentPreview().end + ')'">
                  @if (branding.logoUrl(); as logo) {
                    <img [src]="logo" alt="" class="h-7 w-7 rounded-md bg-white object-contain p-0.5" />
                  }
                  {{ organizationStore.selectedOrganization()?.name ?? ('Your organization' | t) }}
                </div>
                <div class="p-3" [style.background]="backgroundColor(background())">
                <div class="flex items-center gap-3 rounded-lg bg-white p-3 shadow-sm">
                  <span class="flex h-10 w-10 items-center justify-center rounded-xl text-white" [style.background]="accentPreview().base">
                    <mat-icon>school</mat-icon>
                  </span>
                  <span class="text-sm font-semibold" [style.color]="accentPreview().base">{{ 'Learning' | t }}</span>
                </div>
                </div>
              </div>

              <!-- Home page design: the same information and buttons in each, arranged differently -->
              <div class="mt-5 border-t border-gray-100 pt-5">
                <p class="text-sm font-semibold text-gray-900">{{ 'Home page design' | t }}</p>
                <p class="mt-1 text-sm text-gray-500">{{ 'How your organization\\u0027s home page is arranged, for everyone. Every design shows the same information and buttons.' | t }}</p>
                <div role="radiogroup" [attr.aria-label]="'Home page design' | t" class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  @for (option of homeDesigns; track option.key) {
                    <button
                      type="button"
                      role="radio"
                      [attr.aria-checked]="design() === option.key"
                      [attr.data-testid]="'home-design-' + option.key"
                      (click)="design.set(option.key)"
                      class="flex flex-col items-stretch rounded-xl border p-2.5 text-left text-sm transition"
                      [class]="design() === option.key ? 'border-gray-900 ring-2 ring-gray-900/20' : 'border-gray-200 hover:border-gray-400'"
                    >
                      <app-home-design-drawing [design]="option.key" />
                      <span class="mt-2 flex items-center gap-1">
                        <span class="min-w-0 flex-1 font-medium text-gray-800">{{ option.label | t }}</span>
                        @if (design() === option.key) {
                          <mat-icon class="!h-5 !w-5 shrink-0 !text-[20px] text-gray-900" aria-hidden="true">check_circle</mat-icon>
                        }
                      </span>
                      <span class="mt-0.5 block text-xs leading-5 text-gray-500">{{ option.description | t }}</span>
                    </button>
                  }
                </div>
                <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <a
                    mat-stroked-button
                    [routerLink]="['/partner/org', organizationStore.selectedOrganizationId(), 'dashboard']"
                    [queryParams]="{ design: design() }"
                    data-testid="home-design-open-preview"
                  >
                    <mat-icon aria-hidden="true">visibility</mat-icon>
                    {{ 'Preview' | t }}
                  </a>
                  <p class="min-w-0 flex-1 basis-60 text-sm text-gray-500">{{ 'The preview is for you only. Press Save at the top of this card to show the design to everyone.' | t }}</p>
                </div>
              </div>

              @if (accentMessage(); as message) {
                <p class="mt-3 text-sm" [class]="message.error ? 'text-rose-700' : 'text-emerald-700'" role="status">{{ message.text | t }}</p>
              } @else {
                <p class="mt-3 text-xs text-gray-500">{{ 'Every color keeps text readable.' | t }}</p>
              }
              </div>
              }
            </section>
          }

          <!-- APPLICATION SETTINGS: the same pages as the gears on the dashboard cards -->
          @if (applicationSettings().length) {
            <section id="organization-application-settings" class="mb-8 scroll-mt-24" aria-labelledby="application-settings-title">
              <h3 id="application-settings-title" class="text-lg font-bold text-gray-900">{{ 'Application settings' | t }}</h3>
              <p class="mt-1 text-sm text-gray-500">{{ 'Manage each application your organization uses. These are the same pages as the gear on each dashboard card.' | t }}</p>

              <div class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                @for (item of applicationSettings(); track item.id) {
                  <a
                    [routerLink]="item.route"
                    class="flex h-full items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[color:var(--zb-accent,#007979)]/40 hover:shadow-md"
                  >
                    <span class="flex min-w-0 items-center gap-3">
                      <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[color:var(--zb-accent,#007979)]">
                        <mat-icon aria-hidden="true">{{ item.icon }}</mat-icon>
                      </span>
                      <span class="min-w-0">
                        <span class="block font-semibold text-gray-900">{{ item.title | t }}</span>
                        <span class="mt-0.5 block text-sm text-gray-600">{{ item.description | t }}</span>
                      </span>
                    </span>
                    <mat-icon class="shrink-0 text-[color:var(--zb-accent,#007979)]" aria-hidden="true">settings</mat-icon>
                  </a>
                }
              </div>
            </section>
          }

          <!-- DASHBOARD BANNERS: managers and above -->
          @if (canManageAnnouncements()) {
            <section id="organization-banners" class="mb-8 scroll-mt-24 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <button
                type="button"
                class="flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition hover:bg-gray-50 sm:px-6"
                [attr.aria-expanded]="announcementsExpanded()"
                aria-controls="organization-announcements-panel"
                (click)="announcementsExpanded.set(!announcementsExpanded())"
              >
                <span class="flex min-w-0 items-center gap-3">
                  <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                    <mat-icon>campaign</mat-icon>
                  </span>
                  <span class="min-w-0">
                    <span class="block text-xs font-semibold uppercase tracking-wider text-[color:var(--zb-accent,#007979)]">{{ 'Communication' | t }}</span>
                    <span class="mt-1 block text-lg font-bold text-gray-900">{{ 'Dashboard Banners' | t }}</span>
                    <span class="mt-1 block text-sm text-gray-600">{{ 'Announce events, new cohorts, graduations and student shout-outs.' | t }}</span>
                  </span>
                </span>
                <span class="flex shrink-0 items-center gap-2 text-sm font-semibold text-[color:var(--zb-accent,#007979)]">
                  <span class="hidden sm:inline">{{ announcementsExpanded() ? ('Collapse' | t) : ('Expand' | t) }}</span>
                  <mat-icon>{{ announcementsExpanded() ? 'expand_less' : 'expand_more' }}</mat-icon>
                </span>
              </button>

              @if (announcementsExpanded() && organizationStore.selectedOrganizationId(); as organizationId) {
                <app-announcement-manager id="organization-announcements-panel" [organizationId]="organizationId"></app-announcement-manager>
              }
            </section>
          }

          <!-- ACCESS CONTROL: collapsed by default -->
          <section id="organization-access-control" class="scroll-mt-24 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <button
              type="button"
              class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-gray-50 sm:px-5"
              [attr.aria-expanded]="accessControlExpanded()"
              aria-controls="organization-access-control-panel"
              (click)="toggleAccessControl()"
            >
              <span class="flex min-w-0 items-center gap-3">
                <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[color:var(--zb-accent,#007979)]">
                  <mat-icon>admin_panel_settings</mat-icon>
                </span>
                <span class="min-w-0">
                  <span class="block text-base font-bold text-gray-900">{{ 'Staff & Access Management' | t }}</span>
                  <span class="block text-sm text-gray-600">{{ 'Manage roles, invitations, and organization access.' | t }}</span>
                </span>
              </span>
              <span class="flex shrink-0 items-center gap-2 text-sm font-semibold text-[color:var(--zb-accent,#007979)]">
                <span class="hidden sm:inline">{{ accessControlExpanded() ? ('Collapse' | t) : ('Expand' | t) }}</span>
                <mat-icon>{{ accessControlExpanded() ? 'expand_less' : 'expand_more' }}</mat-icon>
              </span>
            </button>

            @if (accessControlExpanded()) {
              <div id="organization-access-control-panel" class="border-t border-gray-100 px-4 py-3 sm:px-5">
              @if (memberError()) {
                <div class="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-red-200 bg-red-50 p-3" role="alert">
                  <mat-icon class="shrink-0 text-red-700">error_outline</mat-icon>
                  <div class="min-w-0 flex-1 basis-48">
                    <h3 class="text-sm font-semibold text-red-900">{{ 'Unable to load organization members' | t }}</h3>
                    <p class="break-words text-sm text-red-800">{{ memberError() | t }}</p>
                  </div>
                  <button mat-stroked-button type="button" (click)="loadMembers()">
                    <mat-icon>refresh</mat-icon>
                    {{ 'Try again' | t }}
                  </button>
                </div>
              }

              <!-- INVITATIONS: the button, the form and the list in one block -->
              @if (canManageMembers() && organizationStore.selectedOrganizationId(); as invitationsOrganizationId) {
                <app-sent-invitations class="mb-3 block border-b border-gray-200 pb-3" [organizationId]="invitationsOrganizationId" [organizationName]="organizationStore.selectedOrganization()?.name ?? ''" [version]="invitationsVersion()">
                  @if (!inviteFormVisible()) {
                    <button #inviteButton inviteAction mat-flat-button class="w-full sm:w-auto !bg-[color:var(--zb-accent,#007979)] !text-white" type="button" (click)="toggleInviteForm()">
                      <mat-icon>person_add</mat-icon>
                      {{ 'Invite member' | t }}
                    </button>
                  }

                  @if (inviteFormVisible()) {
                    <form #inviteForm="ngForm" inviteForm class="mb-2 block rounded-lg border border-gray-200 bg-gray-50 p-3" aria-labelledby="invite-form-title" (ngSubmit)="sendInvitation(inviteForm)">
                      <h4 id="invite-form-title" class="text-sm font-semibold text-gray-900">{{ 'Invite a team member' | t }}</h4>

                      <div class="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem] lg:grid-cols-[minmax(0,1fr)_14rem_auto]">
                        <mat-form-field appearance="outline" class="zb-field zb-field--flush zb-field--dense" subscriptSizing="dynamic">
                          <mat-label>{{ 'Email address' | t }}</mat-label>
                          <input matInput
                            #inviteEmailInput
                            id="inviteEmail"
                            name="inviteEmail"
                            type="email"
                            required
                            email
                            autocomplete="email"
                            [errorStateMatcher]="inviteEmailErrors"
                            [(ngModel)]="inviteEmail"
                            [placeholder]="'colleague@example.com' | t"
                          />
                        </mat-form-field>

                        <mat-form-field appearance="outline" class="zb-field zb-field--flush zb-field--dense" subscriptSizing="dynamic">
                          <mat-label>{{ 'Organization role' | t }}</mat-label>
                          <mat-select id="inviteRole" name="inviteRole" required [(ngModel)]="inviteRole">
                            @for (role of assignableRoles(); track role) {
                              <mat-option [value]="role">{{ roleLabel(role) | t }}</mat-option>
                            }
                          </mat-select>
                        </mat-form-field>

                        <div class="flex items-center gap-2 sm:col-span-2 lg:col-span-1">
                          <button mat-flat-button type="submit" [disabled]="sendingInvitation()" class="!h-11 flex-1 whitespace-nowrap !bg-[color:var(--zb-accent,#007979)] !text-white sm:flex-none">
                            <mat-icon class="!hidden sm:!inline-block">{{ sendingInvitation() ? 'hourglass_top' : 'send' }}</mat-icon>
                            {{ sendingInvitation() ? ('Sending invitation…' | t) : ('Send invitation' | t) }}
                          </button>
                          <button mat-button type="button" class="!h-11" [disabled]="sendingInvitation()" (click)="toggleInviteForm()">{{ 'Close' | t }}</button>
                        </div>
                      </div>

                      @if (posActive() && inviteRole === 'org_staff') {
                        <mat-checkbox class="mt-2" name="inviteCanUseTill" [(ngModel)]="inviteCanUseTill">{{ 'Can use the till' | t }}</mat-checkbox>
                        <p class="text-sm text-gray-600">{{ 'For cashiers. Other staff do not see Zebron POS.' | t }}</p>
                      }

                      @if (invitationError()) {
                        <p class="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{{ invitationError() | t }}</p>
                      }

                      @if (invitationSuccess()) {
                        <div class="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
                          <span class="min-w-0 break-words">{{ invitationSuccess() }}</span>
                          @if (lastInvitationWhatsApp(); as link) {
                            <a mat-stroked-button [href]="link" target="_blank" rel="noopener" class="!h-auto !min-h-10 !border-[#25D366] !bg-white !py-1.5 !text-[#128C7E]">
                              <mat-icon>chat</mat-icon>{{ 'Share invite on WhatsApp' | t }}
                            </a>
                          }
                        </div>
                      }
                    </form>
                  }
                </app-sent-invitations>
              }

              <!-- MEMBERS: counts that filter, search, then the people by role -->
              <div class="flex flex-wrap gap-2" role="group" [attr.aria-label]="'Membership summary filters' | t">
                @for (item of summaryItems(); track item.id) {
                  <button
                    type="button"
                    class="inline-flex min-h-10 items-center gap-2 rounded-full border px-3 text-sm transition hover:border-[color:var(--zb-accent,#007979)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--zb-accent,#007979)]"
                    [class]="summaryFilter() === item.id ? 'border-[color:var(--zb-accent,#007979)] bg-teal-50 font-semibold text-gray-900' : 'border-gray-200 bg-white text-gray-700'"
                    [attr.aria-pressed]="summaryFilter() === item.id"
                    (click)="selectSummaryFilter(item.id)"
                  >
                    {{ item.label | t }}
                    <span class="font-bold text-gray-900">{{ item.count }}</span>
                  </button>
                }
              </div>

              <div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-3">
                <div class="w-full sm:w-72">
                  <mat-form-field appearance="outline" class="zb-field zb-search" subscriptSizing="dynamic">
                    <mat-label>{{ 'Search memberships' | t }}</mat-label>
                    <mat-icon matPrefix aria-hidden="true">search</mat-icon>
                    <input matInput
                      id="memberSearch"
                      type="search"
                      [value]="memberSearch()"
                      (input)="setMemberSearch($any($event.target).value)"
                      [placeholder]="'Search by name, email or role' | t"
                    />
                  </mat-form-field>
                </div>

                <div class="w-full sm:w-60">
                  <mat-form-field appearance="outline" class="zb-field zb-field--flush zb-field--dense" subscriptSizing="dynamic">
                    <mat-label>{{ 'Membership status' | t }}</mat-label>
                    <mat-select id="memberStatus" [value]="statusFilter()" (selectionChange)="setStatusFilter($event.value)">
                      <mat-option value="all">{{ 'All memberships' | t }}</mat-option>
                      <mat-option value="active">{{ 'Active only' | t }}</mat-option>
                      <mat-option value="inactive">{{ 'Inactive only' | t }}</mat-option>
                    </mat-select>
                  </mat-form-field>
                </div>

                <div class="flex flex-1 items-center justify-between gap-1 sm:justify-end">
                  <p class="text-sm text-gray-600">{{ 'Showing {0} of {1} memberships' | t: [filteredMembers().length, members().length] }}</p>
                  <button mat-icon-button type="button" [disabled]="membersLoading()" [attr.aria-label]="'Refresh' | t" [title]="'Refresh' | t" (click)="loadMembers()"><mat-icon>refresh</mat-icon></button>
                </div>
              </div>

              @if (membersLoading()) {
                <p class="mt-3 flex items-center justify-center gap-2 rounded-lg border border-gray-200 p-4 text-sm text-gray-600" role="status">
                  <mat-icon class="text-[color:var(--zb-accent,#007979)]" aria-hidden="true">autorenew</mat-icon>
                  {{ 'Loading organization memberships…' | t }}
                </p>
              } @else if (!memberError() && filteredMembers().length === 0) {
                <div class="mt-3 rounded-lg border border-gray-200 p-4 text-center">
                  <h3 class="text-sm font-semibold text-gray-900">{{ 'No matching memberships' | t }}</h3>
                  <p class="mt-1 text-sm text-gray-600">{{ 'Try changing your search or membership-status filter.' | t }}</p>
                </div>
              } @else if (!memberError()) {
                <div class="mt-3 divide-y divide-gray-200 overflow-hidden rounded-lg border border-gray-200">
                  @for (group of roleGroups; track group.role) {
                    @if (membersForRole(group.role).length > 0) {
                      <section [attr.aria-label]="group.title | t">
                        <div class="flex items-center gap-2 border-b border-gray-100 bg-gray-50 px-3 py-2">
                          <mat-icon class="shrink-0 !text-[color:var(--zb-accent,#007979)]" aria-hidden="true">{{ group.icon }}</mat-icon>
                          <h3 class="shrink-0 text-sm font-semibold text-gray-900">{{ group.title | t }} ({{ membersForRole(group.role).length }})</h3>
                          <p class="hidden min-w-0 truncate text-sm text-gray-600 md:block">{{ group.description | t }}</p>
                        </div>

                        <div class="divide-y divide-gray-100">
                          @for (member of membersForRole(group.role); track member.id) {
                            <article class="flex flex-col gap-2 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
                              <div class="flex min-w-0 items-center gap-3">
                                <a
                                  [routerLink]="memberProfileRoute(member)"
                                  [attr.aria-label]="'View profile of {0}' | t: [memberName(member)]"
                                  [title]="'View profile' | t"
                                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-gray-600 transition hover:bg-teal-50 hover:text-[color:var(--zb-accent,#007979)] focus:outline-none focus:ring-2 focus:ring-[color:var(--zb-accent,#007979)]"
                                >
                                  {{ initials(member) }}
                                </a>

                                <div class="min-w-0">
                                  <div class="flex flex-wrap items-center gap-x-2">
                                    <a
                                      [routerLink]="memberProfileRoute(member)"
                                      class="break-words text-sm font-semibold text-gray-900 hover:text-[color:var(--zb-accent,#007979)] hover:underline"
                                    >{{ memberName(member) }}</a>
                                    <span
                                      class="rounded-full px-2 py-0.5 text-xs font-semibold"
                                      [class]="member.active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'"
                                    >{{ member.active ? ('Active' | t) : ('Inactive' | t) }}</span>
                                  </div>

                                  @if (memberEmail(member); as email) {
                                    <p class="break-all text-xs text-gray-600">{{ email }}</p>
                                  }
                                </div>
                              </div>

                              @if (canEditMember(member)) {
                                <div class="flex shrink-0 flex-wrap items-center gap-2">
                                  @if (posActive() && member.role === 'org_staff') {
                                    <mat-checkbox
                                      class="w-full sm:w-auto"
                                      [checked]="member.canUseTill === true"
                                      [disabled]="updatingMemberId() === member.id"
                                      (change)="changeCanUseTill(member, $event.checked)"
                                    >{{ 'Can use the till' | t }}</mat-checkbox>
                                  }
                                  <div class="min-w-0 flex-1 sm:w-44 sm:flex-none">
                                    <mat-form-field appearance="outline" class="zb-field zb-field--flush zb-field--dense" subscriptSizing="dynamic">
                                      <mat-label>{{ 'Role' | t }}</mat-label>
                                      <mat-select
                                        [value]="member.role"
                                        [disabled]="updatingMemberId() === member.id"
                                        (selectionChange)="changeMemberRole(member, $event.value)"
                                      >
                                        @for (role of assignableRoles(); track role) {
                                          <mat-option [value]="role">{{ roleLabel(role) | t }}</mat-option>
                                        }
                                      </mat-select>
                                    </mat-form-field>
                                  </div>

                                  <button mat-stroked-button type="button" [disabled]="updatingMemberId() === member.id" (click)="toggleMemberActive(member)">
                                    <mat-icon>{{ member.active ? 'person_off' : 'how_to_reg' }}</mat-icon>
                                    {{ member.active ? ('Deactivate' | t) : ('Reactivate' | t) }}
                                  </button>
                                </div>
                              }
                            </article>
                          }
                        </div>
                      </section>
                    }
                  }
                </div>
              }

              <p class="mt-3 text-sm text-gray-600">{{ 'Organization memberships are separate from platform administrator roles.' | t }}</p>
              </div>
            }
          </section>

          <!-- APPLICATION ACCESS BY ROLE: administrators and owners -->
          @if (canManageOrganization()) {
            <section id="organization-application-access" class="mt-5 scroll-mt-24 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <button
                type="button"
                class="flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition hover:bg-gray-50 sm:px-6"
                [attr.aria-expanded]="applicationAccessExpanded()"
                aria-controls="organization-application-access-panel"
                (click)="applicationAccessExpanded.set(!applicationAccessExpanded())"
              >
                <span class="flex min-w-0 items-center gap-3">
                  <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[color:var(--zb-accent,#007979)]">
                    <mat-icon>lock_person</mat-icon>
                  </span>
                  <span class="min-w-0">
                    <span class="block text-xs font-semibold uppercase tracking-wider text-[color:var(--zb-accent,#007979)]">{{ 'Access Control' | t }}</span>
                    <span class="mt-1 block text-lg font-bold text-gray-900">{{ 'Application access' | t }}</span>
                    <span class="mt-1 block text-sm text-gray-600">{{ 'Choose which roles see, open, change and delete in each application.' | t }}</span>
                  </span>
                </span>
                <span class="flex shrink-0 items-center gap-2 text-sm font-semibold text-[color:var(--zb-accent,#007979)]">
                  <span class="hidden sm:inline">{{ applicationAccessExpanded() ? ('Collapse' | t) : ('Expand' | t) }}</span>
                  <mat-icon>{{ applicationAccessExpanded() ? 'expand_less' : 'expand_more' }}</mat-icon>
                </span>
              </button>
              @if (applicationAccessExpanded() && organizationStore.selectedOrganizationId(); as organizationId) {
                <app-application-access id="organization-application-access-panel" [organizationId]="organizationId" />
              }
            </section>
          }

          <!-- DEMO: an example organization with invented data, for administrators and owners -->
          @if (canUseDemo()) {
            <section id="organization-demo" class="mt-5 scroll-mt-24 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <button
                type="button"
                class="flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition hover:bg-gray-50 sm:px-6"
                [attr.aria-expanded]="demoExpanded()"
                aria-controls="organization-demo-panel"
                (click)="demoExpanded.set(!demoExpanded())"
                data-testid="demo-section"
              >
                <span class="flex min-w-0 items-center gap-3">
                  <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-800">
                    <mat-icon>lightbulb</mat-icon>
                  </span>
                  <span class="min-w-0">
                    <span class="block text-xs font-semibold uppercase tracking-wider text-[color:var(--zb-accent,#007979)]">{{ 'Learn by trying' | t }}</span>
                    <span class="mt-1 block text-lg font-bold text-gray-900">{{ 'Demo' | t }}</span>
                    <span class="mt-1 block text-sm text-gray-600">{{ 'An example with invented data, apart from your own.' | t }}</span>
                  </span>
                </span>
                <span class="flex shrink-0 items-center gap-2 text-sm font-semibold text-[color:var(--zb-accent,#007979)]">
                  <span class="hidden sm:inline">{{ demoExpanded() ? ('Collapse' | t) : ('Expand' | t) }}</span>
                  <mat-icon>{{ demoExpanded() ? 'expand_less' : 'expand_more' }}</mat-icon>
                </span>
              </button>
              @if (demoExpanded() && organizationStore.selectedOrganizationId(); as organizationId) {
                <app-demo-space id="organization-demo-panel" [organizationId]="organizationId" />
              }
            </section>
          }

          <!-- REGULAR ORGANIZATION MEMBERS: separate, collapsed by default -->
          <section id="organization-members-directory" class="mt-5 scroll-mt-24 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <button
              type="button"
              class="flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition hover:bg-gray-50 sm:px-6"
              [attr.aria-expanded]="membersDirectoryExpanded()"
              aria-controls="organization-members-directory-panel"
              (click)="toggleMembersDirectory()"
            >
              <span class="flex min-w-0 items-center gap-3">
                <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                  <mat-icon>groups</mat-icon>
                </span>
                <span class="min-w-0">
                  <span class="block text-xs font-semibold uppercase tracking-wider text-[color:var(--zb-accent,#007979)]">{{ 'Learning & Development' | t }}</span>
                  <span class="mt-1 block text-lg font-bold text-gray-900">{{ 'Organization Members' | t }}</span>
                  <span class="mt-1 block text-sm text-gray-600">{{ 'Browse regular members and open their learning dashboard.' | t }}</span>
                </span>
              </span>
              <span class="flex shrink-0 items-center gap-2 text-sm font-semibold text-[color:var(--zb-accent,#007979)]">
                <span class="hidden sm:inline">{{ membersDirectoryExpanded() ? ('Collapse' | t) : ('Expand' | t) }}</span>
                <mat-icon>{{ membersDirectoryExpanded() ? 'expand_less' : 'expand_more' }}</mat-icon>
              </span>
            </button>

            @if (membersDirectoryExpanded()) {
              <div id="organization-members-directory-panel" class="border-t border-gray-100 p-5 sm:p-6">
                <div class="mb-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                  <div class="flex flex-wrap gap-x-4">

                    <mat-form-field appearance="outline" class="zb-field w-full sm:max-w-xs zb-search">
                      <mat-label>{{ 'Search regular members' | t }}</mat-label>
                      <mat-icon matPrefix aria-hidden="true">search</mat-icon>
          <input matInput
                      id="regularMemberSearch"
                      type="search"
                      [value]="regularMemberSearch()"
                      (input)="setRegularMemberSearch($any($event.target).value)"
                      [placeholder]="'Search by name or email' | t"
                    />
                    </mat-form-field>

                    @if (groupFilter(); as filter) {
                      <mat-form-field appearance="outline" class="zb-field w-full sm:max-w-xs">
                        <mat-label>{{ 'Training group' | t }}</mat-label>
                        <mat-select [value]="groupId()" (selectionChange)="groupId.set($event.value)">
                          <mat-option value="">{{ 'All training groups' | t }}</mat-option>
                          @for (group of filter.groups; track group.id) {
                            <mat-option [value]="group.id">{{ group.name }}</mat-option>
                          }
                        </mat-select>
                      </mat-form-field>
                    }
                  </div>
                  <p class="text-sm text-gray-500">{{ '{0} regular member(s)' | t: [filteredRegularMembers().length] }}</p>
                </div>

                @if (membersLoading()) {
                  <div class="rounded-lg bg-gray-50 p-8 text-center text-sm text-gray-600">{{ 'Loading organization members…' | t }}</div>
                } @else if (memberError()) {
                  <div class="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
                    {{ memberError() | t }}
                    <button type="button" class="ml-2 font-semibold underline" (click)="loadMembers()">{{ 'Try again' | t }}</button>
                  </div>
                } @else if (filteredRegularMembers().length === 0) {
                  <div class="rounded-lg bg-gray-50 p-8 text-center">
                    <mat-icon class="text-gray-400">person_search</mat-icon>
                    <p class="mt-2 font-semibold text-gray-800">{{ 'No regular members found' | t }}</p>
                    <p class="mt-1 text-sm text-gray-500">{{ 'Try another search or invite members to this organization.' | t }}</p>
                  </div>
                } @else {
                  <div class="divide-y divide-gray-100 rounded-lg border border-gray-100">
                    @for (member of filteredRegularMembers(); track member.id) {
                      <article class="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div class="flex min-w-0 items-center gap-3">
                          <a
                            [routerLink]="memberProfileRoute(member)"
                            [attr.aria-label]="'View profile of ' + memberName(member)"
                            [title]="'View profile' | t"
                            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-50 font-semibold text-[color:var(--zb-accent,#007979)] transition hover:ring-2 hover:ring-[color:var(--zb-accent,#007979)]/30 focus:outline-none focus:ring-2 focus:ring-[color:var(--zb-accent,#007979)]"
                          >{{ initials(member) }}</a>
                          <div class="min-w-0">
                            <a
                              [routerLink]="memberProfileRoute(member)"
                              class="block break-words text-sm font-semibold text-gray-900 hover:text-[color:var(--zb-accent,#007979)] hover:underline"
                            >{{ memberName(member) }}</a>
                            @if (memberEmail(member); as email) {
                              <p class="mt-1 break-all text-xs text-gray-500">{{ email }}</p>
                            }
                            <p class="mt-1 text-xs text-gray-500">{{ 'Regular member · {0}' | t: [(member.active ? 'Active' : 'Inactive')] }}</p>
                            <p class="mt-1 text-xs text-gray-500">{{ 'Learning progress will appear here when the LMS learner records are connected.' | t }}</p>
                          </div>
                        </div>
                        <a
                          mat-stroked-button
                          [routerLink]="['/learning']"
                          [queryParams]="{ organizationId: organizationStore.selectedOrganizationId(), memberId: member.userId }"
                          [attr.aria-label]="'Open learning dashboard for ' + memberName(member)"
                          class="shrink-0"
                        >
                          <mat-icon>school</mat-icon>
                          {{ 'View Learning Dashboard' | t }}
                        </a>
                      </article>
                    }
                  </div>
                }
                <p class="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                  {{ 'Learning summaries are not fabricated: course enrollments, accomplishments, assessment results, and activity need to be connected to the existing LMS records. The dashboard route must also enforce authorization before showing another member\\u0027s data.' | t }}
                </p>
              </div>
            }
          </section>

          <!-- ORGANIZATION SETUP AND CONFIGURATION: admins and owners only -->

          @if (canManageOrganization()) {
          <div class="mt-8 grid gap-5 lg:grid-cols-2">
            <section id="organization-setup" class="scroll-mt-24 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <div class="flex items-start gap-4">
                <div
                  class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
                  [class.bg-emerald-50]="setupComplete()"
                  [class.text-emerald-700]="setupComplete()"
                  [class.bg-amber-50]="!setupComplete()"
                  [class.text-amber-700]="!setupComplete()"
                >
                  <mat-icon>
                    {{ setupComplete() ? 'task_alt' : 'pending_actions' }}
                  </mat-icon>
                </div>

                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <h3 class="font-semibold text-gray-900">{{ 'Organization Setup' | t }}</h3>

                    <span
                      class="rounded-full px-2.5 py-1 text-xs font-semibold"
                      [class.bg-emerald-50]="setupComplete()"
                      [class.text-emerald-700]="setupComplete()"
                      [class.bg-amber-50]="!setupComplete()"
                      [class.text-amber-800]="!setupComplete()"
                    >
                      {{ setupComplete() ? ('Completed' | t) : ('In progress' | t) }}
                    </span>
                  </div>

                  <p class="mt-2 text-sm text-gray-600">
                    @if (setupComplete()) {
                      {{ 'All four core organization onboarding steps are complete.' | t }}
                    } @else {
                      {{ 'Complete the organization profile, owner profile, member invitations, and configuration steps.' | t }}
                    }
                  </p>

                  @if (!setupComplete()) {
                    <a
                      mat-flat-button
                      class="mt-4 !bg-[color:var(--zb-accent,#007979)] !text-white"
                      [routerLink]="[
                        '/partner/org',
                        organizationStore.selectedOrganizationId(),
                        'onboarding',
                      ]"
                    >
                      <mat-icon>checklist</mat-icon>
                      {{ 'Continue setup' | t }}
                    </a>
                  }
                </div>
              </div>
            </section>

              <section id="organization-configuration" class="scroll-mt-24 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <div class="flex items-start gap-4">
                  <div
                    class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
                    [class.bg-emerald-50]="configurationSaved()"
                    [class.text-emerald-700]="configurationSaved()"
                    [class.bg-amber-50]="!configurationSaved()"
                    [class.text-amber-700]="!configurationSaved()"
                  >
                    <mat-icon>
                      {{ configurationSaved() ? 'settings_suggest' : 'settings' }}
                    </mat-icon>
                  </div>

                  <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <h3 class="font-semibold text-gray-900">{{ 'Configuration' | t }}</h3>

                      <span
                        class="rounded-full px-2.5 py-1 text-xs font-semibold"
                        [class.bg-emerald-50]="configurationSaved()"
                        [class.text-emerald-700]="configurationSaved()"
                        [class.bg-amber-50]="!configurationSaved()"
                        [class.text-amber-800]="!configurationSaved()"
                      >
                        {{ configurationSaved() ? ('Configured' | t) : ('Not configured' | t) }}
                      </span>
                    </div>

                    <p class="mt-2 text-sm text-gray-600">
                      @if (configurationSaved()) {
                        {{ 'Organization settings are available, including registration, default member role, administrator notifications, and branding colors.' | t }}
                      } @else {
                        {{ 'Organization settings have not been saved yet.' | t }}
                      }
                    </p>

                    <a
                      mat-flat-button
                      class="mt-4 !bg-[color:var(--zb-accent,#007979)] !text-white"
                      [routerLink]="[
                        '/partner/org',
                        organizationStore.selectedOrganizationId(),
                        'onboarding',
                      ]"
                    >
                      <mat-icon>tune</mat-icon>
                      {{ configurationSaved() ? ('Update configuration' | t) : ('Configure organization' | t) }}
                    </a>
                  </div>
                </div>
              </section>
          </div>
          }

          <!-- AUDIT LOG: admins and owners -->
          @if (canViewAudit()) {
            <section id="organization-audit" class="mt-8 scroll-mt-24 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <button
                type="button"
                class="flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition hover:bg-gray-50 sm:px-6"
                [attr.aria-expanded]="auditExpanded()"
                aria-controls="organization-audit-panel"
                (click)="auditExpanded.set(!auditExpanded())"
              >
                <span class="flex min-w-0 items-center gap-3">
                  <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                    <mat-icon>history</mat-icon>
                  </span>
                  <span class="min-w-0">
                    <span class="block text-xs font-semibold uppercase tracking-wider text-[color:var(--zb-accent,#007979)]">{{ 'Security & compliance' | t }}</span>
                    <span class="mt-1 block text-lg font-bold text-gray-900">{{ 'Audit Log' | t }}</span>
                    <span class="mt-1 block text-sm text-gray-600">{{ 'Every change made by your organization, by Zebron, and by the system.' | t }}</span>
                  </span>
                </span>
                <span class="flex shrink-0 items-center gap-2 text-sm font-semibold text-[color:var(--zb-accent,#007979)]">
                  <span class="hidden sm:inline">{{ auditExpanded() ? ('Collapse' | t) : ('Expand' | t) }}</span>
                  <mat-icon>{{ auditExpanded() ? 'expand_less' : 'expand_more' }}</mat-icon>
                </span>
              </button>

              @if (auditExpanded() && organizationStore.selectedOrganizationId(); as organizationId) {
                <app-organization-audit-log id="organization-audit-panel" [organizationId]="organizationId"></app-organization-audit-log>
              }
            </section>
          }

          <!-- YOUR DATA: admins and owners (functions/src/organization-data-export.ts) -->
          @if (canViewAudit() && dataApplications().length && organizationStore.selectedOrganizationId(); as organizationId) {
            <section id="organization-data" class="mt-8 scroll-mt-24 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
              <button
                type="button"
                class="flex w-full items-center justify-between gap-4 px-5 py-5 text-left transition hover:bg-gray-50 sm:px-6"
                [attr.aria-expanded]="dataExpanded()"
                aria-controls="organization-data-panel"
                (click)="dataExpanded.set(!dataExpanded())"
              >
                <span class="flex min-w-0 items-center gap-3">
                  <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                    <mat-icon>download</mat-icon>
                  </span>
                  <span class="min-w-0">
                    <span class="block text-xs font-semibold uppercase tracking-wider text-[color:var(--zb-accent,#007979)]">{{ 'Security & compliance' | t }}</span>
                    <span class="mt-1 block text-lg font-bold text-gray-900">{{ 'Your data' | t }}</span>
                    <span class="mt-1 block text-sm text-gray-600">{{ 'Download a copy of the data your organization keeps in Zebron.' | t }}</span>
                  </span>
                </span>
                <span class="flex shrink-0 items-center gap-2 text-sm font-semibold text-[color:var(--zb-accent,#007979)]">
                  <span class="hidden sm:inline">{{ dataExpanded() ? ('Collapse' | t) : ('Expand' | t) }}</span>
                  <mat-icon>{{ dataExpanded() ? 'expand_less' : 'expand_more' }}</mat-icon>
                </span>
              </button>

              <!-- Hidden, not removed: a running export and its "Download again" survive closing the card -->
              <div id="organization-data-panel" [hidden]="!dataExpanded()">
                @for (application of dataApplications(); track application; let first = $first) {
                  <app-organization-data-export class="block" [class]="first ? '' : 'border-t-4 border-gray-100 pt-5'" [application]="application" [organizationId]="organizationId" [organizationName]="organizationStore.selectedOrganization()?.name ?? ''" [canDelete]="canDeleteData()" (deletionPending)="dataExpanded.set(true)"></app-organization-data-export>
                }
              </div>
            </section>
          }
        }
      </div>
    </main>
  `,
})
export class OrganizationManagementComponent implements OnInit {
  protected readonly organizationStore = inject(OrganizationContextStore);

  private readonly access = inject(PartnerAccessService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly pageTitleService = inject(PageTitleService);

  private readonly membershipService = inject(OrganizationMembershipService);
  private readonly mailboxService = inject(OrganizationMailboxService);

  protected readonly members = signal<OrganizationMembership[]>([]);
  protected readonly accessControlExpanded = signal(false);
  protected readonly announcementsExpanded = signal(false);
  protected readonly applicationAccessExpanded = signal(false);

  /** Audit log: admins and owners. */
  protected readonly canViewAudit = computed(() => this.access.can('audit.view'));
  /**
   * Your data: the applications the organization has (or had) whose data can
   * be exported and deleted so far. Any status: a suspended one may still
   * hold data.
   */
  protected readonly dataApplications = computed(() => {
    const own = this.organizationStore.organizationApplications().map((application) => application.applicationId);
    return DATA_APPLICATION_IDS.filter((id) => own.includes(id));
  });
  /** Asking for the organization's data to be deleted: owners (and platform administrators). */
  protected readonly canDeleteData = computed(() =>
    this.organizationStore.organizationRole() === 'org_owner' || this.auth.isAdmin);
  protected readonly auditExpanded = signal(false);
  /** Your data: closed at first; opens by itself when a deletion is planned, running or failed. */
  protected readonly dataExpanded = signal(false);

  /** Contract & Billing: managers and above. */
  protected readonly canManageBilling = computed(() => this.access.can('billing.manage'));

  /**
   * Settings for each active application the person can manage. Same pages
   * and the same role rules as the gears on the dashboard cards
   * (PartnerAdminComponent.settingsRoute); keep the two in step.
   */
  protected readonly applicationSettings = computed(() => {
    const organizationId = this.organizationStore.selectedOrganizationId();
    if (!organizationId) {
      return [];
    }
    const active = (id: string) => this.organizationStore.hasActiveApplication(id);
    const base = ['/partner/org', organizationId];
    const items: { id: string; icon: string; title: string; description: string; route: string[] }[] = [];

    if (this.access.isStaffOrAbove() && (active('courses') || active('virtual-classroom') || active('training-groups'))) {
      items.push({
        id: 'learning',
        icon: 'school',
        title: 'Learning administration',
        description: 'Courses, assignments, team progress, the Virtual Classroom and Training Groups.',
        route: [...base, 'learning', 'manage'],
      });
    }
    if (this.access.isStaffOrAbove() && active('training-groups')) {
      items.push({
        id: 'training-groups',
        icon: 'groups',
        title: 'Training Groups',
        description: 'Cohorts: dates, capacity, leads, instructors and members.',
        route: [...base, 'training-groups'],
      });
    }
    if (this.access.can('testCenter.settings') && active('test-center')) {
      items.push({
        id: 'test-center',
        icon: 'quiz',
        title: 'Test Center',
        description: 'Programs, quizzes, topics, questions and linked Zebron quizzes.',
        route: [...base, 'test-center'],
      });
    }
    if (this.access.can('knowledge.manage') && active('knowledge')) {
      items.push({
        id: 'knowledge',
        icon: 'menu_book',
        title: 'Knowledge Center',
        description: 'Write, review and publish your organization\u0027s articles.',
        route: [...base, 'knowledge', 'manage'],
      });
    }
    if (this.access.isManagerOrAbove() && active('appointments')) {
      items.push({
        id: 'appointments',
        icon: 'event_available',
        title: 'Online booking',
        description: 'Your booking page, opening hours, services and staff.',
        route: [...base, 'appointments', 'settings'],
      });
    }
    if (this.access.isManagerOrAbove() && active('blog')) {
      items.push({
        id: 'blog',
        icon: 'article',
        title: 'Blog',
        description: 'Review, schedule and publish posts.',
        route: [...base, 'blog', 'manage'],
      });
    }
    return items;
  });

  /** Organization mailbox: managers and above. */
  /** Mailbox is on demand: shown once the organization has it. */
  protected readonly canUseMailbox = computed(
    () => this.access.can('mailbox.access') && this.organizationStore.hasActiveApplication('mailbox'),
  );

  protected readonly mailboxUnread = signal(0);

  protected readonly mailboxAddress = computed(() =>
    organizationMailboxAddress(this.organizationStore.selectedOrganization()?.slug),
  );

  /** Dashboard banners: managers and above. */
  protected readonly canManageAnnouncements = computed(() =>
    this.access.can('announcements.manage'),
  );
  protected readonly membersDirectoryExpanded = signal(false);
  protected readonly regularMemberSearch = signal('');
  protected readonly membersLoading = signal(false);
  protected readonly memberError = signal('');

  protected readonly memberSearch = signal('');
  protected readonly statusFilter = signal<MemberStatusFilter>('all');
  protected readonly summaryFilter = signal<MemberSummaryFilter>('all');

  /** The counts above the members; pressing one filters the list. */
  protected readonly summaryItems = computed<{ id: MemberSummaryFilter; label: string; count: number }[]>(() => [
    { id: 'all', label: 'Total memberships', count: this.members().length },
    { id: 'active', label: 'Active members', count: this.activeMemberCount() },
    { id: 'administrators', label: 'Administrators', count: this.administratorCount() },
    { id: 'managers', label: 'Managers', count: this.managerCount() },
    { id: 'staff', label: 'Staff', count: this.staffCount() },
  ]);

  protected readonly inviteFormVisible = signal(false);

  // ---------- Search this page ----------
  private readonly router = inject(Router);
  private readonly pageSearchInput = viewChild<ElementRef<HTMLInputElement>>('pageSearchInput');
  protected readonly pageSearch = signal('');
  /** Phones: the search bar is hidden until the search icon is pressed. */
  protected readonly mobileSearchOpen = signal(false);

  /** ?section=demo opens it: the links "See an example" and the notice in the bell. */
  protected readonly demoExpanded = signal(inject(ActivatedRoute).snapshot.queryParamMap.get('section') === 'demo');
  /** A demo has no demo of its own. */
  protected readonly canUseDemo = computed(() => this.canManageOrganization() && !isDemoOrganization(this.organizationStore.selectedOrganizationId()));

  /**
   * Everything this page offers the signed-in person (the same role checks
   * as the template), plus the members the page loaded.
   */
  private readonly pageSearchIndex = computed<PageSearchItem[]>(() => {
    const items: PageSearchItem[] = [];
    const section = (key: string, title: string, subtitle: string, icon: string, keywords: string, target: PageSearchTarget) =>
      items.push({ key, title, subtitle, icon, keywords, target, translate: true });
    if (this.canManageOrganization()) {
      section('setup', 'Organization Setup', 'Profile, owner, invitations and configuration steps.', 'task_alt', 'onboarding setup profile owner steps', { scroll: 'organization-setup' });
      section('configuration', 'Configuration', 'Organization settings.', 'settings', 'configuration settings preferences', { scroll: 'organization-configuration' });
      section('appearance', 'Appearance', 'Color, background, logo and home page design.', 'palette', 'appearance color colour accent theme branding logo background home page design layout menu icons list', { scroll: 'organization-appearance', expand: 'appearance' });
      section('application-access', 'Application access', 'Choose which roles see, open, change and delete in each application.', 'lock_person', 'application access roles permissions hide card open edit delete pos inventory', { scroll: 'organization-application-access', expand: 'application-access' });
    }
    if (this.canUseDemo()) {
      section('demo', 'Demo', 'An example with invented data, apart from your own.', 'lightbulb', 'demo example try practice training invented data sample', { scroll: 'organization-demo', expand: 'demo' });
    }
    if (this.canManageBilling()) {
      section('contract', 'Contract & Billing', 'Your agreement, applications, billing contact and requests to Zebron.', 'handshake', 'contract billing invoice agreement partnership payment applications', { route: ['/partner/org', this.organizationStore.selectedOrganizationId(), 'contract'] });
      section('support', 'Support Tickets', 'Report issues, request services and track their status.', 'confirmation_number', 'support tickets help issues requests', { route: ['/partner/org', this.organizationStore.selectedOrganizationId(), 'support'] });
    }
    if (this.canUseMailbox()) {
      section('mailbox', 'Mailbox', 'Send and receive email.', 'mail', 'mailbox email inbox messages', { route: ['/partner/org', this.organizationStore.selectedOrganizationId(), 'mailbox'] });
    }
    for (const app of this.applicationSettings()) {
      items.push({ key: `app-${app.id}`, title: app.title, subtitle: app.description, icon: app.icon, keywords: 'application settings app', target: { route: app.route }, translate: true });
    }
    if (this.canManageAnnouncements()) {
      section('banners', 'Dashboard Banners', 'Announce events, new cohorts, graduations and student shout-outs.', 'campaign', 'banners announcements events cohort graduation shout-out whatsapp', { scroll: 'organization-banners', expand: 'announcements' });
    }
    section('access', 'Staff & Access Management', 'Manage roles, invitations, and organization access.', 'admin_panel_settings', 'staff access roles managers administrators owners permissions till cashier pos', { scroll: 'organization-access-control', expand: 'access' });
    if (this.canManageMembers()) {
      section('invite', 'Invite member', 'Send an invitation by email (and share it on WhatsApp).', 'person_add', 'invite invitation add member staff whatsapp resend cancel expired sent', { scroll: 'organization-access-control', expand: 'access', invite: true });
    }
    section('members', 'Organization Members', 'Browse regular members and open their learning dashboard.', 'groups', 'members learners students directory learning', { scroll: 'organization-members-directory', expand: 'members' });
    if (this.canViewAudit()) {
      section('audit', 'Audit Log', 'Every change made by your organization, by Zebron, and by the system.', 'history', 'audit log history changes security compliance', { scroll: 'organization-audit', expand: 'audit' });
      if (this.dataApplications().length) section('data', 'Your data', 'Download a copy of the data your organization keeps in Zebron.', 'download', 'data export download copy backup csv json privacy delete leave pos inventory assets equipment', { scroll: 'organization-data', expand: 'data' });
    }
    for (const member of this.members()) {
      const name = this.memberName(member);
      const regular = member.role === 'org_member';
      items.push({
        key: `member-${member.userId}`,
        title: name,
        subtitle: [this.memberEmail(member), this.roleLabel(member.role), member.active ? '' : 'inactive'].filter(Boolean).join(' · '),
        icon: regular ? 'person' : 'badge',
        keywords: this.memberSearchText(member),
        target: regular ? { scroll: 'organization-members-directory', expand: 'members', regularMember: name } : { scroll: 'organization-access-control', expand: 'access', member: name },
        translate: false,
      });
    }
    return items;
  });

  protected readonly pageSearchResults = computed(() => {
    const words = this.pageSearch().trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const matches = this.pageSearchIndex().filter((item) => {
      const text = `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
    // Sections and links first, then up to 8 people.
    const people = matches.filter((item) => item.key.startsWith('member-')).slice(0, 8);
    return [...matches.filter((item) => !item.key.startsWith('member-')), ...people];
  });

  protected toggleMobileSearch(): void {
    const open = !this.mobileSearchOpen();
    this.mobileSearchOpen.set(open);
    if (open) setTimeout(() => this.pageSearchInput()?.nativeElement.focus());
    else this.pageSearch.set('');
  }

  protected closePageSearch(): void {
    this.pageSearch.set('');
    this.mobileSearchOpen.set(false);
  }

  /** Opens the section (expanding it), fills the member filter, or goes to the page. */
  protected openSearchResult(result: PageSearchItem): void {
    const target = result.target;
    this.closePageSearch();
    if (target.route) {
      void this.router.navigate(target.route);
      return;
    }
    if (target.expand === 'appearance') this.appearanceExpanded.set(true);
    if (target.expand === 'announcements') this.announcementsExpanded.set(true);
    if (target.expand === 'application-access') this.applicationAccessExpanded.set(true);
    if (target.expand === 'demo') this.demoExpanded.set(true);
    if (target.expand === 'access') this.accessControlExpanded.set(true);
    if (target.expand === 'members') this.membersDirectoryExpanded.set(true);
    if (target.expand === 'audit') this.auditExpanded.set(true);
    if (target.expand === 'data') this.dataExpanded.set(true);
    if (target.invite && !this.inviteFormVisible()) this.toggleInviteForm();
    if (target.member !== undefined) {
      this.summaryFilter.set('all');
      this.statusFilter.set('all');
      this.memberSearch.set(target.member);
    }
    if (target.regularMember !== undefined) this.regularMemberSearch.set(target.regularMember);
    // After the section has opened.
    setTimeout(() => document.getElementById(target.scroll ?? '')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }
  /** Goes up after each invitation sent, so the list below the form reads again. */
  protected readonly invitationsVersion = signal(0);
  protected readonly sendingInvitation = signal(false);
  protected readonly invitationError = signal('');
  protected readonly invitationSuccess = signal('');
  /** The invitation just created, as a WhatsApp message (the email is still sent). */
  protected readonly lastInvitationWhatsApp = signal('');
  private readonly i18n = inject(I18nService);

  private readonly inviteEmailInput = viewChild<ElementRef<HTMLInputElement>>('inviteEmailInput');
  private readonly inviteButton = viewChild('inviteButton', { read: ElementRef<HTMLButtonElement> });
  protected readonly inviteEmailErrors = inviteEmailErrors;
  protected inviteEmail = '';
  protected inviteRole: Exclude<OrganizationMembershipRole, 'org_owner'> = 'org_member';
  protected inviteCanUseTill = false;

  protected readonly roleGroups: RoleGroup[] = [
    {
      role: 'org_owner',
      title: 'Organization Owner',
      description: 'Primary organization ownership',
      icon: 'verified_user',
    },
    {
      role: 'org_admin',
      title: 'Administrators',
      description: 'Organization administration and configuration',
      icon: 'admin_panel_settings',
    },
    {
      role: 'org_manager',
      title: 'Managers',
      description: 'Organization management responsibilities',
      icon: 'supervisor_account',
    },
    {
      role: 'org_staff',
      title: 'Staff',
      description: 'Operational organization access',
      icon: 'badge',
    },
    {
      role: 'org_member',
      title: 'Members',
      description: 'Standard organization membership',
      icon: 'person',
    },
  ];

  /** Configuration card and status: admins and owners only. */
  protected readonly canManageOrganization = computed(() =>
    this.access.can('organization.configure'),
  );

  // ---------- Appearance (organizations/{id}/settings/branding) ----------
  protected readonly branding = inject(OrganizationBrandingService);
  protected readonly accentPresets = ACCENT_PRESETS;
  protected readonly logoTypes = LOGO_TYPES.join(',');
  protected readonly logoBusy = signal(false);
  protected readonly logoMessage = signal<{ text: string; error: boolean } | null>(null);

  protected async onLogoPicked(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    const organizationId = this.organizationStore.selectedOrganizationId();
    if (!file || !organizationId) return;
    this.logoBusy.set(true);
    this.logoMessage.set(null);
    try {
      await this.branding.uploadLogo(organizationId, file);
      this.logoMessage.set({ text: 'Logo saved. Your dashboard shows it now.', error: false });
    } catch (error) {
      const message = error instanceof Error && /PNG|5 MB|browser/.test(error.message)
        ? error.message
        : 'The logo could not be uploaded. Try again.';
      this.logoMessage.set({ text: message, error: true });
    } finally {
      this.logoBusy.set(false);
    }
  }

  protected async removeLogo(): Promise<void> {
    const organizationId = this.organizationStore.selectedOrganizationId();
    if (!organizationId) return;
    this.logoBusy.set(true);
    this.logoMessage.set(null);
    try {
      await this.branding.removeLogo(organizationId);
      this.logoMessage.set({ text: 'Logo removed.', error: false });
    } catch {
      this.logoMessage.set({ text: 'The logo could not be removed. Try again.', error: true });
    } finally {
      this.logoBusy.set(false);
    }
  }
  protected readonly accent = signal<string>(DEFAULT_ACCENT);
  protected readonly savedAccent = signal<string>(DEFAULT_ACCENT);
  protected readonly savingAccent = signal(false);
  protected readonly accentMessage = signal<{ text: string; error: boolean } | null>(null);
  protected readonly accentPreview = computed(() => accentPreset(this.accent()));
  protected readonly accentPreset = accentPreset;
  protected readonly backgroundPreset = backgroundPreset;
  protected readonly backgroundPresets = BACKGROUND_PRESETS;
  protected readonly background = signal<string>(DEFAULT_BACKGROUND);
  protected readonly savedBackground = signal<string>(DEFAULT_BACKGROUND);
  protected readonly homeDesigns = HOME_DESIGNS;
  protected readonly homeDesign = homeDesign;
  protected readonly design = signal<HomeDesignKey>(DEFAULT_HOME_DESIGN);
  protected readonly savedHomeDesign = signal<HomeDesignKey>(DEFAULT_HOME_DESIGN);
  protected backgroundColor(key: string): string {
    return pageBackground(this.accent(), key);
  }
  /** The page follows the organization's saved accent color (as the dashboard does). */
  protected readonly accentStyle = computed(() => accentStyle(this.branding.accent(), this.branding.background()));
  /**
   * The Appearance card starts closed, except when opened from a link with
   * ?section=appearance (Admin > Organizations > Appearance), which also
   * scrolls to it once the page has loaded.
   */
  private readonly openAppearance = inject(ActivatedRoute).snapshot.queryParamMap.get('section') === 'appearance';
  protected readonly appearanceExpanded = signal(this.openAppearance);
  private appearanceScrolled = false;
  private readonly scrollToAppearance = effect(() => {
    if (!this.openAppearance || this.appearanceScrolled || !this.canManageOrganization()) return;
    this.appearanceScrolled = true;
    // The section appears once the organization has loaded: look for it for up to 5 seconds.
    let tries = 0;
    const scroll = () => {
      const section = document.getElementById('organization-appearance');
      if (section) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (++tries < 20) {
        setTimeout(scroll, 250);
      }
    };
    setTimeout(scroll, 250);
  });

  private readonly loadAccent = effect(() => {
    const organizationId = this.organizationStore.selectedOrganizationId();
    if (!organizationId) return;
    untracked(() => {
      void this.branding.loadBranding(organizationId).then((branding) => {
        this.savedAccent.set(branding.accent);
        this.accent.set(branding.accent);
        this.savedBackground.set(branding.background);
        this.background.set(branding.background);
        this.savedHomeDesign.set(branding.homeDesign);
        this.design.set(branding.homeDesign);
      });
    });
  });

  protected async saveAccent(): Promise<void> {
    const organizationId = this.organizationStore.selectedOrganizationId();
    if (!organizationId) return;
    this.savingAccent.set(true);
    this.accentMessage.set(null);
    try {
      await this.branding.save(organizationId, this.accent(), this.background(), this.design());
      this.savedAccent.set(this.accent());
      this.savedBackground.set(this.background());
      this.savedHomeDesign.set(this.design());
      this.accentMessage.set({ text: 'Saved. Your organization pages use it now.', error: false });
    } catch {
      this.accentMessage.set({ text: 'The appearance could not be saved. Try again.', error: true });
    } finally {
      this.savingAccent.set(false);
    }
  }

  /** Invite people and change roles below your own: managers and above. */
  protected readonly canManageMembers = computed(() =>
    this.access.can('members.manage'),
  );

  /** Roles the current user can hand out (always below their own). */
  protected readonly assignableRoles = computed(
    () => this.access.assignableRoles() as Exclude<OrganizationMembershipRole, 'org_owner'>[],
  );

  protected readonly updatingMemberId = signal<string | null>(null);

  /** userId -> display name and email. */
  protected readonly memberDetails = signal(new Map<string, MemberDirectoryEntry>());

  protected readonly setupComplete = computed(
    () => this.organizationStore.onboarding()?.status === 'completed',
  );

  protected readonly configurationSaved = computed(() => {
    const settings = this.organizationStore.settings();

    return (
      !!settings &&
      !this.organizationStore.settingsLoading() &&
      !this.organizationStore.settingsError()
    );
  });

  protected readonly activeMemberCount = computed(
    () => this.members().filter((member) => member.active).length,
  );

  protected readonly administratorCount = computed(
    () =>
      this.members().filter(
        (member) => member.active && (member.role === 'org_owner' || member.role === 'org_admin'),
      ).length,
  );

  protected readonly managerCount = computed(
    () => this.members().filter((member) => member.active && member.role === 'org_manager').length,
  );

  protected readonly staffCount = computed(
    () => this.members().filter((member) => member.active && member.role === 'org_staff').length,
  );

  protected readonly filteredMembers = computed(() => {
    const search = this.memberSearch().trim().toLowerCase();
    const status = this.statusFilter();
    const summary = this.summaryFilter();

    return this.members().filter((member) => {
      const matchesStatus =
        status === 'all' ||
        (status === 'active' && member.active) ||
        (status === 'inactive' && !member.active);

      const matchesSummary =
        summary === 'all' ||
        (summary === 'active' && member.active) ||
        (summary === 'administrators' && member.active && (member.role === 'org_owner' || member.role === 'org_admin')) ||
        (summary === 'managers' && member.active && member.role === 'org_manager') ||
        (summary === 'staff' && member.active && member.role === 'org_staff');

      const matchesSearch =
        !search ||
        this.memberSearchText(member).includes(search) ||
        this.roleLabel(member.role).toLowerCase().includes(search);

      return matchesStatus && matchesSummary && matchesSearch;
    });
  });

  // Training group filter on Organization Members (when the organization has Training Groups).
  private readonly trainingGroups = inject(TrainingGroupService);
  protected readonly groupFilter = signal<GroupFilter | null>(null);
  protected readonly groupId = signal('');

  protected readonly filteredRegularMembers = computed(() => {
    const search = this.regularMemberSearch().trim().toLowerCase();
    const groupId = this.groupId();
    const groupMembers = groupId ? this.groupFilter()?.members.get(groupId) : null;
    return this.members()
      .filter((member) => member.role === 'org_member')
      .filter((member) => !groupMembers || groupMembers.has(member.userId))
      .filter((member) => !search || this.memberSearchText(member).includes(search))
      .sort((a, b) => this.memberName(a).localeCompare(this.memberName(b)));
  });

  async ngOnInit(): Promise<void> {
    const organizationId = this.route.snapshot.paramMap.get('organizationId');

    if (!organizationId) {
      return;
    }

    try {
      await this.organizationStore.loadOrganizationContext(organizationId);

      this.pageTitleService.setTitle('Organization Management');

      if (this.canUseMailbox()) {
        this.mailboxService
          .countUnread(organizationId)
          .then((count) => this.mailboxUnread.set(count))
          .catch(() => this.mailboxUnread.set(0));
      }

      await this.loadMembers();
      if (this.demoExpanded()) setTimeout(() => document.getElementById('organization-demo')?.scrollIntoView({ block: 'start' }), 100);
    } catch {
      // The organization store and membership state expose user-facing errors.
    }
  }

  protected async loadMembers(): Promise<void> {
    const organizationId =
      this.organizationStore.selectedOrganizationId() ??
      this.route.snapshot.paramMap.get('organizationId');

    if (!organizationId) {
      this.memberError.set('An organization must be selected.');
      return;
    }

    this.membersLoading.set(true);
    this.memberError.set('');

    if (this.organizationStore.hasActiveApplication('training-groups') && this.access.isStaffOrAbove()) {
      void this.trainingGroups.loadGroupFilter(organizationId).then((filter) => this.groupFilter.set(filter));
    }

    try {
      const [result] = await Promise.all([
        this.membershipService.getOrganizationMembers(organizationId),
        // Names only need loading once; role changes don't change them.
        this.memberDetails().size === 0
          ? this.loadMemberDetails(organizationId)
          : Promise.resolve(),
      ]);

      this.members.set(result);
    } catch (error: unknown) {
      console.error('Failed to load organization memberships.', error);

      this.memberError.set(this.getErrorMessage(error));
    } finally {
      this.membersLoading.set(false);
    }
  }

  /** Members can only be changed by someone with a higher role. */
  protected canEditMember(member: OrganizationMembership): boolean {
    return member.role !== 'org_owner' && this.access.canManageRole(member.role);
  }

  protected async changeMemberRole(
    member: OrganizationMembership,
    role: OrganizationMembershipRole,
  ): Promise<void> {
    if (role === member.role) {
      return;
    }

    if (!this.canEditMember(member) || !this.assignableRoles().some((item) => item === role)) {
      this.memberError.set('You can only assign roles below your own.');
      await this.loadMembers();
      return;
    }

    this.updatingMemberId.set(member.id);
    this.memberError.set('');

    try {
      await this.membershipService.updateMemberRole(member.id, role);
      await this.loadMembers();
    } catch (error: unknown) {
      console.error('Failed to change member role.', error);
      this.memberError.set(this.getErrorMessage(error));
      await this.loadMembers();
    } finally {
      this.updatingMemberId.set(null);
    }
  }

  /** "Can use the till" is shown for the Staff role of an organization with Zebron POS. */
  protected readonly posActive = computed(() => this.organizationStore.hasActiveApplication('pos'));

  /** The till follows within moments; one without a connection, when it is back online. */
  protected async changeCanUseTill(member: OrganizationMembership, canUseTill: boolean): Promise<void> {
    if (!this.canEditMember(member)) {
      return;
    }

    this.updatingMemberId.set(member.id);
    this.memberError.set('');

    try {
      await this.membershipService.setCanUseTill(member.id, canUseTill);
      this.members.update((list) => list.map((item) => (item.id === member.id ? { ...item, canUseTill } : item)));
    } catch (error: unknown) {
      console.error('Failed to change who can use the till.', error);
      this.memberError.set(this.getErrorMessage(error));
      await this.loadMembers();
    } finally {
      this.updatingMemberId.set(null);
    }
  }

  protected async toggleMemberActive(member: OrganizationMembership): Promise<void> {
    if (!this.canEditMember(member)) {
      return;
    }

    this.updatingMemberId.set(member.id);
    this.memberError.set('');

    try {
      await this.membershipService.setMemberActive(member.id, !member.active);
      await this.loadMembers();
    } catch (error: unknown) {
      console.error('Failed to update member status.', error);
      this.memberError.set(this.getErrorMessage(error));
    } finally {
      this.updatingMemberId.set(null);
    }
  }

  protected membersForRole(role: OrganizationMembershipRole): OrganizationMembership[] {
    return this.filteredMembers()
      .filter((member) => member.role === role)
      .sort((a, b) => this.memberName(a).localeCompare(this.memberName(b)));
  }

  protected roleLabel(role: OrganizationMembershipRole): string {
    const labels: Record<OrganizationMembershipRole, string> = {
      org_owner: 'Owner',
      org_admin: 'Administrator',
      org_manager: 'Manager',
      org_staff: 'Staff',
      org_member: 'Member',
    };

    return labels[role] ?? role;
  }

  protected memberProfileRoute(member: OrganizationMembership): string[] {
    return ['/partner/org', member.organizationId, 'members', member.userId];
  }

  /** Name, then email, then a neutral label. Never the raw user ID. */
  protected memberName(member: OrganizationMembership): string {
    const details = this.memberDetails().get(member.userId);

    return details?.displayName || details?.email || 'Unnamed member';
  }

  /** Email shown under the name (omitted when it is already the name). */
  protected memberEmail(member: OrganizationMembership): string | null {
    const details = this.memberDetails().get(member.userId);

    return details?.displayName && details.email ? details.email : null;
  }

  private memberSearchText(member: OrganizationMembership): string {
    const details = this.memberDetails().get(member.userId);

    return [
      details?.displayName,
      details?.email,
      this.roleLabel(member.role),
      member.userId,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
  }

  protected initials(member: OrganizationMembership): string {
    const details = this.memberDetails().get(member.userId);
    const name = details?.displayName?.trim();

    if (name) {
      const words = name.split(/\s+/).filter(Boolean);

      return (
        words.length > 1
          ? words[0][0] + words[words.length - 1][0]
          : words[0].slice(0, 2)
      ).toUpperCase();
    }

    const email = details?.email?.trim();

    return email ? email.slice(0, 2).toUpperCase() : '?';
  }

  /**
   * Names and emails come from a server function, because membership
   * records only hold user IDs and user profiles are private.
   * If it fails, the page still works and shows "Unnamed member".
   */
  private async loadMemberDetails(organizationId: string): Promise<void> {
    try {
      const getDirectory = httpsCallable<
        { organizationId: string },
        { organizationId: string; members: MemberDirectoryEntry[] }
      >(firebaseFunctions, 'getOrganizationMemberDirectory');

      const result = await getDirectory({ organizationId });

      this.memberDetails.set(
        new Map(result.data.members.map((entry) => [entry.userId, entry])),
      );
    } catch (error: unknown) {
      console.warn('Unable to load member names and emails.', error);
    }
  }

  protected toggleAccessControl(): void {
    this.accessControlExpanded.update((expanded) => !expanded);
  }

  protected toggleMembersDirectory(): void {
    this.membersDirectoryExpanded.update((expanded) => !expanded);
  }

  protected setRegularMemberSearch(value: string): void {
    this.regularMemberSearch.set(value);
  }

  protected setMemberSearch(value: string): void {
    this.memberSearch.set(value);
  }

  protected selectSummaryFilter(filter: MemberSummaryFilter): void {
    this.summaryFilter.set(filter);
    this.statusFilter.set('all');
    this.memberSearch.set('');
  }

  protected setStatusFilter(value: string): void {
    if (value === 'all' || value === 'active' || value === 'inactive') {
      this.statusFilter.set(value);
      this.summaryFilter.set('all');
    }
  }

  protected toggleInviteForm(): void {
    this.inviteFormVisible.update((visible) => !visible);

    this.invitationError.set('');
    this.invitationSuccess.set('');

    if (!this.inviteFormVisible()) {
      this.inviteEmail = '';
      this.inviteRole = 'org_member';
      this.inviteCanUseTill = false;
    }

    // Keyboard: into the form when it opens, back to the button when it closes.
    setTimeout(() =>
      (this.inviteFormVisible() ? this.inviteEmailInput() : this.inviteButton())?.nativeElement.focus({ preventScroll: true }),
    );
  }

  protected async sendInvitation(form: NgForm): Promise<void> {
    if (!this.canManageMembers() || !this.assignableRoles().includes(this.inviteRole)) {
      this.invitationError.set('You can only invite people to roles below your own.');
      return;
    }

    const organizationId =
      this.organizationStore.selectedOrganizationId() ??
      this.route.snapshot.paramMap.get('organizationId');

    const email = this.inviteEmail.trim();

    if (!organizationId) {
      this.invitationError.set('An organization must be selected before sending an invitation.');
      return;
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      this.invitationError.set('Enter a valid email address.');
      return;
    }

    this.sendingInvitation.set(true);
    this.invitationError.set('');
    this.invitationSuccess.set('');
    this.lastInvitationWhatsApp.set('');

    try {
      const createInvitation = httpsCallable<
        CreateOrganizationInvitationRequest,
        CreateOrganizationInvitationResponse
      >(firebaseFunctions, 'createOrganizationInvitation');

      const result = await createInvitation({
        organizationId,
        email,
        role: this.inviteRole,
        ...(this.posActive() && this.inviteRole === 'org_staff' && this.inviteCanUseTill ? { canUseTill: true } : {}),
      });

      if (!result.data.success) {
        throw new Error('The invitation could not be created.');
      }

      this.invitationSuccess.set(
        this.i18n.t('Invitation created for {0}. The invitation expires on {1}.', [
          result.data.email,
          new Date(result.data.expiresAt).toLocaleDateString(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-US', { dateStyle: 'medium' }),
        ]),
      );

      const organizationName = this.organizationStore.selectedOrganization()?.name ?? 'Zebron';
      this.lastInvitationWhatsApp.set(whatsappShareUrl(
        this.i18n.t('{0} invited you to join them on Zebron. Accept here (sign in or create an account with {1}):', [organizationName, result.data.email]) +
          `\n${invitationAcceptUrl(result.data.invitationId)}`,
      ));

      // A new, unsent form: only emptying the fields would show the email as missing.
      form.resetForm({ inviteEmail: '', inviteRole: 'org_member', inviteCanUseTill: false });
      this.invitationsVersion.update((version) => version + 1);
    } catch (error: unknown) {
      console.error('Failed to create organization invitation.', error);

      this.invitationError.set(this.getErrorMessage(error));
    } finally {
      this.sendingInvitation.set(false);
    }
  }

  private getErrorMessage(error: unknown): string {
    if (error instanceof Error && error.message) {
      return error.message;
    }

    if (
      typeof error === 'object' &&
      error !== null &&
      'message' in error &&
      typeof error.message === 'string'
    ) {
      return error.message;
    }

    return 'An unexpected error occurred. Please try again.';
  }
}
