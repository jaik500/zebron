import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { NgClass } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { AuthService } from '../../../core/services/auth.service';
import { LoggerService } from '../../../core/services/logger.service';
import { useLearningHeaderTitle } from '../../test-center/learner-route';

import {
  CertificationDefinition,
  CertificationEnrollment,
  CertificationService,
  certificationStage,
  CertificationStage,
  stepKey,
  certificationsInSiteLanguage,
} from '../certification.service';
import { CourseService } from '../course.service';
import { CourseHeaderComponent } from '../components/course-header.component';
import { COURSE_COVERS, courseContextFromRoute } from '../course.model';
import { CourseAccessService } from '../course-access.service';
import { PartnerAccessService } from '../../../core/services/partner-access.service';

const STAGE: Record<CertificationStage, { label: string; classes: string; icon: string }> = {
  'not-enrolled': { label: 'Not started', classes: 'bg-slate-100 text-slate-700', icon: 'flag' },
  'in-progress': { label: 'In progress', classes: 'bg-amber-100 text-amber-800', icon: 'pending' },
  'exam-ready': { label: 'Exam ready', classes: 'bg-sky-100 text-sky-800', icon: 'assignment' },
  waiting: { label: 'Waiting period', classes: 'bg-rose-100 text-rose-800', icon: 'schedule' },
  certified: { label: 'Certified', classes: 'bg-emerald-100 text-emerald-800', icon: 'verified' },
  expired: { label: 'Expired: renew', classes: 'bg-rose-100 text-rose-800', icon: 'update' },
  prepared: { label: 'Ready for the real exam', classes: 'bg-emerald-100 text-emerald-800', icon: 'task_alt' },
};

/** Exam prep wording for the stages that read differently. */
const PREP_STAGE: Partial<Record<CertificationStage, { label: string; classes: string; icon: string }>> = {
  'exam-ready': { label: 'Practice exam open', classes: 'bg-sky-100 text-sky-800', icon: 'quiz' },
};

type CertificationCategory = 'organization' | 'zebron' | 'external';

interface CertificationGroup {
  kind: CertificationCategory;
  icon: string;
  title: string;
  note: string;
  rows: CertificationRow[];
}

interface CertificationRow {
  definition: CertificationDefinition;
  enrollment: CertificationEnrollment | null;
  passed: Set<number>;
  done: number;
}

/** Lower case, accents removed, single spaces: so "securite" finds "Sécurité". */
function normalize(value: string): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Certifications tab: every certification with its ordered courses and
 * the learner's standing. Opens the certification page.
 */
@Component({
  selector: 'app-certification-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass, RouterLink, MatIconModule, MatMenuModule, TranslatePipe, CourseHeaderComponent],
  template: `
    <main class="mt-16 min-h-screen overflow-x-clip bg-slate-50">
      <app-course-header
        [basePath]="context.basePath"
        [crumbs]="[{ label: 'Learning', link: context.basePath }, { label: 'Certifications' }]"
        [activeTab]="'certifications'"
        [canManage]="canManage()"
        [showSearch]="true"
        [query]="query()"
        (queryChange)="query.set($event)"
        searchLabel="Search certifications"
        searchPlaceholder="Name, vendor, exam code or course..."
        [menuActions]="viewActions()"
        menuActionsLabel="View"
        menuActionsIcon="view_quilt"
        (menuAction)="setView($any($event))"
      />

      <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div class="mb-5 max-w-3xl">
          <h1 class="text-lg font-semibold text-slate-900">{{ 'Certifications' | t }}</h1>
          <p class="mt-1 text-sm text-slate-600">
            {{ 'Complete the courses in order, then pass the final exam. Courses cannot be skipped.' | t }}
          </p>
        </div>

        <!-- Organization admins: which Zebron certifications members see -->
        @if (canChooseCategories() && settings(); as current) {
          <section class="mb-5 rounded-2xl border border-slate-200 bg-white p-4" aria-labelledby="cert-settings-title">
            <h2 id="cert-settings-title" class="text-sm font-semibold text-slate-900">{{ 'Certifications your members see' | t }}</h2>
            <p class="mt-0.5 text-xs text-slate-500">{{ "Your organization\u0027s own certifications are always shown. Switch on Zebron\u0027s catalogues to offer them too." | t }}</p>
            <div class="mt-3 flex flex-wrap gap-x-6 gap-y-2">
              <label class="inline-flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" class="h-4 w-4 accent-brand" [checked]="current.zebron" [disabled]="savingSettings()" (change)="saveSettings({ zebron: $any($event.target).checked, external: current.external })" />
                {{ 'Zebron Certifications' | t }}
              </label>
              <label class="inline-flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" class="h-4 w-4 accent-brand" [checked]="current.external" [disabled]="savingSettings()" (change)="saveSettings({ zebron: current.zebron, external: $any($event.target).checked })" />
                {{ 'External Professional Certifications' | t }}
              </label>
            </div>
            @if (settingsError()) {
              <p class="mt-2 text-xs text-rose-700" role="alert">{{ settingsError()! | t }}</p>
            }
          </section>
        }

        <!-- Categories (left) and the cards / list switch (right) -->
        <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
        @if (groups().length > 1) {
        <div class="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1" role="tablist" [attr.aria-label]="'Certification categories' | t">
          @for (group of groups(); track group.kind) {
            <button
              type="button"
              role="tab"
              [id]="'cert-tab-' + group.kind"
              [attr.aria-selected]="category() === group.kind"
              [attr.aria-controls]="'cert-panel-' + group.kind"
              (click)="selectCategory(group.kind)"
              class="inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition"
              [ngClass]="category() === group.kind ? 'bg-brand text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'"
            >
              <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">{{ group.icon }}</mat-icon>
              {{ group.title | t }}
              <span class="rounded-full px-1.5 text-xs" [ngClass]="category() === group.kind ? 'bg-always-white/20' : 'bg-slate-100 text-slate-600'">{{ group.rows.length }}</span>
            </button>
          }
        </div>
        } @else {
          <span></span>
        }

        <!-- People who manage certifications: the retired ones, to bring back or delete -->
        @if (retiredRows().length) {
          <button
            type="button"
            (click)="showRetired.set(!showRetired())"
            [attr.aria-pressed]="showRetired()"
            class="ml-auto inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold transition"
            [ngClass]="showRetired() ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'"
          >
            <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">inventory_2</mat-icon>
            {{ 'Retired ({0})' | t: [retiredRows().length] }}
          </button>
        }

        <!-- Phones: Cards / List are in the header's ⋮ menu instead. -->
        <div class="ml-auto inline-flex rounded-xl border border-slate-200 bg-white p-1 max-md:hidden" role="group" [attr.aria-label]="'Layout' | t">
          <button
            type="button"
            (click)="setView('cards')"
            [attr.aria-pressed]="view() === 'cards'"
            class="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition"
            [ngClass]="view() === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'"
            [title]="'Cards' | t"
          >
            <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">grid_view</mat-icon>
            <span class="max-sm:sr-only">{{ 'Cards' | t }}</span>
          </button>
          <button
            type="button"
            (click)="setView('list')"
            [attr.aria-pressed]="view() === 'list'"
            class="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition"
            [ngClass]="view() === 'list' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'"
            [title]="'List' | t"
          >
            <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">view_list</mat-icon>
            <span class="max-sm:sr-only">{{ 'List' | t }}</span>
          </button>
        </div>
        </div>

        @if (certMessage(); as note) {
          <p class="mb-4 rounded-xl p-3 text-sm" [ngClass]="note.error ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-800'" role="status">{{ note.text | t: note.params }}</p>
        }

        @if (showRetired() && retiredRows().length) {
          <section class="mb-5 rounded-2xl border border-amber-200 bg-amber-50/50 p-3" aria-labelledby="retired-title">
            <h2 id="retired-title" class="px-1 text-sm font-semibold text-amber-900">{{ 'Retired certifications' | t }}</h2>
            <p class="px-1 text-xs text-amber-900/80">{{ 'Hidden from learners. Nobody can enroll or take the exam; credentials already earned still verify.' | t }}</p>
            <ul class="mt-2 flex flex-col gap-2">
              @for (row of retiredRows(); track row.definition.key) {
                <li class="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-white p-3">
                  <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white" [style.background]="cover(row.definition)" aria-hidden="true"><mat-icon>military_tech</mat-icon></span>
                  <span class="min-w-0 flex-1 break-words text-sm font-semibold text-slate-900">{{ row.definition.credentialName }}</span>
                  <button type="button" (click)="restore(row.definition)" [disabled]="certWorking()" class="inline-flex h-9 items-center gap-1 rounded-lg border border-brand px-3 text-sm font-semibold text-brand hover:bg-teal-50 disabled:opacity-50">
                    <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">unarchive</mat-icon>
                    {{ 'Bring back' | t }}
                  </button>
                  <button type="button" (click)="askCert('delete', row.definition)" [disabled]="certWorking()" class="inline-flex h-9 items-center gap-1 rounded-lg border border-rose-200 px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50">
                    <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">delete_forever</mat-icon>
                    {{ 'Delete' | t }}
                  </button>
                </li>
              }
            </ul>
          </section>
        }

        @if (loading() || (context.organizationId && settings() === null)) {
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2" aria-hidden="true">
            @for (item of [1, 2]; track item) {
              <div class="h-64 animate-pulse rounded-2xl bg-slate-200/70"></div>
            }
          </div>
        } @else if (error()) {
          <p class="rounded-xl bg-rose-50 p-4 text-sm text-rose-700" role="alert">{{ error()! | t }}</p>
        } @else if (!current().rows.length && searching()) {
          <div class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <mat-icon class="!h-10 !w-10 !text-[40px] text-slate-400" aria-hidden="true">search_off</mat-icon>
            <p class="mt-2 text-sm text-slate-600">{{ 'No certifications in this category match your search.' | t }}</p>
            @if (otherGroup(); as other) {
              @if (other.rows.length) {
                <button type="button" (click)="selectCategory(other.kind)" class="mt-2 text-sm font-semibold text-brand underline">
                  {{ 'Show {0} in {1}' | t: [other.rows.length, (other.title | t)] }}
                </button>
              }
            }
            <button type="button" (click)="query.set('')" class="ml-3 mt-2 text-sm font-semibold text-brand underline">{{ 'Clear search' | t }}</button>
          </div>
        } @else if (!current().rows.length) {
          <div class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <mat-icon class="!h-10 !w-10 !text-[40px] text-slate-400" aria-hidden="true">military_tech</mat-icon>
            <p class="mt-2 text-sm text-slate-600">
              {{ (current().kind === 'organization' ? 'Your organization has no certifications yet.' : 'No certifications in this category yet.') | t }}
            </p>
          </div>
        } @else {
          @if (current(); as group) {
          <section [id]="'cert-panel-' + group.kind" role="tabpanel" [attr.aria-labelledby]="'cert-tab-' + group.kind">
            <p class="mb-4 max-w-3xl text-sm text-slate-600">{{ group.note | t }}</p>
          @if (view() === 'list') {
            <!-- List view: one row per certification -->
            <ul class="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              @for (row of group.rows; track row.definition.key) {
                <li>
                  <a
                    [routerLink]="[context.basePath, 'certifications', row.definition.key]"
                    class="group flex items-center gap-3 px-4 py-3 transition hover:bg-slate-50 focus:outline-none focus-visible:bg-slate-50"
                  >
                    <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white" [style.background]="cover(row.definition)" aria-hidden="true">
                      <mat-icon>military_tech</mat-icon>
                    </span>
                    <span class="min-w-0 flex-1">
                      <span class="block truncate text-sm font-semibold text-slate-900 group-hover:text-brand">{{ row.definition.credentialName }}</span>
                      <span class="block truncate text-xs text-slate-500">
                        @if (row.definition.vendor; as vendor) {
                          {{ vendor.name }} · {{ 'Exam preparation' | t }}
                        } @else {
                          {{ row.definition.providerName }}
                        }
                        · {{ '{0} of {1} courses' | t: [row.done, row.definition.courses.length] }}
                      </span>
                    </span>
                    <!-- Course progress bar (wider screens) -->
                    <span class="hidden w-28 shrink-0 sm:block" aria-hidden="true">
                      <span class="block h-1.5 overflow-hidden rounded-full bg-slate-200">
                        <span
                          class="block h-full rounded-full bg-emerald-500"
                          [style.width.%]="row.definition.courses.length ? (row.done / row.definition.courses.length) * 100 : 0"
                        ></span>
                      </span>
                    </span>
                    <span class="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold" [ngClass]="stage(row).classes">
                      <mat-icon class="!h-3.5 !w-3.5 !text-[14px] !leading-none" aria-hidden="true">{{ stage(row).icon }}</mat-icon>
                      <span class="max-sm:sr-only">{{ stage(row).label | t }}</span>
                    </span>
                    @if (canRetire(row.definition)) {
                      <button
                        type="button"
                        class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                        [matMenuTriggerFor]="certMenu"
                        [matMenuTriggerData]="{ definition: row.definition }"
                        (click)="$event.preventDefault(); $event.stopPropagation()"
                        [attr.aria-label]="'Actions for {0}' | t: [row.definition.credentialName]"
                      >
                        <mat-icon aria-hidden="true">more_vert</mat-icon>
                      </button>
                    }
                    <mat-icon class="shrink-0 text-slate-400" aria-hidden="true">chevron_right</mat-icon>
                  </a>
                </li>
              }
            </ul>
          } @else {
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            @for (row of group.rows; track row.definition.key) {
              <a
                [routerLink]="[context.basePath, 'certifications', row.definition.key]"
                class="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-brand/50"
              >
                <div class="pb-3 pl-3 pr-5 pt-1.5 text-white" [style.background]="cover(row.definition)">
                  <!-- Badge, provider and status on one line; the title below lines up with the provider (badge 2.25rem + gap 0.5rem). -->
                  <div class="flex min-w-0 items-center gap-2">
                    <mat-icon class="!h-9 !w-9 shrink-0 !text-[36px] !leading-none" aria-hidden="true">military_tech</mat-icon>
                    <p class="min-w-0 flex-1 truncate text-xs font-bold uppercase tracking-wide text-white/80">
                      @if (row.definition.vendor; as vendor) {
                        {{ vendor.name }} · {{ 'Exam preparation' | t }}
                      } @else {
                        {{ row.definition.providerName }}
                      }
                    </p>
                    <span class="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold" [ngClass]="stage(row).classes">
                      <mat-icon class="!h-3.5 !w-3.5 !text-[14px] !leading-none" aria-hidden="true">{{ stage(row).icon }}</mat-icon>
                      {{ stage(row).label | t }}
                    </span>
                    @if (canRetire(row.definition)) {
                      <button
                        type="button"
                        class="-mr-3 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/90 hover:bg-always-white/15"
                        [matMenuTriggerFor]="certMenu"
                        [matMenuTriggerData]="{ definition: row.definition }"
                        (click)="$event.preventDefault(); $event.stopPropagation()"
                        [attr.aria-label]="'Actions for {0}' | t: [row.definition.credentialName]"
                      >
                        <mat-icon aria-hidden="true">more_vert</mat-icon>
                      </button>
                    }
                  </div>
                  <h2 class="-mt-1.5 break-words pl-11 text-lg font-bold leading-snug [overflow-wrap:anywhere]">{{ row.definition.credentialName }}</h2>
                </div>

                <div class="flex min-w-0 flex-1 flex-col gap-3 p-5">
                  @if (row.definition.summary) {
                    <p class="text-sm text-slate-600">{{ row.definition.summary }}</p>
                  }
                  @if (row.definition.preparesFor.length && row.definition.kind !== 'exam-prep') {
                    <p class="text-xs text-slate-500">
                      <span class="font-semibold text-slate-700">{{ 'Prepares you for' | t }}:</span> {{ row.definition.preparesFor.join(', ') }}
                    </p>
                  }

                  <!-- Steps at a glance -->
                  <div class="flex flex-wrap items-center gap-1" [attr.aria-label]="'{0} of {1} courses completed' | t: [row.done, row.definition.courses.length]">
                    @for (course of row.definition.courses; track $index; let step = $index) {
                      <span
                        class="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold"
                        [ngClass]="row.passed.has(step) ? 'bg-emerald-500 text-white' : step === row.done ? 'bg-amber-400 text-white' : 'bg-slate-200 text-slate-500'"
                        [title]="course.title"
                      >{{ step + 1 }}</span>
                    }
                    <mat-icon class="!h-5 !w-5 !text-[20px]" [ngClass]="row.done === row.definition.courses.length ? 'text-brand' : 'text-slate-300'" aria-hidden="true">
                      {{ row.done === row.definition.courses.length ? 'assignment_turned_in' : 'lock' }}
                    </mat-icon>
                  </div>

                  <p class="mt-auto text-xs text-slate-500">
                    {{ '{0} courses' | t: [row.definition.courses.length] }} ·
                    @if (row.definition.kind === 'exam-prep') {
                      {{ '{0} objectives covered' | t: [row.definition.objectives.length] }} ·
                      {{ 'Practice exam: {0} questions' | t: [row.definition.exam.questionCount] }} ·
                      {{ 'Real exam taken with {0}' | t: [row.definition.vendor?.name ?? ''] }}
                    } @else {
                      {{ 'Exam: {0}% to pass' | t: [row.definition.exam.passMark] }} ·
                      {{ 'Valid {0} years' | t: [row.definition.validityYears] }}
                      @if (row.enrollment?.credential?.expiresAt; as expires) {
                        · <span class="font-semibold text-slate-700">{{ 'Valid until {0}' | t: [dateLabel(expires)] }}</span>
                      }
                    }
                  </p>
                </div>
              </a>
            }
          </div>
          }
          </section>
          }
        }
      </div>
    </main>

    <!-- Actions for one certification (people who manage it) -->
    <mat-menu #certMenu="matMenu" xPosition="before">
      <ng-template matMenuContent let-definition="definition">
        <button mat-menu-item type="button" (click)="askCert('retire', definition)">
          <mat-icon aria-hidden="true">inventory_2</mat-icon>
          <span>{{ 'Retire certification' | t }}</span>
        </button>
        <button mat-menu-item type="button" (click)="askCert('delete', definition)" class="!text-rose-700">
          <mat-icon class="!text-rose-700" aria-hidden="true">delete_forever</mat-icon>
          <span>{{ 'Delete certification' | t }}</span>
        </button>
      </ng-template>
    </mat-menu>

    <!-- Retire / delete a certification -->
    @if (certAction(); as action) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" (click)="closeCert()">
        <section
          class="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="cert-action-title"
          aria-describedby="cert-action-text"
          (click)="$event.stopPropagation()"
          (keydown.escape)="closeCert()"
        >
          <div class="flex items-start gap-3">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" [ngClass]="action.kind === 'retire' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-600'" aria-hidden="true">
              <mat-icon>{{ action.kind === 'retire' ? 'inventory_2' : 'delete_forever' }}</mat-icon>
            </span>
            <div class="min-w-0">
              <h2 id="cert-action-title" class="text-lg font-semibold text-slate-900">{{ (action.kind === 'retire' ? 'Retire this certification?' : 'Delete this certification?') | t }}</h2>
              <p id="cert-action-text" class="mt-1 break-words text-sm text-slate-600">
                @if (action.kind === 'retire') {
                  {{ '"{0}" will be hidden from learners. Nobody can enroll or take the exam, including people part way through. Credentials already earned still verify. You can bring it back from Retired.' | t: [action.definition.credentialName] }}
                } @else {
                  {{ '"{0}" will be deleted. This cannot be undone. Credentials already earned still verify, but people part way through lose it from their list. Its courses are not deleted.' | t: [action.definition.credentialName] }}
                }
              </p>
            </div>
          </div>
          @if (action.kind === 'delete') {
            <label class="mt-3 block text-sm text-slate-700" for="cert-confirm">{{ 'Type the certification name to confirm' | t }}</label>
            <input
              id="cert-confirm"
              type="text"
              autocomplete="off"
              class="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-rose-400 focus:outline-none"
              [placeholder]="action.definition.credentialName"
              [value]="certConfirmText()"
              (input)="certConfirmText.set($any($event.target).value)"
            />
          }
          <div class="mt-5 flex justify-end gap-2">
            <button type="button" (click)="closeCert()" [disabled]="certWorking()" class="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              {{ 'Cancel' | t }}
            </button>
            @if (action.kind === 'retire') {
              <button type="button" (click)="runCert()" [disabled]="certWorking()" class="h-10 rounded-lg bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50">
                {{ 'Retire certification' | t }}
              </button>
            } @else {
              <button type="button" (click)="runCert()" [disabled]="certWorking() || !certNameTyped()" class="h-10 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50">
                {{ 'Delete certification' | t }}
              </button>
            }
          </div>
        </section>
      </div>
    }
  `,
})
export class CertificationListComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly service = inject(CertificationService);
  private readonly logger = inject(LoggerService);
  private readonly i18n = inject(I18nService);
  private readonly access = inject(CourseAccessService);

  protected readonly context = courseContextFromRoute(this.route);
  protected readonly canManage = computed(() => this.access.canManage(this.context));

  // ---------- Cards / list layout (remembered in this browser) ----------
  private static readonly VIEW_KEY = 'zebron:certifications-view';
  protected readonly view = signal<'cards' | 'list'>(CertificationListComponent.readView());

  private static readView(): 'cards' | 'list' {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(CertificationListComponent.VIEW_KEY) === 'list' ? 'list' : 'cards';
    } catch {
      return 'cards';
    }
  }

  /** Cards / List in the header's ⋮ menu on phones. */
  protected readonly viewActions = computed(() => [
    { key: 'cards', label: 'Cards', icon: 'grid_view', active: this.view() === 'cards' },
    { key: 'list', label: 'List', icon: 'view_list', active: this.view() === 'list' },
  ]);

  protected setView(view: 'cards' | 'list'): void {
    this.view.set(view);
    try {
      localStorage.setItem(CertificationListComponent.VIEW_KEY, view);
    } catch {
      // Storage unavailable (private mode, server rendering): the choice lasts for this visit.
    }
  }

  private readonly definitions = signal<CertificationDefinition[]>([]);
  private readonly enrollments = signal<Map<string, CertificationEnrollment>>(new Map());
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  private readonly headerTitle = useLearningHeaderTitle(this.route);

  protected readonly rows = computed(() =>
    certificationsInSiteLanguage(this.definitions(), this.i18n.language()).filter((definition) => definition.status !== 'archived').map((definition) => {
      const enrollment = this.enrollments().get(definition.key) ?? null;
      const passed = new Set<number>();
      for (const [index, course] of definition.courses.entries()) {
        if (enrollment?.stepPasses[stepKey(course)]) {
          passed.add(index);
        } else {
          break;
        }
      }
      return { definition, enrollment, passed, done: passed.size };
    }),
  );

  // ---------- Search ----------
  protected readonly query = signal('');
  protected readonly searching = computed(() => !!this.query().trim());

  /** Rows matching every word of the search, in any order; the tab counts follow it. */
  private readonly matchingRows = computed(() => {
    const words = normalize(this.query()).split(' ').filter(Boolean);
    if (!words.length) {
      return this.rows();
    }
    return this.rows().filter((row) => {
      const definition = row.definition;
      const haystack = normalize(
        [
          definition.credentialName,
          definition.title,
          definition.summary,
          definition.providerName,
          definition.vendor?.name ?? '',
          definition.vendor?.exam ?? '',
          definition.vendor?.code ?? '',
          ...definition.preparesFor,
          ...definition.courses.map((course) => course.title),
          this.stage(row).label,
        ].join(' '),
      );
      return words.every((word) => haystack.includes(word));
    });
  });

  /**
   * Categories. On organization pages: the organization's own
   * certifications, plus Zebron and external ones only when an
   * organization admin switched them on. On Zebron's pages: Zebron and
   * external.
   */
  protected readonly groups = computed(() => {
    const rows = this.matchingRows();
    const organizationId = this.context.organizationId;
    const settings = this.settings();
    const groups: CertificationGroup[] = [];

    if (organizationId) {
      groups.push({
        kind: 'organization',
        icon: 'corporate_fare',
        title: 'Your organization',
        note: 'Certifications created by your organization: complete the courses in order, then pass the certification exam.',
        rows: rows.filter((row) => row.definition.organizationId !== null),
      });
    }
    if (!organizationId || settings?.zebron) {
      groups.push({
        kind: 'zebron',
        icon: 'military_tech',
        title: 'Zebron Certifications',
        note: 'Earned on Zebron: complete the courses in order, then pass the certification exam on Zebron to receive a Zebron credential anyone can verify.',
        rows: rows.filter((row) => row.definition.organizationId === null && row.definition.kind !== 'exam-prep'),
      });
    }
    if (!organizationId || settings?.external) {
      groups.push({
        kind: 'external',
        icon: 'workspace_premium',
        title: 'External Professional Certifications',
        note: 'Industry certifications awarded by their vendors, such as CompTIA and ServiceNow. Zebron prepares you with the same ordered courses, a map of every exam objective and a full practice exam; you book and take the real exam with the vendor.',
        rows: rows.filter((row) => row.definition.organizationId === null && row.definition.kind === 'exam-prep'),
      });
    }
    return groups;
  });

  /** The selected category (?category=zebron|external), remembered in the URL. */
  private readonly requestedCategory = signal<CertificationCategory | null>(
    (['organization', 'zebron', 'external'] as const).find((kind) => kind === this.route.snapshot.queryParamMap.get('category')) ?? null,
  );
  /** The requested category when it is shown, otherwise the first one. */
  protected readonly category = computed<CertificationCategory>(() => {
    const kinds = this.groups().map((group) => group.kind);
    const requested = this.requestedCategory();
    return requested && kinds.includes(requested) ? requested : kinds[0] ?? 'zebron';
  });
  protected readonly current = computed(
    () => this.groups().find((group) => group.kind === this.category()) ?? { kind: this.category(), icon: '', title: '', note: '', rows: [] },
  );
  protected readonly otherGroup = computed(
    () => this.groups().find((group) => group.kind !== this.category() && group.rows.length > 0) ?? null,
  );

  protected selectCategory(kind: CertificationCategory): void {
    this.requestedCategory.set(kind);
    const first = this.groups()[0]?.kind;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { category: kind === first ? null : kind },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  // ---------- Organization settings: Zebron and external certifications ----------
  private readonly courseService = inject(CourseService);
  private readonly partnerAccess = inject(PartnerAccessService);
  /** null on Zebron's pages, or until loaded. */
  protected readonly settings = signal<{ zebron: boolean; external: boolean } | null>(null);
  protected readonly savingSettings = signal(false);
  protected readonly settingsError = signal<string | null>(null);
  protected readonly canChooseCategories = computed(() => !!this.context.organizationId && this.partnerAccess.isAdmin());

  private loadSettings(): void {
    const organizationId = this.context.organizationId;
    if (!organizationId) return;
    this.courseService
      .getCertificationSettings(organizationId)
      .then((settings) => this.settings.set(settings))
      .catch(() => this.settings.set({ zebron: false, external: false }));
  }

  protected async saveSettings(next: { zebron: boolean; external: boolean }): Promise<void> {
    const organizationId = this.context.organizationId;
    const user = this.auth.firebaseUser();
    if (!organizationId || !user) return;

    const previous = this.settings();
    this.settings.set(next);
    this.savingSettings.set(true);
    this.settingsError.set(null);
    try {
      await this.courseService.setCertificationSettings(organizationId, next, user.uid);
    } catch (error) {
      this.settings.set(previous);
      this.logger.error('CertificationListComponent', 'Could not save the certification settings.', error);
      this.settingsError.set('The change could not be saved. Try again.');
    } finally {
      this.savingSettings.set(false);
    }
  }

  // ---------- Retire / delete (platform administrators for Zebron's, managers and above for an organization's) ----------
  /** Managers here: they also see retired certifications (loaded with every status). */
  protected readonly canPublishHere = computed(() => this.access.canPublish(this.context));
  protected readonly showRetired = signal(false);
  protected readonly certAction = signal<{ kind: 'retire' | 'delete'; definition: CertificationDefinition } | null>(null);
  protected readonly certConfirmText = signal('');
  protected readonly certWorking = signal(false);
  protected readonly certMessage = signal<{ text: string; params: (string | number)[]; error: boolean } | null>(null);
  protected readonly certNameTyped = computed(() => {
    const action = this.certAction();
    return !!action && normalize(this.certConfirmText()) === normalize(action.definition.credentialName);
  });

  /** Retired certifications this page manages. */
  protected readonly retiredRows = computed(() =>
    this.definitions()
      .filter((definition) => definition.status === 'archived' && this.canRetire(definition))
      .map((definition) => ({ definition })),
  );

  /** Zebron's certifications on Zebron's pages; an organization's on its own pages. */
  protected canRetire(definition: CertificationDefinition): boolean {
    return definition.organizationId === (this.context.organizationId ?? null) && this.canPublishHere();
  }

  protected askCert(kind: 'retire' | 'delete', definition: CertificationDefinition): void {
    this.certMessage.set(null);
    this.certConfirmText.set('');
    this.certAction.set({ kind, definition });
  }

  protected closeCert(): void {
    if (!this.certWorking()) {
      this.certAction.set(null);
    }
  }

  protected async runCert(): Promise<void> {
    const action = this.certAction();
    if (!action || this.certWorking()) return;
    if (action.kind === 'delete' && !this.certNameTyped()) return;

    const { definition } = action;
    this.certWorking.set(true);
    try {
      if (action.kind === 'retire') {
        await this.service.setStatus(definition, 'archived');
        this.definitions.set(this.definitions().map((item) => (item.key === definition.key ? { ...item, status: 'archived' } : item)));
        this.certMessage.set({ text: '"{0}" was retired.', params: [definition.credentialName], error: false });
      } else {
        await this.service.deleteDefinition(definition);
        this.definitions.set(this.definitions().filter((item) => item.key !== definition.key));
        this.certMessage.set({ text: '"{0}" was deleted.', params: [definition.credentialName], error: false });
      }
    } catch (error) {
      this.logger.error('CertificationListComponent', 'Could not change the certification.', error);
      this.certMessage.set({ text: '"{0}" could not be changed. Try again.', params: [definition.credentialName], error: true });
    } finally {
      this.certWorking.set(false);
      this.certAction.set(null);
    }
  }

  /** Bring a retired certification back for learners. */
  protected async restore(definition: CertificationDefinition): Promise<void> {
    if (this.certWorking()) return;
    this.certWorking.set(true);
    this.certMessage.set(null);
    try {
      await this.service.setStatus(definition, 'published');
      this.definitions.set(this.definitions().map((item) => (item.key === definition.key ? { ...item, status: 'published' } : item)));
      this.certMessage.set({ text: '"{0}" is back for learners.', params: [definition.credentialName], error: false });
    } catch (error) {
      this.logger.error('CertificationListComponent', 'Could not bring the certification back.', error);
      this.certMessage.set({ text: '"{0}" could not be changed. Try again.', params: [definition.credentialName], error: true });
    } finally {
      this.certWorking.set(false);
    }
  }

  constructor() {
    this.loadSettings();
    void this.loadDefinitions();

    // Managers: reload with every status once their role is known, so retired ones show under Retired.
    effect(() => {
      if (this.canPublishHere()) {
        untracked(() => void this.loadDefinitions());
      }
    });

    effect(() => {
      const user = this.auth.firebaseUser();
      untracked(() => void this.loadEnrollments(user?.uid ?? null));
    });
  }

  protected stage(row: { definition: CertificationDefinition; enrollment: CertificationEnrollment | null }) {
    const stage = certificationStage(row.definition, row.enrollment);
    return (row.definition.kind === 'exam-prep' ? PREP_STAGE[stage] : undefined) ?? STAGE[stage];
  }

  protected cover(definition: CertificationDefinition): string {
    return COURSE_COVERS[definition.cover] ?? COURSE_COVERS.navy;
  }

  protected dateLabel(value: Date): string {
    return value.toLocaleDateString(this.i18n.language() === 'fr' ? 'fr-CA' : 'en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  private async loadDefinitions(): Promise<void> {
    try {
      this.definitions.set(
        this.canPublishHere()
          ? await this.service.listForManaging(this.context.organizationId)
          : await this.service.listDefinitions(this.context.organizationId),
      );
    } catch (error) {
      this.logger.error('CertificationListComponent', 'Could not load certifications.', error);
      this.error.set('Certifications could not be loaded. Try again.');
    } finally {
      this.loading.set(false);
    }
  }

  private async loadEnrollments(userId: string | null): Promise<void> {
    if (!userId) {
      this.enrollments.set(new Map());
      return;
    }
    try {
      this.enrollments.set(await this.service.myEnrollments(userId));
    } catch {
      this.enrollments.set(new Map());
    }
  }
}
