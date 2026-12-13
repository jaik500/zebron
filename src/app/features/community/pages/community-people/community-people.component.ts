import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { NgClass, NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HotToastService } from '@ngxpert/hot-toast';
import { QueryDocumentSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { CommunityUser } from '../../models/community-user.model';
import { OPEN_TO_LABELS } from '../../models/professional-profile';
import { PeopleFilters } from '../../models/people-directory';
import { CommunityUserService } from '../../services/community-user.service';
import { CommunityFollowStore } from '../../store/community-follow.store';
import { ConnectButtonComponent } from '../../components/connect-button/connect-button.component';
import { ConnectionService } from '../../services/connection.service';
import { AuthService } from '../../../../core/services/auth.service';
import { CountryService } from '../../../../core/country/country.service';
import { ZEBRON_COUNTRIES } from '../../../../core/country/country';
import { countryName } from '../../../../core/country/world';
import { firebaseFunctions } from '../../../../core/services/firebase-config';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { PageTitleService } from '../../../../core/services/page-title.service';

/**
 * The people directory (/community/people, step 1c of
 * docs/PROFESSIONAL-NETWORK-PLAN.md): signed-in members find each other by
 * name, skill, city and country, the visitor's country first, with "open to
 * freelance work" and "open to jobs" filters, and suggestions (same city,
 * same skills). Search runs on communityProfiles/{uid}.directory, written by
 * Zebron's server (functions/src/people-directory.ts).
 */
const VIEW_KEY = 'zebron.peopleView';

/** The saved view (not on the server, where there is no storage). */
function readView(): 'grid' | 'list' {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
}

@Component({
  selector: 'app-community-people',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, NgClass, NgTemplateOutlet, RouterLink, ConnectButtonComponent, MatButtonModule, MatIconModule, MatMenuModule, MatProgressSpinnerModule, TranslatePipe],
  template: `
    <!-- pt-16: below Zebron's fixed top bar, which hid the breadcrumb and the title. -->
    <div class="min-h-screen bg-[#F7FAFA] pt-16">
      <!-- Compact teal header, like Zebron's other pages: breadcrumb (the h1),
           search, filters and the grid or list switch. Wraps on phones. -->
      <header class="bg-gradient-to-r from-[#007979] via-[#00706f] to-[#2a835f] text-white">
        <div class="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-2 py-2.5 sm:px-6 lg:px-8">
          <nav class="flex shrink-0 items-center gap-1 text-sm max-md:flex-1" aria-label="Breadcrumb">
            <a routerLink="/community" class="text-white/80 hover:text-white hover:underline">{{ 'RondConnect' | t }}</a>
            <mat-icon aria-hidden="true" class="!h-4 !w-4 shrink-0 !text-base !leading-none text-white/60">chevron_right</mat-icon>
            <h1 class="text-base font-semibold" aria-current="page">{{ 'People' | t }}</h1>
          </nav>

          <!-- Phones: search shows or hides the search bar; ⋮ holds the view and the country. -->
          <div class="flex shrink-0 items-center gap-1 md:hidden">
            <button type="button" (click)="toggleSearch()" [attr.aria-expanded]="searchOpen()" aria-controls="people-search"
              [attr.aria-label]="(searchOpen() ? 'Hide search' : 'Search') | t"
              class="inline-flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              [class.bg-white/20]="searchOpen()">
              <mat-icon aria-hidden="true">{{ searchOpen() ? 'search_off' : 'search' }}</mat-icon>
            </button>
            <button type="button" [matMenuTriggerFor]="phoneMenu" [attr.aria-label]="'More options' | t"
              class="inline-flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70">
              <mat-icon aria-hidden="true">more_vert</mat-icon>
            </button>
            <mat-menu #phoneMenu="matMenu" xPosition="before">
              <!-- Two dropdowns; clicks and keys stay inside so the menu stays open while choosing. -->
              <div class="flex w-64 flex-col gap-3 px-4 py-3" (click)="$event.stopPropagation()" (keydown)="$event.stopPropagation()">
                <label class="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-[#6B7D84]">
                  {{ 'View' | t }}
                  <span class="relative">
                    <select [ngModel]="view()" (ngModelChange)="setView($event)" name="phoneView"
                      class="h-10 w-full cursor-pointer appearance-none rounded-lg border border-[#B8D1D3] bg-white pl-3 pr-8 text-sm font-semibold normal-case tracking-normal text-[#032D42] focus:border-[#007979] focus:outline-none">
                      <option value="grid">{{ 'Cards' | t }}</option>
                      <option value="list">{{ 'List' | t }}</option>
                    </select>
                    <mat-icon aria-hidden="true" class="pointer-events-none absolute right-2 top-1/2 !h-5 !w-5 -translate-y-1/2 !text-[20px] !text-[#032D42]">expand_more</mat-icon>
                  </span>
                </label>
                <label class="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-[#6B7D84]">
                  {{ 'Country' | t }}
                  <span class="relative">
                    <select [ngModel]="country()" (ngModelChange)="chooseCountry($event)" name="phoneCountry"
                      class="h-10 w-full cursor-pointer appearance-none rounded-lg border border-[#B8D1D3] bg-white pl-3 pr-8 text-sm font-semibold normal-case tracking-normal text-[#032D42] focus:border-[#007979] focus:outline-none">
                      @for (option of countryOptions(); track option.code) {
                        <option [value]="option.code">{{ option.label }}</option>
                      }
                    </select>
                    <mat-icon aria-hidden="true" class="pointer-events-none absolute right-2 top-1/2 !h-5 !w-5 -translate-y-1/2 !text-[20px] !text-[#032D42]">expand_more</mat-icon>
                  </span>
                </label>
              </div>
            </mat-menu>
          </div>

          <form id="people-search" class="order-last flex w-full min-w-0 gap-2 md:order-none md:w-auto md:flex-1" role="search" (ngSubmit)="search()"
            [ngClass]="{ 'max-md:hidden': !searchOpen() }">
            <label class="relative min-w-0 flex-1">
              <span class="sr-only">{{ 'Search people' | t }}</span>
              <mat-icon aria-hidden="true" class="pointer-events-none absolute left-2.5 top-1/2 !h-5 !w-5 -translate-y-1/2 !text-[20px] !text-[#6B7D84]">search</mat-icon>
              <input #searchInput type="search" name="text" [(ngModel)]="text" autocomplete="off"
                class="h-9 w-full rounded-lg border-0 bg-white py-1.5 pl-9 pr-3 text-sm text-[#032D42] placeholder:text-[#6B7D84] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                [placeholder]="'Name, skill or city' | t" />
            </label>
            <button type="submit" class="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-[#032D42] max-md:hidden px-3 text-sm font-semibold text-white hover:bg-[#04425f] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              [attr.aria-label]="'Search' | t">
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">search</mat-icon>
              <span class="hidden sm:inline">{{ 'Search' | t }}</span>
            </button>
          </form>

          <div class="flex flex-wrap items-center gap-1.5 max-md:order-2 max-md:w-full">
            <label class="sr-only" for="people-country">{{ 'Country' | t }}</label>
            <span class="relative inline-flex items-center max-md:hidden">
              <mat-icon aria-hidden="true" class="pointer-events-none absolute left-2 !h-4 !w-4 !text-[16px] !text-white">public</mat-icon>
              <select id="people-country" name="country" [ngModel]="country()" (ngModelChange)="country.set($event); search()"
                class="h-8 cursor-pointer appearance-none rounded-full border border-white/50 bg-white/15 py-1 pl-7 pr-7 text-sm font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 [&>option]:text-[#032D42]">
                @for (option of countryOptions(); track option.code) {
                  <option [value]="option.code">{{ option.label }}</option>
                }
              </select>
              <mat-icon aria-hidden="true" class="pointer-events-none absolute right-1.5 !h-4 !w-4 !text-[16px] !text-white">expand_more</mat-icon>
            </span>
            @for (chip of openChips; track chip.key) {
              <button type="button" (click)="toggleOpen(chip.key)" [attr.aria-pressed]="isOpen(chip.key)"
                class="inline-flex h-8 items-center gap-1 rounded-full border px-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                [class]="isOpen(chip.key) ? 'border-white bg-white text-[#007979]' : 'border-white/50 bg-white/10 text-white hover:bg-white/20'">
                @if (isOpen(chip.key)) { <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">check</mat-icon> }
                {{ chip.label | t }}
              </button>
            }
          </div>

          <div class="ml-auto flex shrink-0 rounded-lg bg-white/15 p-0.5 max-md:hidden" role="group" [attr.aria-label]="'View' | t">
            <button type="button" (click)="setView('grid')" [attr.aria-pressed]="view() === 'grid'" [attr.aria-label]="'Cards' | t" [title]="'Cards' | t"
              class="inline-flex h-7 w-8 items-center justify-center rounded-md transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              [class]="view() === 'grid' ? 'bg-white text-[#007979]' : 'text-white hover:bg-white/20'">
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">grid_view</mat-icon>
            </button>
            <button type="button" (click)="setView('list')" [attr.aria-pressed]="view() === 'list'" [attr.aria-label]="'List' | t" [title]="'List' | t"
              class="inline-flex h-7 w-8 items-center justify-center rounded-md transition focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              [class]="view() === 'list' ? 'bg-white text-[#007979]' : 'text-white hover:bg-white/20'">
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">view_list</mat-icon>
            </button>
          </div>
        </div>
      </header>

      <!-- Phones: the lists run edge to edge (minimal side padding). -->
      <main class="mx-auto max-w-7xl px-0 py-4 sm:px-6 sm:py-6 lg:px-8">
        @if (showSuggestions()) {
          @for (group of suggestionGroups(); track group.title) {
            <section class="mb-8" [attr.aria-label]="group.title | t">
              <h2 class="mb-3 px-2 text-lg font-semibold text-[#032D42] sm:px-0">{{ group.title | t: group.params }}</h2>
              <div [class]="listClass()">
                @for (person of group.people; track person.id) {
                  <ng-container *ngTemplateOutlet="card; context: { $implicit: person }" />
                }
              </div>
            </section>
          }
        }

        <h2 class="mb-3 px-2 text-lg font-semibold text-[#032D42] sm:px-0">{{ resultsTitle() | t: resultsParams() }}</h2>

        @if (loading()) {
          <div class="flex min-h-[240px] items-center justify-center"><mat-spinner diameter="40" /></div>
        } @else if (error()) {
          <div class="rounded-2xl border border-red-100 bg-white px-6 py-10 text-center">
            <p class="text-[#032D42]">{{ 'We could not load the people directory. Please try again.' | t }}</p>
            <button mat-stroked-button type="button" class="mt-4" (click)="search()">{{ 'Try again' | t }}</button>
          </div>
        } @else if (results().length) {
          <div [class]="listClass()">
            @for (person of results(); track person.id) {
              <ng-container *ngTemplateOutlet="card; context: { $implicit: person }" />
            }
          </div>
          @if (next()) {
            <div class="mt-6 text-center">
              <button mat-stroked-button type="button" [disabled]="loadingMore()" (click)="loadMore()">
                {{ loadingMore() ? ('Loading…' | t) : ('Show more' | t) }}
              </button>
            </div>
          }
        } @else {
          <div class="rounded-2xl border border-[#D6E6E7] bg-white px-6 py-12 text-center">
            <mat-icon aria-hidden="true" class="!h-12 !w-12 !text-5xl !text-[#007979]">person_search</mat-icon>
            <p class="mt-3 font-semibold text-[#032D42]">{{ 'No one matches yet.' | t }}</p>
            <p class="mt-1 text-sm text-[#6B7D84]">
              @if (next()) {
                {{ 'No one on this page matches every word.' | t }}
                <button type="button" class="font-semibold text-[#007979] underline" (click)="loadMore()">{{ 'Look further' | t }}</button>
              } @else {
                {{ 'Try fewer words, another country, or every country.' | t }}
              }
            </p>
            @if (!next() && (shown().country || filtered())) {
              <div class="mt-5 flex flex-wrap justify-center gap-2">
                @if (shown().country) {
                  <button mat-flat-button type="button" class="!rounded-xl" (click)="everyCountry()">
                    <mat-icon>public</mat-icon>{{ 'Search every country' | t }}
                  </button>
                }
                @if (filtered()) {
                  <button mat-stroked-button type="button" class="!rounded-xl" (click)="clearFilters()">{{ 'Clear the search' | t }}</button>
                }
              </div>
            }
          </div>
        }

        <p class="mt-8 px-3 text-center text-sm text-[#6B7D84]">
          {{ 'Want to be found? Add your headline, skills and city to your profile.' | t }}
          <a routerLink="/community/profile/edit" class="font-semibold text-[#007979] underline">{{ 'Edit my profile' | t }}</a>
        </p>

        @if (isAdmin) {
          <p class="mt-4 text-center text-xs text-[#6B7D84]">
            {{ 'Administrators:' | t }}
            <button type="button" class="font-semibold text-[#007979] underline" [disabled]="rebuilding()" (click)="rebuild()">
              {{ rebuilding() ? ('Rebuilding…' | t) : ('Rebuild the directory' | t) }}
            </button>
          </p>
        }
      </main>
    </div>

    <ng-template #card let-person>
      @if (view() === 'list') {
        <article class="flex items-center gap-x-3 px-2 py-2.5 sm:gap-x-4 sm:px-4 sm:py-3">
          <a [routerLink]="['/community/users', person.id]" class="flex min-w-0 flex-1 items-center gap-3">
            <span class="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E5F4F4] text-sm font-semibold text-[#007979]">
              @if (person.photoUrl) {
                <img [src]="person.photoUrl" alt="" loading="lazy" decoding="async" class="h-full w-full object-cover" />
              } @else {
                {{ initials(person.displayName) }}
              }
            </span>
            <span class="min-w-0">
              <span class="block truncate font-semibold text-[#032D42] hover:text-[#007979]">{{ person.displayName }}</span>
              <span class="block truncate text-sm text-[#475D66]">{{ person.professional?.headline || ('Zebron member' | t) }}</span>
              @if (isAdmin && person.directory?.restricted) {<span class="mt-0.5 inline-block rounded-full bg-[#B26A00] px-2 py-0.5 text-[10px] font-semibold text-white">{{ 'Restricted Network' | t }}</span>}
            </span>
          </a>
          <span class="hidden w-40 shrink-0 truncate text-sm text-[#6B7D84] md:block">{{ place(person) }}</span>
          <span class="hidden w-56 shrink-0 truncate text-xs text-[#475D66] lg:block">{{ (person.professional?.skills ?? []).slice(0, 3).join(' · ') }}</span>
          <div class="flex shrink-0 gap-2">
            <app-connect-button look="row" [userId]="person.id" [name]="person.displayName" />
            <!-- Plain buttons so the icon sits in the middle (Material's button icon has side margins). -->
            <a routerLink="/community/chat" [queryParams]="{ to: person.id }"
              [attr.aria-label]="'Message {name}' | t: { name: person.displayName }" [title]="'Message' | t"
              class="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#B8D1D3] text-[#007979] hover:bg-[#E5F4F4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#007979]">
              <mat-icon aria-hidden="true" class="!m-0 !h-5 !w-5 !text-[20px]">chat</mat-icon>
            </a>
            <button type="button" [disabled]="toggling() === person.id" (click)="toggleFollow(person)"
              [attr.aria-label]="(isFollowing(person.id) ? 'Following' : 'Follow') | t" [title]="(isFollowing(person.id) ? 'Following' : 'Follow') | t"
              class="inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-xl bg-[#007979] px-2 text-sm font-semibold text-white hover:bg-[#006666] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#007979] focus-visible:ring-offset-1 disabled:opacity-60 sm:px-3">
              <mat-icon aria-hidden="true" class="!m-0 !h-5 !w-5 !text-[20px]">{{ isFollowing(person.id) ? 'how_to_reg' : 'person_add' }}</mat-icon>
              <span class="hidden sm:inline">{{ (isFollowing(person.id) ? 'Following' : 'Follow') | t }}</span>
            </button>
          </div>
        </article>
      } @else {
      <article class="flex flex-col rounded-2xl border border-[#D6E6E7] bg-white p-4 transition hover:border-[#B8D1D3] hover:shadow-sm">
        <a [routerLink]="['/community/users', person.id]" class="flex items-center gap-3">
          <span class="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E5F4F4] text-lg font-semibold text-[#007979]">
            @if (person.photoUrl) {
              <img [src]="person.photoUrl" alt="" loading="lazy" decoding="async" class="h-full w-full object-cover" />
            } @else {
              {{ initials(person.displayName) }}
            }
          </span>
          <span class="min-w-0">
            <span class="block truncate font-semibold text-[#032D42] hover:text-[#007979]">{{ person.displayName }}</span>
            @if (isAdmin && person.directory?.restricted) {<span class="mt-0.5 inline-block rounded-full bg-[#B26A00] px-2 py-0.5 text-[10px] font-semibold text-white">{{ 'Restricted Network' | t }}</span>}
            @if (person.professional?.headline) {
              <span class="line-clamp-2 block text-sm text-[#475D66]">{{ person.professional.headline }}</span>
            } @else {
              <span class="block text-sm text-[#8A9BA1]">{{ 'Zebron member' | t }}</span>
            }
          </span>
        </a>
        @if (place(person)) {
          <p class="mt-2 flex items-center gap-1 text-xs text-[#6B7D84]">
            <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-base">location_on</mat-icon>
            <span class="truncate">{{ place(person) }}</span>
          </p>
        }
        @if (person.professional?.skills?.length) {
          <ul class="mt-2 flex flex-wrap gap-1" [attr.aria-label]="'Skills' | t">
            @for (skill of person.professional.skills.slice(0, 4); track skill) {
              <li class="rounded-full bg-[#F1F6F6] px-2 py-0.5 text-xs text-[#475D66]">{{ skill }}</li>
            }
          </ul>
        }
        @if (person.directory?.freelance || person.directory?.jobs) {
          <p class="mt-2 flex flex-wrap gap-1">
            @if (person.directory?.freelance) {
              <span class="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">{{ openToLabels.freelance | t }}</span>
            }
            @if (person.directory?.jobs) {
              <span class="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-800">{{ openToLabels.jobs | t }}</span>
            }
          </p>
        }
        <div class="mt-auto pt-4">
          <app-connect-button look="card" [userId]="person.id" [name]="person.displayName" />
        </div>
        <div class="flex gap-2 pt-2">
          <a mat-stroked-button class="!min-w-0 !flex-1 !rounded-xl" routerLink="/community/chat" [queryParams]="{ to: person.id }"
            [attr.aria-label]="'Message {name}' | t: { name: person.displayName }">
            <mat-icon>chat</mat-icon>{{ 'Message' | t }}
          </a>
          <button mat-flat-button type="button" class="!min-w-0 !flex-1 !rounded-xl" [disabled]="toggling() === person.id" (click)="toggleFollow(person)">
            <mat-icon>{{ isFollowing(person.id) ? 'how_to_reg' : 'person_add' }}</mat-icon>
            {{ (isFollowing(person.id) ? 'Following' : 'Follow') | t }}
          </button>
        </div>
      </article>
      }
    </ng-template>
  `,
})
export class CommunityPeopleComponent implements OnInit {
  private readonly users = inject(CommunityUserService);
  private readonly follows = inject(CommunityFollowStore);
  /** Connect buttons read the member's connections and invitations (loaded once per visit). */
  private readonly connectionLists = inject(ConnectionService);
  private readonly auth = inject(AuthService);
  private readonly countryService = inject(CountryService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);
  private readonly pageTitle = inject(PageTitleService);

  protected readonly openToLabels = OPEN_TO_LABELS;
  protected readonly openChips = [
    { key: 'freelance' as const, label: OPEN_TO_LABELS.freelance },
    { key: 'jobs' as const, label: OPEN_TO_LABELS.jobs },
  ];

  protected text = '';
  protected readonly country = signal<string>(this.countryService.country());
  protected readonly open = signal<{ freelance: boolean; jobs: boolean }>({ freelance: false, jobs: false });
  /** The filters of the search on screen (results and its title). */
  protected readonly shown = signal<PeopleFilters>({ text: '', country: this.countryService.country(), freelance: false, jobs: false });

  /** Phones: the search bar shows only when opened (or while it holds words). */
  protected readonly searchOpen = signal(false);
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  /** Cards or a list, remembered on this device. */
  protected readonly view = signal<'grid' | 'list'>(readView());

  /** Grid: 4 cards a row from lg. List: rows in one white box. */
  protected readonly listClass = computed(() =>
    this.view() === 'list'
      ? 'divide-y divide-[#E3EEEF] overflow-hidden border-y border-[#D6E6E7] bg-white sm:rounded-2xl sm:border'
      : 'grid grid-cols-1 gap-2 px-1 sm:grid-cols-2 sm:gap-4 sm:px-0 md:grid-cols-3 lg:grid-cols-4',
  );

  protected readonly results = signal<CommunityUser[]>([]);
  protected readonly next = signal<QueryDocumentSnapshot | null>(null);
  protected readonly loading = signal(false);
  protected readonly loadingMore = signal(false);
  protected readonly error = signal(false);
  protected readonly toggling = signal<string | null>(null);
  protected readonly rebuilding = signal(false);

  private readonly me = signal<CommunityUser | null>(null);
  private readonly inCity = signal<CommunityUser[]>([]);
  private readonly sameSkills = signal<CommunityUser[]>([]);

  /** Countries that have listed members (directoryMeta/countries). */
  private readonly memberCountries = signal<Record<string, number>>({});

  /**
   * The country menu: your country, Zebron's countries, then every other
   * country with members (Canada once a Canadian member is listed), then
   * Every country.
   */
  protected readonly countryOptions = computed(() => {
    const language = this.i18n.language();
    const visitor = this.countryService.country();
    const first = [visitor, ...ZEBRON_COUNTRIES.map((country) => country.code as string).filter((code) => code !== visitor)];
    const collator = new Intl.Collator(language === 'fr' ? 'fr' : 'en');
    const others = Object.keys(this.memberCountries())
      .filter((code) => !first.includes(code))
      .map((code) => ({ code, label: countryName(code, language) }))
      .sort((a, b) => collator.compare(a.label, b.label));
    return [
      ...first.map((code) => ({ code, label: countryName(code, language) })),
      ...others,
      { code: '', label: this.i18n.t('Every country') },
    ];
  });

  protected readonly showSuggestions = computed(() => {
    const filters = this.shown();
    return !filters.text.trim() && !filters.freelance && !filters.jobs && this.suggestionGroups().length > 0;
  });

  protected readonly suggestionGroups = computed(() => {
    const groups: { title: string; params?: Record<string, string>; people: CommunityUser[] }[] = [];
    const city = this.me()?.city;
    if (city && this.inCity().length) groups.push({ title: 'People in {city}', params: { city }, people: this.inCity() });
    if (this.sameSkills().length) groups.push({ title: 'People with your skills', people: this.sameSkills() });
    return groups;
  });

  /** Words or an "open to" chip narrow the search on screen. */
  protected readonly filtered = computed(() => {
    const filters = this.shown();
    return !!filters.text.trim() || filters.freelance || filters.jobs;
  });

  protected readonly resultsTitle = computed(() => {
    const filters = this.shown();
    if (filters.text.trim()) return filters.country ? 'Results in {country}' : 'Results in every country';
    return filters.country ? 'People in {country}' : 'People in every country';
  });

  protected readonly resultsParams = computed(() => {
    return { country: countryName(this.shown().country, this.i18n.language()) };
  });

  /** Platform administrators see "Rebuild the directory" and the Restricted Network badge. */
  protected get isAdmin(): boolean {
    return this.auth.isAdmin;
  }

  ngOnInit(): void {
    this.pageTitle.setTitle('RondConnect');
    this.pageTitle.setDocumentTitle('People');
    void this.search();
    void this.loadSuggestions();
    void this.users.directoryCountries().then((counts) => this.memberCountries.set(counts));
  }

  /** Phones: show the search bar with the cursor in it, or hide it. */
  protected toggleSearch(): void {
    const open = !this.searchOpen();
    this.searchOpen.set(open);
    if (open) setTimeout(() => this.searchInput()?.nativeElement.focus());
  }

  protected chooseCountry(code: string): void {
    this.country.set(code);
    void this.search();
  }

  protected setView(view: 'grid' | 'list'): void {
    this.view.set(view);
    try {
      localStorage.setItem(VIEW_KEY, view);
    } catch {
      // Private mode or no storage: the choice lasts for this visit.
    }
  }

  protected isOpen(key: 'freelance' | 'jobs'): boolean {
    return this.open()[key];
  }

  protected toggleOpen(key: 'freelance' | 'jobs'): void {
    this.open.update((value) => ({ ...value, [key]: !value[key] }));
    void this.search();
  }

  async search(): Promise<void> {
    const filters: PeopleFilters = { text: this.text, country: this.country(), ...this.open() };
    this.shown.set(filters);
    this.loading.set(true);
    this.error.set(false);
    try {
      const page = await this.users.searchPeople(filters);
      this.results.set(this.withoutMe(page.people));
      this.next.set(page.next);
    } catch (error) {
      console.error('[People] Search failed:', error);
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }

  protected everyCountry(): void {
    this.country.set('');
    void this.search();
  }

  protected clearFilters(): void {
    this.text = '';
    this.open.set({ freelance: false, jobs: false });
    void this.search();
  }

  protected async loadMore(): Promise<void> {
    const after = this.next();
    if (!after || this.loadingMore()) return;
    this.loadingMore.set(true);
    try {
      const page = await this.users.searchPeople(this.shown(), after);
      const known = new Set(this.results().map((person) => person.id));
      this.results.update((people) => [...people, ...this.withoutMe(page.people).filter((person) => !known.has(person.id))]);
      this.next.set(page.next);
    } catch (error) {
      console.error('[People] Next page failed:', error);
      this.toast.error(this.i18n.t('We could not load the people directory. Please try again.'));
    } finally {
      this.loadingMore.set(false);
    }
  }

  private async loadSuggestions(): Promise<void> {
    const uid = this.myId();
    if (!uid) return;
    try {
      void this.connectionLists.loadPending().catch((error) => console.error('[People] Invitations failed:', error));
      if (!this.connectionLists.connectionsLoaded()) void this.connectionLists.loadConnections().catch((error) => console.error('[People] Connections failed:', error));
      const [me] = await Promise.all([this.users.getUserById(uid), this.follows.loadFollowing(uid)]);
      this.me.set(me);
      if (!me) return;
      const [inCity, sameSkills] = await Promise.all([
        me.city ? this.users.peopleInCity(me.city, 9) : Promise.resolve([]),
        this.users.peopleWithSkills(me.professional?.skills ?? [], 9),
      ]);
      this.inCity.set(this.withoutMe(inCity).slice(0, 8));
      const shownInCity = new Set(this.inCity().map((person) => person.id));
      this.sameSkills.set(this.withoutMe(sameSkills).filter((person) => !shownInCity.has(person.id)).slice(0, 8));
    } catch (error) {
      // Suggestions are a bonus: the directory works without them.
      console.error('[People] Suggestions failed:', error);
    }
  }

  protected isFollowing(userId: string): boolean {
    return this.follows.following().some((follow) => follow.followingId === userId);
  }

  protected async toggleFollow(person: CommunityUser): Promise<void> {
    const uid = this.myId();
    if (!uid || this.toggling()) return;
    this.toggling.set(person.id);
    try {
      const following = await this.follows.toggleFollow(uid, person.id);
      this.toast.success(this.i18n.t(following ? 'You are now following {name}.' : 'You unfollowed {name}.', { name: person.displayName }));
    } catch (error) {
      console.error('[People] Follow failed:', error);
      this.toast.error(this.i18n.t('Unable to update the follow status. Please try again.'));
    } finally {
      this.toggling.set(null);
    }
  }

  protected async rebuild(): Promise<void> {
    if (this.rebuilding()) return;
    this.rebuilding.set(true);
    try {
      const result = await httpsCallable<void, { read: number; changed: number }>(firebaseFunctions, 'rebuildPeopleDirectory', {
        timeout: 540_000,
      })();
      this.toast.success(this.i18n.t('Directory rebuilt: {read} profiles read, {changed} updated.', result.data));
      await this.search();
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      this.toast.error(message || this.i18n.t('Something went wrong. Please try again.'));
    } finally {
      this.rebuilding.set(false);
    }
  }

  protected place(person: CommunityUser): string {
    if (person.professional?.hideLocation) return '';
    return [person.city, person.currentCountry].filter(Boolean).join(', ');
  }

  protected initials(name: string): string {
    const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    return parts.length === 1 ? parts[0].slice(0, 2).toUpperCase() : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  private withoutMe(people: CommunityUser[]): CommunityUser[] {
    const uid = this.myId();
    return people.filter((person) => person.id !== uid);
  }

  private myId(): string | null {
    return this.auth.user()?.id ?? this.auth.firebaseUser()?.uid ?? null;
  }
}
