import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HotToastService } from '@ngxpert/hot-toast';

import { CommunityGroup, CommunityMemberStatus, matchesCommunityGroup, sortSuggestedGroups } from '../../models/community-group.model';
import { CommunityGroupService } from '../../services/community-group.service';
import { GroupEditorComponent } from '../../components/group-editor/group-editor.component';
import { AuthService } from '../../../../core/services/auth.service';
import { CountryService } from '../../../../core/country/country.service';
import { countryName } from '../../../../core/country/world';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { PageTitleService } from '../../../../core/services/page-title.service';

/**
 * Groups members make (/community/groups): My groups, Suggested (open
 * groups in the member's country, their city first, by members) and search
 * by name, with Create group. Three small reads: the member's memberships,
 * their groups by id, and 30 suggestions; a search is one more query.
 */
@Component({
  selector: 'app-member-groups',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, NgTemplateOutlet, RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule, TranslatePipe],
  template: `
    <div class="min-h-screen bg-[#F7FAFA] pt-16">
      <header class="bg-gradient-to-r from-[#007979] via-[#00706f] to-[#2a835f] text-white">
        <div class="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-2 py-2.5 sm:px-6 lg:px-8">
          <nav class="flex shrink-0 items-center gap-1 text-sm max-md:flex-1" aria-label="Breadcrumb">
            <a routerLink="/community" class="text-white/80 hover:text-white hover:underline">{{ 'RondConnect' | t }}</a>
            <mat-icon aria-hidden="true" class="!h-4 !w-4 shrink-0 !text-base !leading-none text-white/60">chevron_right</mat-icon>
            <h1 class="text-base font-semibold" aria-current="page">{{ 'Groups' | t }}</h1>
          </nav>
          <button
            type="button"
            class="inline-flex h-9 shrink-0 items-center justify-center gap-1 rounded-full bg-white text-sm font-semibold text-[#007979] hover:bg-teal-50 max-sm:w-9 sm:px-3 md:order-last"
            [attr.aria-label]="'Create group' | t"
            [title]="'Create group' | t"
            (click)="create()"
          >
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">add</mat-icon>
            <span class="max-sm:hidden">{{ 'Create group' | t }}</span>
          </button>
          <label class="relative min-w-0 flex-1 basis-56">
            <span class="sr-only">{{ 'Search groups' | t }}</span>
            <mat-icon aria-hidden="true" class="pointer-events-none absolute left-2.5 top-1/2 !h-5 !w-5 -translate-y-1/2 !text-[20px] text-slate-400">search</mat-icon>
            <input type="search" class="h-9 w-full rounded-full border-0 bg-white pl-9 pr-3 text-sm text-[#032D42] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-white/70"
              [placeholder]="'Search groups by name' | t" [ngModel]="search()" (ngModelChange)="onSearch($event)" />
          </label>
        </div>
      </header>

      <main class="mx-auto max-w-7xl px-2 py-4 sm:px-6 lg:px-8">
        <p class="mb-4 text-sm text-[#32505A]">
          {{ 'Groups are made by members: classmates, alumni, associations, churches, njangi, teams, study groups and trades. Official hubs are in' | t }}
          <a routerLink="/community/communities" class="font-semibold text-[#007979] hover:underline">{{ 'Communities' | t }}</a>.
        </p>
        @if (loading()) {
          <div class="flex justify-center py-16"><mat-spinner diameter="36" /></div>
        } @else if (search().trim()) {
          <h2 class="mb-2 text-sm font-semibold uppercase tracking-wide text-[#5C7780]">{{ 'Results' | t }}</h2>
          @if (searching()) {
            <div class="flex justify-center py-8"><mat-spinner diameter="28" /></div>
          } @else if (results().length) {
            <ul class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              @for (group of results(); track group.id) {
                <ng-container *ngTemplateOutlet="card; context: { $implicit: group }" />
              }
            </ul>
          } @else {
            <p class="rounded-2xl border border-[#D6E6E7] bg-white px-4 py-8 text-center text-sm text-slate-600">{{ 'No group starts with these words.' | t }}</p>
          }
        } @else {
          <h2 class="mb-2 text-sm font-semibold uppercase tracking-wide text-[#5C7780]">{{ 'My groups' | t }}</h2>
          @if (mine().length) {
            <ul class="mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              @for (group of mine(); track group.id) {
                <ng-container *ngTemplateOutlet="card; context: { $implicit: group }" />
              }
            </ul>
          } @else {
            <p class="mb-5 rounded-2xl border border-dashed border-[#9fd3d3] bg-white px-4 py-4 text-sm text-[#32505A]">
              {{ 'You are not in a group yet. Join one below, or create one for your class, association, church or team.' | t }}
            </p>
          }

          <h2 class="mb-2 text-sm font-semibold uppercase tracking-wide text-[#5C7780]">{{ 'Suggested for you' | t }}</h2>
          @if (suggested().length) {
            <ul class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              @for (group of suggested(); track group.id) {
                <ng-container *ngTemplateOutlet="card; context: { $implicit: group }" />
              }
            </ul>
          } @else {
            <p class="rounded-2xl border border-[#D6E6E7] bg-white px-4 py-8 text-center text-sm text-slate-600">
              {{ 'No groups in {country} yet. Create the first one.' | t: { country: countryLabel() } }}
            </p>
          }
        }
      </main>
    </div>

    <ng-template #card let-group>
      <li class="relative flex items-center gap-3 rounded-xl border border-[#D6E6E7] bg-white px-3 py-2.5 transition hover:border-[#9fd3d3] hover:shadow-sm">
        <span aria-hidden="true" class="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#E5F4F4] text-sm font-bold text-[#007979]">
          @if (group.photoUrl) { <img [src]="group.photoUrl" alt="" class="h-full w-full object-cover" loading="lazy" /> } @else { {{ initials(group.name) }} }
        </span>
        <div class="min-w-0 flex-1">
          <a class="block truncate text-[15px] font-semibold leading-snug text-[#032D42] after:absolute after:inset-0 after:rounded-xl after:content-['']" [routerLink]="['/community/groups', group.id]">{{ group.name }}</a>
          <p class="flex items-center gap-1 truncate text-xs text-slate-500">
            <mat-icon class="!h-3.5 !w-3.5 shrink-0 !text-[14px]" [class.text-amber-700]="group.visibility === 'private'"
              [attr.aria-label]="(group.visibility === 'private' ? 'Private' : 'Public') | t">{{ group.visibility === 'private' ? 'lock' : 'public' }}</mat-icon>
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
            @if (group.active && !group.hidden) {
              <button
                type="button"
                class="relative z-10 h-8 shrink-0 rounded-full bg-[#007979] px-3 text-xs font-semibold text-white hover:bg-[#006b6b] disabled:opacity-60"
                [disabled]="busy() === group.id"
                (click)="join(group)"
              >
                {{ (group.visibility === 'private' ? 'Ask to join' : 'Join') | t }}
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
export class MemberGroupsComponent implements OnInit {
  private readonly service = inject(CommunityGroupService);
  private readonly auth = inject(AuthService);
  private readonly countryService = inject(CountryService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  protected readonly loading = signal(true);
  protected readonly searching = signal(false);
  protected readonly busy = signal<string | null>(null);
  protected readonly search = signal('');
  protected readonly myGroups = signal<CommunityGroup[]>([]);
  protected readonly suggestions = signal<CommunityGroup[]>([]);
  protected readonly found = signal<CommunityGroup[]>([]);
  protected readonly statuses = signal(new Map<string, CommunityMemberStatus>());

  /** The member's country (profile), else the visitor's. */
  private readonly country = computed(() => this.auth.user()?.currentCountry || this.countryService.country() || '');
  protected readonly countryLabel = computed(() =>
    this.country() ? countryName(this.country(), this.i18n.language()) : this.i18n.t('your country'));

  protected readonly mine = computed(() =>
    [...this.myGroups()].sort((a, b) => a.name.localeCompare(b.name)));
  protected readonly suggested = computed(() =>
    sortSuggestedGroups(this.suggestions().filter((g) => !this.statuses().has(g.id)), this.auth.user()?.city ?? ''));
  /** Search: the member's own groups that match, then the open groups found. */
  protected readonly results = computed(() => {
    const own = this.myGroups().filter((g) => matchesCommunityGroup(g, this.search()));
    const ownIds = new Set(own.map((g) => g.id));
    return [...own, ...this.found().filter((g) => !ownIds.has(g.id))];
  });

  private searchTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(PageTitleService).setTitle(this.i18n.t('Groups'));
    inject(DestroyRef).onDestroy(() => clearTimeout(this.searchTimer));
  }

  ngOnInit(): void {
    void this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    try {
      const statuses = await this.service.myStatuses();
      const [mine, suggestions] = await Promise.all([
        statuses.size ? this.service.getMany([...statuses.keys()]) : Promise.resolve([]),
        this.service.suggestedGroups(this.country()),
      ]);
      const groups = mine.filter((g) => g.kind === 'group');
      const groupIds = new Set(groups.map((g) => g.id));
      this.statuses.set(new Map([...statuses].filter(([id]) => groupIds.has(id))));
      this.myGroups.set(groups);
      this.suggestions.set(suggestions);
    } catch {
      this.toast.error(this.i18n.t('We could not load the groups. Please try again.'));
    } finally {
      this.loading.set(false);
    }
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    clearTimeout(this.searchTimer);
    if (!value.trim()) return;
    this.searching.set(true);
    this.searchTimer = setTimeout(() => void this.runSearch(value), 350);
  }

  private async runSearch(value: string): Promise<void> {
    try {
      const found = await this.service.searchGroups(value);
      if (this.search() === value) this.found.set(found);
    } catch {
      this.found.set([]);
    } finally {
      if (this.search() === value) this.searching.set(false);
    }
  }

  protected statusOf(id: string): CommunityMemberStatus | 'none' {
    return this.statuses().get(id) ?? 'none';
  }

  protected initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  }

  protected place(group: CommunityGroup): string {
    const country = group.country ? countryName(group.country, this.i18n.language()) : '';
    return [group.city, country].filter(Boolean).join(', ');
  }

  protected async join(group: CommunityGroup): Promise<void> {
    this.busy.set(group.id);
    try {
      const status = await this.service.join(group.id);
      this.statuses.update((map) => new Map(map).set(group.id, status));
      const joined = status === 'member' ? { ...group, memberCount: group.memberCount + 1 } : group;
      this.myGroups.update((list) => [...list.filter((g) => g.id !== group.id), joined]);
      this.toast.success(status === 'member'
        ? this.i18n.t('You joined {name}.', { name: group.name })
        : this.i18n.t('Request sent. A moderator of {name} will answer it.', { name: group.name }));
    } catch (error) {
      const message = (error as { message?: string })?.message;
      this.toast.error(message ? this.i18n.t(message) : this.i18n.t('Something went wrong. Please try again.'));
    } finally {
      this.busy.set(null);
    }
  }

  protected create(): void {
    this.dialog.open<GroupEditorComponent, null, string>(GroupEditorComponent, { width: '560px', maxWidth: '95vw', data: null })
      .afterClosed().subscribe((id?: string) => {
        if (id) void this.router.navigate(['/community/groups', id]);
      });
  }
}
