import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HotToastService } from '@ngxpert/hot-toast';

import { CommunityGroup, CommunityMemberStatus, matchesCommunityGroup, sortCommunityGroups } from '../../models/community-group.model';
import { CommunityGroupService } from '../../services/community-group.service';
import { CommunityGroupEditorComponent } from '../../components/community-group-editor/community-group-editor.component';
import { AuthService } from '../../../../core/services/auth.service';
import { CountryService } from '../../../../core/country/country.service';
import { countryName } from '../../../../core/country/world';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { PageTitleService } from '../../../../core/services/page-title.service';

/**
 * Communities members join (/community/communities, network plan 1d): yours
 * first, then the rest with the visitor's country first. Each opens its own
 * page and feed (/community/communities/:id).
 */
@Component({
  selector: 'app-community-groups',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, NgTemplateOutlet, RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule, TranslatePipe],
  template: `
    <div class="min-h-screen bg-[#F7FAFA] pt-16">
      <header class="bg-gradient-to-r from-[#007979] via-[#00706f] to-[#2a835f] text-white">
        <div class="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-2 py-2.5 sm:px-6 lg:px-8">
          <nav class="flex shrink-0 items-center gap-1 text-sm max-md:flex-1" aria-label="Breadcrumb">
            <a routerLink="/community" class="text-white/80 hover:text-white hover:underline">{{ 'RondConnect' | t }}</a>
            <mat-icon aria-hidden="true" class="!h-4 !w-4 shrink-0 !text-base !leading-none text-white/60">chevron_right</mat-icon>
            <h1 class="text-base font-semibold" aria-current="page">{{ 'Communities' | t }}</h1>
          </nav>
          @if (isAdmin) {
            <!-- Phones: an icon at the top right, beside the breadcrumb. -->
            <button
              type="button"
              class="inline-flex h-9 shrink-0 items-center justify-center gap-1 rounded-full bg-white text-sm font-semibold text-[#007979] hover:bg-teal-50 max-sm:w-9 sm:px-3 md:order-last"
              [attr.aria-label]="'New community' | t"
              [title]="'New community' | t"
              (click)="create()"
            >
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">add</mat-icon>
              <span class="max-sm:hidden">{{ 'New community' | t }}</span>
            </button>
          }
          <label class="relative min-w-0 flex-1 basis-56">
            <span class="sr-only">{{ 'Search communities' | t }}</span>
            <mat-icon aria-hidden="true" class="pointer-events-none absolute left-2.5 top-1/2 !h-5 !w-5 -translate-y-1/2 !text-[20px] text-slate-400">search</mat-icon>
            <input type="search" class="h-9 w-full rounded-full border-0 bg-white pl-9 pr-3 text-sm text-[#032D42] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-white/70"
              [placeholder]="'Search communities' | t" [ngModel]="search()" (ngModelChange)="search.set($event)" />
          </label>
        </div>
      </header>

      <main class="mx-auto max-w-7xl px-2 py-4 sm:px-6 lg:px-8">
        @if (loading()) {
          <div class="flex justify-center py-16"><mat-spinner diameter="36" /></div>
        } @else {
          @if (isAdmin && groups().length < 6) {
            <div class="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-[#9fd3d3] bg-white px-4 py-3 text-sm text-[#32505A]">
              <span class="flex-1">{{ 'Start with the suggested communities: Cameroon Entrepreneurs, Cameroon Software Developers, Women in Technology Cameroon, Douala Business Network, Cameroon Job Seekers and African Freelancers.' | t }}</span>
              <button mat-stroked-button type="button" [disabled]="seeding()" (click)="seed()">{{ 'Add them' | t }}</button>
            </div>
          }

          @if (mine().length) {
            <h2 class="mb-2 text-sm font-semibold uppercase tracking-wide text-[#5C7780]">{{ 'Your communities' | t }}</h2>
            <ul class="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              @for (group of mine(); track group.id) {
                <ng-container *ngTemplateOutlet="card; context: { $implicit: group }" />
              }
            </ul>
          }

          <h2 class="mb-2 text-sm font-semibold uppercase tracking-wide text-[#5C7780]">{{ (mine().length ? 'Discover' : 'All communities') | t }}</h2>
          @if (others().length) {
            <ul class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              @for (group of others(); track group.id) {
                <ng-container *ngTemplateOutlet="card; context: { $implicit: group }" />
              }
            </ul>
          } @else {
            <p class="rounded-2xl border border-[#D6E6E7] bg-white px-4 py-8 text-center text-sm text-slate-600">
              {{ (search() ? 'No community matches your search.' : 'No communities yet.') | t }}
            </p>
          }
        }
      </main>
    </div>

    <ng-template #card let-group>
      <li class="relative flex items-center gap-3 rounded-xl border border-[#D6E6E7] bg-white px-3 py-2.5 transition hover:border-[#9fd3d3] hover:shadow-sm">
        <span aria-hidden="true" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E5F4F4] text-sm font-bold text-[#007979]">{{ initials(group.name) }}</span>
        <div class="min-w-0 flex-1">
          <a class="block truncate text-[15px] font-semibold leading-snug text-[#032D42] after:absolute after:inset-0 after:rounded-xl after:content-['']" [routerLink]="['/community/communities', group.id]">{{ group.name }}</a>
          <p class="flex items-center gap-1 truncate text-xs text-slate-500">
            @if (group.visibility === 'approval') {
              <mat-icon class="!h-3.5 !w-3.5 shrink-0 !text-[14px] text-amber-700" [attr.aria-label]="'Approval to join' | t">lock</mat-icon>
            }
            <span class="truncate">{{ place(group) }} · {{ (group.memberCount === 1 ? '{n} member' : '{n} members') | t: { n: group.memberCount } }}</span>
            @if (!group.active) {
              <span class="shrink-0 rounded-full bg-slate-100 px-1.5 text-[11px] font-semibold text-slate-600">{{ 'Closed' | t }}</span>
            }
          </p>
          @if (group.description) {
            <p class="mt-0.5 line-clamp-2 text-[13px] leading-snug text-[#32505A]">{{ group.description }}</p>
          }
        </div>
        @switch (statusOf(group.id)) {
          @case ('member') {
            <mat-icon aria-hidden="true" class="shrink-0 text-slate-400">chevron_right</mat-icon>
          }
          @case ('pending') {
            <span class="shrink-0 text-xs font-medium text-slate-500">{{ 'Requested' | t }}</span>
          }
          @default {
            @if (group.active) {
              <button
                type="button"
                class="relative z-10 h-8 shrink-0 rounded-full bg-[#007979] px-3 text-xs font-semibold text-white hover:bg-[#006b6b] disabled:opacity-60"
                [disabled]="busy() === group.id"
                (click)="join(group)"
              >
                {{ (group.visibility === 'approval' ? 'Ask to join' : 'Join') | t }}
              </button>
            } @else {
              <mat-icon aria-hidden="true" class="shrink-0 text-slate-400">chevron_right</mat-icon>
            }
          }
        }
      </li>
    </ng-template>
  `,
})
export class CommunityGroupsComponent implements OnInit {
  private readonly service = inject(CommunityGroupService);
  private readonly auth = inject(AuthService);
  private readonly countryService = inject(CountryService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  protected readonly isAdmin = this.auth.isPlatformAdmin;
  protected readonly loading = signal(true);
  protected readonly seeding = signal(false);
  protected readonly busy = signal<string | null>(null);
  protected readonly search = signal('');
  protected readonly groups = signal<CommunityGroup[]>([]);
  protected readonly statuses = signal(new Map<string, CommunityMemberStatus>());

  private readonly visible = computed(() =>
    sortCommunityGroups(
      this.groups().filter((g) => (g.active || this.isAdmin || this.statuses().has(g.id)) && matchesCommunityGroup(g, this.search())),
      this.countryService.country(),
    ),
  );
  protected readonly mine = computed(() => this.visible().filter((g) => this.statuses().has(g.id)));
  protected readonly others = computed(() => this.visible().filter((g) => !this.statuses().has(g.id)));

  constructor() {
    inject(PageTitleService).setTitle(this.i18n.t('Communities'));
  }

  ngOnInit(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const [groups, statuses] = await Promise.all([this.service.list(), this.service.myStatuses()]);
      this.groups.set(groups);
      this.statuses.set(statuses);
    } catch {
      this.toast.error(this.i18n.t('We could not load the communities. Please try again.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected statusOf(id: string): CommunityMemberStatus | 'none' {
    return this.statuses().get(id) ?? 'none';
  }

  protected initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  }

  protected place(group: CommunityGroup): string {
    const country = group.country ? countryName(group.country, this.i18n.language()) : this.i18n.t('Every country');
    return group.city ? `${group.city}, ${country}` : country;
  }

  protected async join(group: CommunityGroup): Promise<void> {
    this.busy.set(group.id);
    try {
      const status = await this.service.join(group.id);
      this.statuses.update((map) => new Map(map).set(group.id, status));
      if (status === 'member') {
        this.groups.update((list) => list.map((g) => (g.id === group.id ? { ...g, memberCount: g.memberCount + 1 } : g)));
        this.toast.success(this.i18n.t('You joined {name}.', { name: group.name }));
      } else {
        this.toast.success(this.i18n.t('Request sent. A moderator of {name} will answer it.', { name: group.name }));
      }
    } catch (error) {
      this.toast.error((error as { message?: string })?.message || this.i18n.t('Something went wrong. Please try again.'));
    } finally {
      this.busy.set(null);
    }
  }

  protected create(): void {
    this.dialog.open(CommunityGroupEditorComponent, { width: '560px', maxWidth: '95vw', data: null })
      .afterClosed().subscribe((id?: string) => {
        if (id) void this.router.navigate(['/community/communities', id]);
      });
  }

  protected async seed(): Promise<void> {
    this.seeding.set(true);
    try {
      const added = await this.service.seed();
      this.toast.success(this.i18n.t('{n} communities added.', { n: added }));
      await this.load();
    } catch (error) {
      this.toast.error((error as { message?: string })?.message || this.i18n.t('Something went wrong. Please try again.'));
    } finally {
      this.seeding.set(false);
    }
  }
}
