import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { collection, getDocs, limit, query, where, Timestamp } from 'firebase/firestore';

import { AuthService } from '../../core/services/auth.service';
import { firestore } from '../../core/services/firebase-config';
import { CourseStore } from '../courses/course.store';
import {
  COURSE_COVERS,
  CourseContext,
  CourseProgress,
  courseDate,
  courseLink,
  hasCertificate,
} from '../courses/course.model';
import {
  CertificationService,
  CertificationStage,
  certificationStage,
} from '../courses/certification.service';
import { CareerPathService } from '../careers/career-path.service';
import { CareerPlan } from '../careers/career-path.model';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

/** Most quiz results read for the profile. */
const RESULT_LIMIT = 50;

/** Zebron's own Learning pages: progress records link from here. */
const ZEBRON_CONTEXT: CourseContext = { basePath: '/courses', organizationId: null };

const STAGE: Record<CertificationStage, { label: string; classes: string }> = {
  'not-enrolled': { label: 'Not started', classes: 'bg-slate-100 text-slate-700' },
  'in-progress': { label: 'In progress', classes: 'bg-amber-100 text-amber-800' },
  'exam-ready': { label: 'Exam ready', classes: 'bg-sky-100 text-sky-800' },
  waiting: { label: 'Waiting period', classes: 'bg-rose-100 text-rose-800' },
  certified: { label: 'Certified', classes: 'bg-emerald-100 text-emerald-800' },
  expired: { label: 'Expired: renew', classes: 'bg-rose-100 text-rose-800' },
  prepared: { label: 'Ready for the real exam', classes: 'bg-emerald-100 text-emerald-800' },
};

interface CertificationEntry {
  key: string;
  title: string;
  link: string;
  stage: CertificationStage;
  done: number;
  total: number;
}

interface ResultEntry {
  id: string;
  quizName: string;
  mode: 'practice' | 'exam';
  score: number;
  completedAt: Date | null;
}

/**
 * The Learning tab of the profile: everything the person is learning, in one
 * place. Reuses CourseStore (already loaded by the course pages), plus the
 * learner's certifications, career path and recent Zebron Test Center results.
 *
 * Reads when opened: course progress and exams (shared with My learning, so
 * often already loaded), certification enrollments and their definitions,
 * career plans, and up to 50 Zebron quiz results.
 */
@Component({
  selector: 'app-profile-learning',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, TranslatePipe],
  template: `
    <div class="p-6 sm:p-8">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div class="max-w-3xl">
          <p class="text-xs font-semibold uppercase tracking-wide text-brand">{{ 'Learning' | t }}</p>
          <h2 class="mt-1 text-2xl font-semibold tracking-tight text-navy">{{ 'Your learning journey' | t }}</h2>
          <p class="mt-2 text-sm leading-6 text-gray-500">
            {{ 'Courses, certificates, certifications, your career path and test results, in one place.' | t }}
          </p>
        </div>
        <a
          routerLink="/courses"
          class="inline-flex h-10 items-center gap-1 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          {{ 'Open My learning' | t }}
          <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">arrow_forward</mat-icon>
        </a>
      </div>

      @if (!store.progressLoaded()) {
        <div class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
          @for (item of [1, 2, 3, 4]; track item) {
            <div class="h-28 animate-pulse rounded-xl bg-gray-100"></div>
          }
        </div>
      } @else {
        <!-- Key figures -->
        <div class="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <button type="button" class="rounded-xl border p-4 text-left transition hover:border-brand/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            [class]="focus() === 'in-progress' ? 'border-brand bg-brand-faint' : 'border-gray-200 bg-gray-50'"
            [attr.aria-pressed]="focus() === 'in-progress'" [title]="(focus() === 'in-progress' ? 'Show everything' : 'Show only these') | t"
            (click)="toggleFocus('in-progress')">
            <p class="text-sm font-medium text-gray-500">{{ 'In progress' | t }}</p>
            <p class="mt-1 text-3xl font-bold text-navy">{{ store.inProgress().length }}</p>
            <p class="mt-1 text-xs text-gray-500">{{ 'Courses you are taking' | t }}</p>
          </button>
          <button type="button" class="rounded-xl border p-4 text-left transition hover:border-brand/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            [class]="focus() === 'completed' ? 'border-brand bg-brand-faint' : 'border-gray-200 bg-gray-50'"
            [attr.aria-pressed]="focus() === 'completed'" [title]="(focus() === 'completed' ? 'Show everything' : 'Show only these') | t"
            (click)="toggleFocus('completed')">
            <p class="text-sm font-medium text-gray-500">{{ 'Completed' | t }}</p>
            <p class="mt-1 text-3xl font-bold text-navy">{{ store.completed().length }}</p>
            <p class="mt-1 text-xs text-gray-500">{{ '{0} with a certificate' | t: [certificates().length] }}</p>
          </button>
          <button type="button" class="rounded-xl border p-4 text-left transition hover:border-brand/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            [class]="focus() === 'tests' ? 'border-brand bg-brand-faint' : 'border-gray-200 bg-gray-50'"
            [attr.aria-pressed]="focus() === 'tests'" [title]="(focus() === 'tests' ? 'Show everything' : 'Show only these') | t"
            (click)="toggleFocus('tests')">
            <p class="text-sm font-medium text-gray-500">{{ 'Tests taken' | t }}</p>
            <p class="mt-1 text-3xl font-bold text-navy">{{ resultsLoaded() ? resultCountLabel() : '…' }}</p>
            <p class="mt-1 text-xs text-gray-500">
              @if (averageScore() !== null) {
                {{ 'Average score {0}%' | t: [averageScore()] }}
              } @else {
                {{ 'Zebron Test Center' | t }}
              }
            </p>
          </button>
          <div class="rounded-xl border border-gray-200 bg-gray-50 p-4">
            <p class="text-sm font-medium text-gray-500">{{ 'Week streak' | t }}</p>
            <p class="mt-1 text-3xl font-bold text-navy">{{ store.streakWeeks() }}</p>
            <p class="mt-1 text-xs text-gray-500">{{ '{0} min this week' | t: [store.weekMinutes()] }}</p>
          </div>
        </div>

        @if (focus()) {
          <div class="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-faint px-4 py-2 text-sm text-navy" role="status">
            <span>{{ 'Showing only: {0}' | t: [(focusLabel() | t)] }}</span>
            <button type="button" class="inline-flex items-center gap-1 font-semibold text-brand hover:underline" (click)="focus.set(null)">
              <mat-icon class="!h-4 !w-4 !text-base" aria-hidden="true">close</mat-icon>{{ 'Show everything' | t }}
            </button>
          </div>
        }

        @if (focus() !== 'tests') {
        <div class="mt-6 grid gap-6" [class]="focus() ? '' : 'lg:grid-cols-2'">
          <!-- Courses in progress -->
          @if (!focus() || focus() === 'in-progress') {
          <section class="rounded-2xl border border-gray-200 bg-white p-5" aria-labelledby="profile-in-progress">
            <h3 id="profile-in-progress" class="text-base font-semibold text-navy">{{ 'Courses in progress' | t }}</h3>
            @if (store.inProgress().length) {
              <ul class="mt-3 flex flex-col gap-2">
                @for (record of store.inProgress().slice(0, focus() ? 100 : 5); track record.id) {
                  <li>
                    <a [routerLink]="link(record)" class="flex items-center gap-3 rounded-xl border border-gray-200 p-3 transition hover:border-brand/40 hover:bg-gray-50">
                      <span class="h-10 w-10 shrink-0 rounded-lg" [style.background]="cover(record)" aria-hidden="true"></span>
                      <span class="min-w-0 flex-1">
                        <span class="block truncate text-sm font-semibold text-navy">{{ record.courseTitle }}</span>
                        <span class="mt-1 block h-1.5 overflow-hidden rounded-full bg-gray-200" aria-hidden="true">
                          <span class="block h-full rounded-full bg-brand" [style.width.%]="record.percent"></span>
                        </span>
                        <span class="mt-0.5 block text-xs text-gray-500">
                          {{ (record.status === 'completed' ? 'Lessons done · final exam next' : '{0}% complete') | t: [record.percent] }}
                        </span>
                      </span>
                      <mat-icon class="shrink-0 text-gray-400" aria-hidden="true">chevron_right</mat-icon>
                    </a>
                  </li>
                }
              </ul>
              @if (!focus() && store.inProgress().length > 5) {
                <a routerLink="/courses" class="mt-2 inline-block text-sm font-semibold text-brand hover:underline">
                  {{ 'See all {0} in My learning' | t: [store.inProgress().length] }}
                </a>
              }
            } @else {
              <div class="mt-3 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 text-sm text-gray-500">
                {{ 'No course in progress.' | t }}
                <a routerLink="/courses/catalog" class="font-semibold text-brand hover:underline">{{ 'Browse the catalog' | t }}</a>
              </div>
            }
          </section>
          }

          <!-- Completed courses (only when the Completed card is chosen) -->
          @if (focus() === 'completed') {
            <section class="rounded-2xl border border-gray-200 bg-white p-5" aria-labelledby="profile-completed">
              <h3 id="profile-completed" class="text-base font-semibold text-navy">{{ 'Completed courses' | t }}</h3>
              @if (store.completed().length) {
                <ul class="mt-3 flex flex-col gap-2">
                  @for (record of store.completed(); track record.id) {
                    <li>
                      <a [routerLink]="link(record)" class="flex items-center gap-3 rounded-xl border border-gray-200 p-3 transition hover:border-brand/40 hover:bg-gray-50">
                        <span class="h-10 w-10 shrink-0 rounded-lg" [style.background]="cover(record)" aria-hidden="true"></span>
                        <span class="min-w-0 flex-1 truncate text-sm font-semibold text-navy">{{ record.courseTitle }}</span>
                        @if (certificates().includes(record)) {
                          <span class="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{{ 'Certificate' | t }}</span>
                        }
                        <mat-icon class="shrink-0 text-gray-400" aria-hidden="true">chevron_right</mat-icon>
                      </a>
                    </li>
                  }
                </ul>
              } @else {
                <p class="mt-3 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 text-sm text-gray-500">{{ 'No completed course yet.' | t }}</p>
              }
            </section>
          }

          @if (!focus()) {
          <!-- Career path -->
          <section class="rounded-2xl border border-gray-200 bg-white p-5" aria-labelledby="profile-career">
            <h3 id="profile-career" class="text-base font-semibold text-navy">{{ 'Career path' | t }}</h3>
            @if (careerPlan(); as plan) {
              <a [routerLink]="['/courses/careers', plan.pathId]" class="mt-3 flex items-center gap-3 rounded-xl border border-gray-200 p-3 transition hover:border-brand/40 hover:bg-gray-50">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand" aria-hidden="true">
                  <mat-icon>route</mat-icon>
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate text-sm font-semibold text-navy">{{ plan.pathTitle }}</span>
                  <span class="block text-xs text-gray-500">{{ 'See where you stand and what to learn next' | t }}</span>
                </span>
                <mat-icon class="shrink-0 text-gray-400" aria-hidden="true">chevron_right</mat-icon>
              </a>
            } @else {
              <div class="mt-3 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 text-sm text-gray-500">
                {{ 'Not following a career path yet.' | t }}
                <a routerLink="/courses/careers" class="font-semibold text-brand hover:underline">{{ 'Explore career paths' | t }}</a>
              </div>
            }

            @if (skills().length) {
              <h4 class="mt-5 text-sm font-semibold text-navy">{{ 'Skills from completed courses' | t }}</h4>
              <div class="mt-2 flex flex-wrap gap-1.5">
                @for (skill of skills(); track skill) {
                  <span class="rounded-md bg-teal-50 px-2 py-0.5 text-xs text-brand">{{ skill }}</span>
                }
              </div>
            }
          </section>

          <!-- Certificates -->
          <section class="rounded-2xl border border-gray-200 bg-white p-5" aria-labelledby="profile-certificates">
            <div class="flex items-baseline justify-between gap-2">
              <h3 id="profile-certificates" class="text-base font-semibold text-navy">{{ 'Certificates' | t }}</h3>
              @if (certificates().length) {
                <a routerLink="/courses/certificates" class="text-sm font-semibold text-brand hover:underline">{{ 'View all' | t }}</a>
              }
            </div>
            @if (certificates().length) {
              <ul class="mt-3 divide-y divide-gray-100">
                @for (record of certificates().slice(0, 5); track record.id) {
                  <li>
                    <a [routerLink]="link(record) + '/certificate'" class="flex items-center gap-3 py-2.5 hover:text-brand">
                      <mat-icon class="shrink-0 text-amber-500" aria-hidden="true">workspace_premium</mat-icon>
                      <span class="min-w-0 flex-1 truncate text-sm font-medium text-navy">{{ record.courseTitle }}</span>
                      <span class="shrink-0 text-xs text-gray-500">{{ date(record.completedAt) }}</span>
                    </a>
                  </li>
                }
              </ul>
            } @else {
              <p class="mt-3 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 text-sm text-gray-500">
                {{ 'Pass the final exam of a course to earn a certificate.' | t }}
              </p>
            }
          </section>

          <!-- Certifications -->
          <section class="rounded-2xl border border-gray-200 bg-white p-5" aria-labelledby="profile-certifications">
            <div class="flex items-baseline justify-between gap-2">
              <h3 id="profile-certifications" class="text-base font-semibold text-navy">Certifications</h3>
              <a routerLink="/courses/certifications" class="text-sm font-semibold text-brand hover:underline">{{ 'Browse' | t }}</a>
            </div>
            @if (!certificationsLoaded()) {
              <div class="mt-3 h-16 animate-pulse rounded-xl bg-gray-100" aria-hidden="true"></div>
            } @else if (certifications().length) {
              <ul class="mt-3 flex flex-col gap-2">
                @for (entry of certifications(); track entry.key) {
                  <li>
                    <a [routerLink]="entry.link" class="flex items-center gap-3 rounded-xl border border-gray-200 p-3 transition hover:border-brand/40 hover:bg-gray-50">
                      <mat-icon class="shrink-0 text-brand" aria-hidden="true">military_tech</mat-icon>
                      <span class="min-w-0 flex-1">
                        <span class="block truncate text-sm font-semibold text-navy">{{ entry.title }}</span>
                        <span class="block text-xs text-gray-500">{{ '{0} of {1} courses' | t: [entry.done, entry.total] }}</span>
                      </span>
                      <span class="shrink-0 rounded-full px-2 py-0.5 text-xs font-bold" [class]="stageOf(entry.stage).classes">{{ stageOf(entry.stage).label }}</span>
                    </a>
                  </li>
                }
              </ul>
            } @else {
              <p class="mt-3 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 text-sm text-gray-500">
                {{ 'You haven\\'t started a certification.' | t }}
              </p>
            }
          </section>
          }
        </div>
        }

        <!-- Recent test results -->
        @if (!focus() || focus() === 'tests') {
        <section class="mt-6 rounded-2xl border border-gray-200 bg-white p-5" aria-labelledby="profile-results">
          <div class="flex items-baseline justify-between gap-2">
            <h3 id="profile-results" class="text-base font-semibold text-navy">{{ 'Recent test results' | t }}</h3>
            <a routerLink="/test-center" class="text-sm font-semibold text-brand hover:underline">{{ 'Test Center' | t }}</a>
          </div>
          @if (!resultsLoaded()) {
            <div class="mt-3 h-16 animate-pulse rounded-xl bg-gray-100" aria-hidden="true"></div>
          } @else if (results().length) {
            <div class="mt-3 overflow-x-auto">
              <table class="w-full text-left text-sm">
                <thead class="text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th class="py-2 pr-3 font-semibold">{{ 'Quiz or exam' | t }}</th>
                    <th class="py-2 pr-3 font-semibold">{{ 'Mode' | t }}</th>
                    <th class="py-2 pr-3 text-right font-semibold">Score</th>
                    <th class="py-2 text-right font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100">
                  @for (result of results().slice(0, focus() ? 100 : 6); track result.id) {
                    <tr>
                      <td class="max-w-[16rem] truncate py-2 pr-3 font-medium text-navy">{{ result.quizName }}</td>
                      <td class="py-2 pr-3 text-gray-600">{{ (result.mode === 'exam' ? 'Exam' : 'Practice') | t }}</td>
                      <td class="py-2 pr-3 text-right font-semibold" [class]="result.score >= 70 ? 'text-emerald-700' : 'text-gray-700'">{{ result.score }}%</td>
                      <td class="py-2 text-right text-gray-500">{{ shortDate(result.completedAt) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <p class="mt-2 text-xs text-gray-500">{{ 'Zebron Test Center, course and certification exams. Your organization\\'s own tests are in its Test Center.' | t }}</p>
          } @else {
            <p class="mt-3 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 text-sm text-gray-500">
              {{ 'No test results yet.' | t }}
              <a routerLink="/test-center" class="font-semibold text-brand hover:underline">{{ 'Practise in the Test Center' | t }}</a>
            </p>
          }
        </section>
        }
      }
    </div>
  `,
})
export class ProfileLearningComponent {
  private readonly auth = inject(AuthService);
  protected readonly store = inject(CourseStore);
  private readonly certificationService = inject(CertificationService);
  private readonly careers = inject(CareerPathService);

  protected readonly certificates = computed(() =>
    this.store.completed().filter((record) => hasCertificate(record, this.store.exams()[record.id])),
  );
  protected readonly skills = computed(() =>
    [...new Set(this.store.completed().flatMap((record) => record.skills))].sort((a, b) => a.localeCompare(b)).slice(0, 24),
  );

  /** The card chosen above: only its list shows below. */
  protected readonly focus = signal<'in-progress' | 'completed' | 'tests' | null>(null);
  protected readonly focusLabel = computed(() =>
    ({ 'in-progress': 'Courses in progress', completed: 'Completed courses', tests: 'Recent test results' } as const)[this.focus() ?? 'tests'],
  );

  protected toggleFocus(card: 'in-progress' | 'completed' | 'tests'): void {
    this.focus.update((current) => (current === card ? null : card));
  }

  protected readonly careerPlan = signal<CareerPlan | null>(null);
  protected readonly certifications = signal<CertificationEntry[]>([]);
  protected readonly certificationsLoaded = signal(false);
  protected readonly results = signal<ResultEntry[]>([]);
  protected readonly resultsLoaded = signal(false);

  protected readonly resultCountLabel = computed(() => {
    const count = this.results().length;
    return count >= RESULT_LIMIT ? `${RESULT_LIMIT}+` : String(count);
  });
  protected readonly averageScore = computed(() => {
    const results = this.results();
    return results.length ? Math.round(results.reduce((sum, result) => sum + result.score, 0) / results.length) : null;
  });

  constructor() {
    effect(() => {
      const uid = this.auth.firebaseUser()?.uid ?? null;
      untracked(() => {
        void this.store.loadProgress();
        if (uid) {
          void this.loadCareerPlan(uid);
          void this.loadCertifications(uid);
          void this.loadResults(uid);
        }
      });
    });
  }

  protected link(record: CourseProgress): string {
    return courseLink(record, ZEBRON_CONTEXT);
  }

  protected cover(record: CourseProgress): string {
    return COURSE_COVERS[record.cover] ?? COURSE_COVERS.teal;
  }

  protected date(value: Timestamp | null): string {
    return courseDate(value);
  }

  protected shortDate(value: Date | null): string {
    return value ? value.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  }

  protected stageOf(stage: CertificationStage): { label: string; classes: string } {
    return STAGE[stage];
  }

  private async loadCareerPlan(uid: string): Promise<void> {
    try {
      this.careerPlan.set((await this.careers.listPlans(uid))[0] ?? null);
    } catch {
      this.careerPlan.set(null);
    }
  }

  private async loadCertifications(uid: string): Promise<void> {
    try {
      const enrollments = await this.certificationService.myEnrollments(uid);
      const entries = await Promise.all(
        [...enrollments.values()].map(async (enrollment): Promise<CertificationEntry | null> => {
          const definition = await this.certificationService.getDefinition(enrollment.key).catch(() => null);
          if (!definition) {
            return null;
          }
          const separator = enrollment.key.indexOf('__');
          const organizationId = separator > 0 ? enrollment.key.slice(0, separator) : null;
          const base = organizationId ? `/partner/org/${encodeURIComponent(organizationId)}/courses` : '/courses';
          return {
            key: enrollment.key,
            title: definition.credentialName || definition.title,
            link: `${base}/certifications/${encodeURIComponent(enrollment.key)}`,
            stage: certificationStage(definition, enrollment),
            done: Object.keys(enrollment.stepPasses).length,
            total: definition.courses.length,
          };
        }),
      );
      this.certifications.set(entries.filter((entry): entry is CertificationEntry => entry !== null));
    } catch {
      this.certifications.set([]);
    } finally {
      this.certificationsLoaded.set(true);
    }
  }

  /** Zebron results only (organizationId null): the rules let learners list their own. */
  private async loadResults(uid: string): Promise<void> {
    try {
      const snapshot = await getDocs(
        query(
          collection(firestore, 'quizResults'),
          where('organizationId', '==', null),
          where('userId', '==', uid),
          limit(RESULT_LIMIT),
        ),
      );
      const results = snapshot.docs
        .map((document): ResultEntry => {
          const data = document.data();
          const completed = data['completedAt'];
          return {
            id: document.id,
            quizName: typeof data['quizName'] === 'string' ? data['quizName'] : 'Quiz',
            mode: data['mode'] === 'exam' ? 'exam' : 'practice',
            score: typeof data['scorePercentage'] === 'number' ? Math.round(data['scorePercentage']) : 0,
            completedAt: completed instanceof Timestamp ? completed.toDate() : completed instanceof Date ? completed : null,
          };
        })
        .sort((a, b) => (b.completedAt?.getTime() ?? 0) - (a.completedAt?.getTime() ?? 0));
      this.results.set(results);
    } catch {
      this.results.set([]);
    } finally {
      this.resultsLoaded.set(true);
    }
  }
}

