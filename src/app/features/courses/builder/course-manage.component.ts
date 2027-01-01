import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NgClass } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatMenuModule } from '@angular/material/menu';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LoggerService } from '../../../core/services/logger.service';
import { useLearningHeaderTitle } from '../../test-center/learner-route';

import { CourseHeaderComponent } from '../components/course-header.component';
import { CertificationDefinition, CertificationService } from '../certification.service';
import { ZbSelectComponent, ZbSelectOption } from '../../../shared/components/zb-select/zb-select.component';
import { LIST_FILTER, ListFilter } from '../../../shared/list-filter';
import { Course, COURSE_COVERS, courseContextFromRoute, courseCopies, courseDate, formatMinutes, inSiteLanguage, isOffered } from '../course.model';
import { CourseService } from '../course.service';
import { CourseAccessService } from '../course-access.service';
import { CourseAssignment, CourseAssignmentService, dueDateFromInput } from '../course-assignment.service';
import { AuthService } from '../../../core/services/auth.service';
import { PartnerAccessService } from '../../../core/services/partner-access.service';
import { firebaseFunctions } from '../../../core/services/firebase-config';
import { httpsCallable } from 'firebase/functions';

interface DirectoryEntry {
  userId: string;
  displayName: string | null;
  email: string | null;
  active?: boolean;
}

const STATUS: Record<string, { label: string; classes: string }> = {
  draft: { label: 'Draft', classes: 'bg-slate-100 text-slate-700' },
  in_review: { label: 'In review', classes: 'bg-amber-100 text-amber-800' },
  published: { label: 'Published', classes: 'bg-emerald-100 text-emerald-800' },
  archived: { label: 'Archived', classes: 'bg-slate-100 text-slate-500' },
};

/** Lower case, accents removed, single spaces: so "Securite" finds "Sécurité". */
function normalize(value: string): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Course authors: every course here, drafts included, and New course. */
@Component({
  selector: 'app-course-manage',
  // Show matching / Filter out (shared/list-filter): filter buttons on status, program, topic and author.
  providers: [ListFilter],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass, RouterLink, MatIconModule, MatMenuModule, MatDividerModule, TranslatePipe, CourseHeaderComponent, ZbSelectComponent, ...LIST_FILTER],
  template: `
    <main class="mt-16 min-h-screen overflow-x-clip bg-slate-50">
      <app-course-header
        [basePath]="context.basePath"
        [crumbs]="[{ label: 'Learning', link: context.basePath }, { label: 'Manage courses' }]"
        [activeTab]="'manage'"
        [canManage]="true"
        [showSearch]="true"
        [query]="query()"
        (queryChange)="query.set($event)"
      />

      <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-lg font-semibold text-slate-900">
              {{ (context.organizationId ? 'Your organization\\u0027s courses' : 'Zebron courses') | t }}
            </h1>
            <p class="text-sm text-slate-500">
              {{ (canPublish() ? 'Drafts are only visible here until you publish them.' : 'Write drafts, then submit them for review: a manager publishes them.') | t }}
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            @if (canPublish()) {
              <a
                [routerLink]="context.organizationId ? context.basePath + '/manage/reviews' : '/admin/reviews'"
                class="inline-flex h-10 items-center gap-1 rounded-lg border border-brand px-4 text-sm font-semibold text-brand hover:bg-teal-50"
              >
                <mat-icon aria-hidden="true">reviews</mat-icon>{{ 'Reviews and feedback' | t }}
              </a>
            }
            <a
              [routerLink]="context.basePath + '/manage/new'"
              class="inline-flex h-10 items-center gap-1 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark"
            >
              <mat-icon aria-hidden="true">add</mat-icon>{{ 'New course' | t }}
            </a>
          </div>
        </div>

        @if (context.organizationId) {
          <section class="mb-4 flex flex-wrap items-start gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 sm:items-center sm:gap-3 sm:p-4" aria-labelledby="zebron-courses-title">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-brand sm:h-10 sm:w-10 sm:rounded-xl" aria-hidden="true">
              <mat-icon>library_add_check</mat-icon>
            </span>
            <div class="min-w-0 flex-1">
              <h2 id="zebron-courses-title" class="text-sm font-semibold text-slate-900">{{ 'Zebron courses for your members' | t }}</h2>
              <p class="text-xs text-slate-500">
                @if (enabledLoading()) {
                  {{ 'Loading…' | t }}
                } @else if (enabledIds().size) {
                  {{ (offeredCount() === 1 ? '{0} Zebron course is shown to your members, next to your own courses.' : '{0} Zebron courses are shown to your members, next to your own courses.') | t: [offeredCount()] }}
                } @else {
                  {{ 'Your members see only your own courses. Choose Zebron courses to offer them as well.' | t }}
                }
                <!-- Phones: the button follows the text; from sm up it stands at the right -->
                @if (canChooseZebronCourses()) {
                  <button
                    type="button"
                    (click)="openZebronCourses()"
                    class="mt-1 inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-md border border-brand px-2 align-middle text-xs font-semibold text-brand hover:bg-teal-50 sm:hidden"
                  >
                    <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">checklist</mat-icon>
                    {{ 'Choose Zebron courses' | t }}
                  </button>
                }
                @if (canAssign() && enabledIds().size) {
                  <button
                    type="button"
                    data-testid="assign-zebron-small"
                    (click)="openZebronCourses('assign')"
                    class="mt-1 inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-md border border-brand px-2 align-middle text-xs font-semibold text-brand hover:bg-teal-50 sm:hidden"
                  >
                    <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">assignment_ind</mat-icon>
                    {{ 'Assign a Zebron course' | t }}
                  </button>
                }
              </p>
            </div>
            @if (canAssign() && enabledIds().size) {
              <button
                type="button"
                data-testid="assign-zebron"
                (click)="openZebronCourses('assign')"
                class="hidden h-10 items-center gap-1.5 rounded-lg border border-brand px-4 text-sm font-semibold text-brand hover:bg-teal-50 sm:inline-flex"
              >
                <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">assignment_ind</mat-icon>
                {{ 'Assign a Zebron course' | t }}
              </button>
            }
            @if (canChooseZebronCourses()) {
              <button
                type="button"
                (click)="openZebronCourses()"
                class="hidden h-10 items-center gap-1.5 rounded-lg border border-brand px-4 text-sm font-semibold text-brand hover:bg-teal-50 sm:inline-flex"
              >
                <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">checklist</mat-icon>
                {{ 'Choose Zebron courses' | t }}
              </button>
            } @else {
              <p class="w-full text-xs text-slate-500 sm:w-auto">{{ 'Only organization admins and owners can change this.' | t }}</p>
            }
          </section>
        }

        @if (!loading() && !error() && courses().length) {
          <div class="mb-4 flex flex-wrap items-center justify-end gap-2">
            @if (programs().length) {
              <zb-select [label]="'Program' | t" [options]="programOptions()" [(value)]="programFilter" clearValue="" searchPlaceholder="Search programs" />
            }
            <zb-select [label]="'Status' | t" [options]="statusOptions()" [(value)]="statusFilter" clearValue="" />
          </div>
          <!-- One program selected: retire or delete all its courses (managers and above) -->
          @if (selectedProgram(); as program) {
            @if (canPublish()) {
              <section class="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3" [attr.aria-label]="'Program actions' | t">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-brand" aria-hidden="true"><mat-icon>route</mat-icon></span>
                <div class="min-w-0 flex-1">
                  <p class="break-words font-semibold text-slate-900">{{ program.name }}</p>
                  <p class="text-xs text-slate-500">{{ '{0} courses · {1} published · {2} retired' | t: [program.courses.length, program.published, program.archived] }}</p>
                </div>
                <div class="flex flex-wrap gap-2">
                  @if (program.courses.length > program.archived) {
                    <button type="button" (click)="askProgram('retire')" class="inline-flex h-10 items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 text-sm font-semibold text-amber-900 hover:bg-amber-100">
                      <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">inventory_2</mat-icon>
                      {{ 'Retire program' | t }}
                    </button>
                  }
                  <button type="button" (click)="askProgram('delete')" class="inline-flex h-10 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50">
                    <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">delete_forever</mat-icon>
                    {{ 'Delete program' | t }}
                  </button>
                </div>
              </section>
            }
          }
          @if (programMessage(); as note) {
            <p class="mb-2 rounded-xl p-3 text-sm" [ngClass]="note.error ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-800'" role="status">{{ note.text | t: note.params }}</p>
          }
          @if (filtering()) {
            <p class="mb-2 text-xs text-slate-500" role="status" aria-live="polite">
              {{ '{0} of {1} courses' | t: [shownCourses().length, courses().length] }}
              · <button type="button" (click)="clearSearch()" class="font-semibold text-brand underline">{{ 'Clear' | t }}</button>
            </p>
          }
        }

        @if (loading()) {
          <div class="flex flex-col gap-2" aria-hidden="true">
            @for (item of [1, 2, 3]; track item) {
              <div class="h-20 animate-pulse rounded-2xl bg-slate-200/70"></div>
            }
          </div>
        } @else if (error()) {
          <p class="rounded-xl bg-rose-50 p-4 text-sm text-rose-700" role="alert">{{ error()! | t }}</p>
        } @else if (courses().length) {
          @if (canPublish() && inReview().length) {
            <section class="mb-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-3" aria-labelledby="review-title">
              <h2 id="review-title" class="flex items-center gap-2 px-1 text-sm font-semibold text-amber-900">
                <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">rate_review</mat-icon>
                {{ 'Waiting for your review ({0})' | t: [inReview().length] }}
              </h2>
              <ul class="mt-2 flex flex-col gap-2">
                @for (course of inReview(); track course.id) {
                  <li>
                    <a
                      [routerLink]="[context.basePath, 'manage', course.id]"
                      class="flex items-center gap-3 rounded-xl border border-amber-200 bg-white p-3 transition hover:border-brand hover:shadow-sm"
                    >
                      <span class="h-10 w-10 shrink-0 rounded-lg" [style.background]="cover(course)" aria-hidden="true"></span>
                      <span class="min-w-0 flex-1">
                        <span class="block truncate font-semibold text-slate-900">{{ course.title }}</span>
                        <span class="block text-xs text-slate-500">
                          {{ 'Submitted by {0}' | t: [course.review?.submittedByName || ('a staff member' | t)] }}
                          @if (submitted(course)) {
                            · {{ submitted(course) }}
                          }
                        </span>
                      </span>
                      <span class="shrink-0 text-sm font-semibold text-brand">{{ 'Review' | t }}</span>
                    </a>
                  </li>
                }
              </ul>
            </section>
          }

          @if (deleteMessage(); as note) {
            <p class="mb-2 rounded-xl p-3 text-sm" [ngClass]="note.error ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-800'" role="status">{{ note.text | t: [note.title] }}</p>
          }
          @if (duplicateError()) {
            <p class="mb-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700" role="alert">{{ duplicateError()! | t }}</p>
          }
          <zb-filter-chips [shown]="shownCourses().length" [total]="courses().length" />
          <ul class="flex flex-col gap-2">
            @for (course of shownCourses(); track course.id) {
              <li class="flex items-stretch gap-2">
                <a
                  [routerLink]="[context.basePath, 'manage', course.id]"
                  class="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 transition hover:border-brand hover:shadow-sm"
                >
                  <span class="hidden h-14 w-14 shrink-0 rounded-xl sm:block" [style.background]="cover(course)" aria-hidden="true"></span>
                  <span class="min-w-0 flex-1">
                    <span class="flex flex-wrap items-center gap-2">
                      <span class="truncate font-semibold text-slate-900">{{ course.title }}</span>
                      <span class="rounded-full px-2 py-0.5 text-[11px] font-bold" [ngClass]="status(course).classes" [zbFilterValue]="{ field: 'status', fieldLabel: ('Status' | t), value: course.status, valueLabel: (status(course).label | t) }">{{ status(course).label | t }}</span>
                    </span>
                    @if (course.program || course.topic || course.authorName) {
                      <span class="mt-0.5 flex flex-wrap gap-x-2 text-xs text-slate-500">
                        @if (course.program) {
                          <span [zbFilterValue]="{ field: 'program', fieldLabel: ('Program' | t), value: course.program }">{{ course.program }}</span>
                        }
                        @if (course.topic) {
                          <span [zbFilterValue]="{ field: 'topic', fieldLabel: ('Topic' | t), value: course.topic }">{{ course.topic }}</span>
                        }
                        @if (course.authorName) {
                          <span [zbFilterValue]="{ field: 'author', fieldLabel: ('Author' | t), value: course.authorName }">{{ course.authorName }}</span>
                        }
                      </span>
                    }
                    <span class="mt-0.5 block text-xs text-slate-500">
                      {{ course.lessonCount }} {{ (course.lessonCount === 1 ? 'lesson' : 'lessons') | t }} · {{ minutes(course) }}
                      @if (updated(course)) {
                        · {{ 'Updated {0}' | t: [updated(course)] }}
                      }
                    </span>
                  </span>
                  <mat-icon class="!hidden shrink-0 text-slate-400 sm:!inline-block" aria-hidden="true">edit</mat-icon>
                </a>
                <!-- Actions: one ⋮ menu beside the card (edit, duplicate, assign, share link, delete) -->
                <button
                  type="button"
                  class="inline-flex w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 transition hover:border-brand hover:bg-teal-50 hover:text-brand disabled:opacity-50 sm:w-12"
                  [matMenuTriggerFor]="courseMenu"
                  [disabled]="deletingId() === course.id || duplicatingId() === course.id"
                  [attr.aria-label]="'Actions for {0}' | t: [course.title]"
                  [title]="'More actions' | t"
                >
                  <mat-icon aria-hidden="true">{{ deletingId() === course.id || duplicatingId() === course.id ? 'hourglass_empty' : 'more_vert' }}</mat-icon>
                </button>
                <mat-menu #courseMenu="matMenu" xPosition="before">
                  <a mat-menu-item [routerLink]="[context.basePath, 'manage', course.id]">
                    <mat-icon aria-hidden="true">edit</mat-icon>
                    <span>{{ 'Edit' | t }}</span>
                  </a>
                  <button mat-menu-item type="button" (click)="duplicate(course)" [disabled]="duplicatingId() !== null">
                    <mat-icon aria-hidden="true">content_copy</mat-icon>
                    <span>{{ 'Duplicate' | t }}</span>
                  </button>
                  @if (canAssign() && course.status === 'published') {
                    <button mat-menu-item type="button" (click)="openAssign(course)">
                      <mat-icon aria-hidden="true">assignment_ind</mat-icon>
                      <span>{{ 'Assign' | t }}</span>
                    </button>
                  }
                  @if (course.status === 'published') {
                    <button mat-menu-item type="button" (click)="shareLink(course)">
                      <mat-icon aria-hidden="true">share</mat-icon>
                      <span>{{ 'Share link' | t }}</span>
                    </button>
                  }
                  @if (canDelete(course)) {
                    <mat-divider></mat-divider>
                    <button mat-menu-item type="button" (click)="askDelete(course)" [disabled]="deletingId() !== null" class="!text-rose-700">
                      <mat-icon class="!text-rose-700" aria-hidden="true">delete</mat-icon>
                      <span>{{ 'Delete' | t }}</span>
                    </button>
                  }
                </mat-menu>
              </li>
            } @empty {
              <li class="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
                {{ 'No courses match your search.' | t }}
                <button type="button" (click)="clearSearch()" class="ml-1 font-semibold text-brand underline">{{ 'Clear search' | t }}</button>
              </li>
            }
          </ul>
        } @else {
          <div class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <mat-icon class="!h-10 !w-10 !text-[40px] text-brand" aria-hidden="true">edit_note</mat-icon>
            <p class="mt-2 font-semibold text-slate-900">{{ 'No courses yet' | t }}</p>
            <p class="mt-1 text-sm text-slate-600">{{ 'Create your first course: add modules and lessons, then publish when it is ready.' | t }}</p>
          </div>
        }
      </div>
    </main>

    <!-- ================= DELETE ================= -->
    @if (confirmDelete(); as course) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" (click)="confirmDelete.set(null)">
        <section
          class="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-title"
          aria-describedby="delete-text"
          (click)="$event.stopPropagation()"
          (keydown.escape)="confirmDelete.set(null)"
        >
          <div class="flex items-start gap-3">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600" aria-hidden="true"><mat-icon>delete_forever</mat-icon></span>
            <div class="min-w-0">
              <h2 id="delete-title" class="text-lg font-semibold text-slate-900">{{ 'Delete this course?' | t }}</h2>
              <p id="delete-text" class="mt-1 break-words text-sm text-slate-600">
                {{ '"{0}" and its {1} lessons will be deleted. This cannot be undone.' | t: [course.title, course.lessonCount] }}
              </p>
              @if (course.status === 'published') {
                <p class="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">
                  {{ 'This course is live. Learners lose access straight away, and assignments and certifications that use it will no longer open it. To keep it for later, unpublish it in the course builder instead.' | t }}
                </p>
              }
            </div>
          </div>
          <div class="mt-5 flex justify-end gap-2">
            <button type="button" (click)="confirmDelete.set(null)" class="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              {{ 'Cancel' | t }}
            </button>
            <button type="button" (click)="deleteCourse(course)" class="h-10 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700">
              {{ 'Delete course' | t }}
            </button>
          </div>
        </section>
      </div>
    }

    <!-- ================= RETIRE / DELETE A PROGRAM ================= -->
    @if (programAction(); as action) {
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" (click)="closeProgram()">
        <section
          class="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl bg-white p-5 shadow-2xl"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="program-title"
          aria-describedby="program-text"
          (click)="$event.stopPropagation()"
          (keydown.escape)="closeProgram()"
        >
          <div class="flex items-start gap-3">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" [ngClass]="action.kind === 'retire' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-600'" aria-hidden="true">
              <mat-icon>{{ action.kind === 'retire' ? 'inventory_2' : 'delete_forever' }}</mat-icon>
            </span>
            <div class="min-w-0">
              <h2 id="program-title" class="text-lg font-semibold text-slate-900">{{ (action.kind === 'retire' ? 'Retire this program?' : 'Delete this program?') | t }}</h2>
              <p id="program-text" class="mt-1 break-words text-sm text-slate-600">
                @if (action.kind === 'retire') {
                  {{ '"{0}": its {1} courses will be archived. Nobody new can find or start them; people who started keep their progress and certificates. You can publish a course again later in the course builder.' | t: [action.name, action.courses.length] }}
                } @else {
                  {{ '"{0}": its {1} courses and their {2} lessons will be deleted. This cannot be undone.' | t: [action.name, action.courses.length, lessonTotal(action.courses)] }}
                }
              </p>
            </div>
          </div>

          <ul class="mt-3 min-h-0 flex-1 overflow-y-auto rounded-xl border border-slate-200 text-sm" [attr.aria-label]="'Courses' | t">
            @for (course of action.courses; track course.id) {
              <li class="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-2 last:border-0">
                <span class="min-w-0 truncate text-slate-800">{{ course.programOrder ? course.programOrder + '. ' : '' }}{{ course.title }}</span>
                <span class="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold" [ngClass]="status(course).classes">{{ status(course).label | t }}</span>
              </li>
            }
          </ul>

          <!-- Safety checks -->
          <div class="mt-3 flex flex-col gap-2 text-xs">
            @if (programChecking()) {
              <p class="text-slate-500">{{ 'Checking certifications…' | t }}</p>
            } @else if (programCertifications().length) {
              <div class="rounded-lg bg-amber-50 p-2 text-amber-900">
                <p>{{ 'Certifications that use these courses: {0}.' | t: [certificationNames()] }}</p>
                @if (action.kind === 'retire') {
                  <label class="mt-1.5 flex items-center gap-2 font-semibold">
                    <input type="checkbox" class="h-4 w-4 accent-brand" [checked]="alsoRetireCertifications()" (change)="alsoRetireCertifications.set($any($event.target).checked)" />
                    {{ 'Also retire these certifications' | t }}
                  </label>
                } @else {
                  <p class="mt-1">{{ 'They will have missing steps and nobody will be able to finish them. Retire them in the Certifications tab first.' | t }}</p>
                }
              </div>
            }
            @if (publishedIn(action.courses) && action.kind === 'delete') {
              <p class="rounded-lg bg-amber-50 p-2 text-amber-900">{{ '{0} of these courses are live: learners lose access straight away, with their progress. To keep them for later, retire the program instead.' | t: [publishedIn(action.courses)] }}</p>
            }
            @if (!context.organizationId) {
              <p class="rounded-lg bg-slate-50 p-2 text-slate-600">{{ 'Partner organizations that offer these Zebron courses to their members will stop seeing them.' | t }}</p>
            }
            <p class="text-slate-500">{{ 'Final exam quizzes stay in the Test Center.' | t }}</p>
          </div>

          @if (action.kind === 'delete') {
            <label class="mt-3 block text-sm text-slate-700" for="program-confirm">{{ 'Type the program name to confirm' | t }}</label>
            <input
              id="program-confirm"
              type="text"
              autocomplete="off"
              class="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-rose-400 focus:outline-none"
              [placeholder]="action.name"
              [value]="programConfirmText()"
              (input)="programConfirmText.set($any($event.target).value)"
            />
          }

          @if (programWorking()) {
            <p class="mt-3 text-sm text-slate-600" role="status" aria-live="polite">{{ 'Working… {0} of {1}' | t: [programProgress(), action.courses.length] }}</p>
          }

          <div class="mt-4 flex justify-end gap-2">
            <button type="button" (click)="closeProgram()" [disabled]="programWorking()" class="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              {{ 'Cancel' | t }}
            </button>
            @if (action.kind === 'retire') {
              <button type="button" (click)="runProgram()" [disabled]="programWorking() || programChecking()" class="h-10 rounded-lg bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50">
                {{ 'Retire program' | t }}
              </button>
            } @else {
              <button type="button" (click)="runProgram()" [disabled]="programWorking() || programChecking() || !programNameTyped()" class="h-10 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50">
                {{ 'Delete program' | t }}
              </button>
            }
          </div>
        </section>
      </div>
    }

    <!-- ================= ZEBRON COURSES ================= -->
    @if (zebronDialogOpen()) {
      <div class="fixed inset-0 z-50 flex items-stretch justify-center bg-slate-900/60 sm:items-center sm:p-6" (click)="closeZebronCourses()">
        <section
          class="flex h-[100dvh] w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[90vh] sm:rounded-2xl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="zebron-dialog-title"
          (click)="$event.stopPropagation()"
          (keydown.escape)="closeZebronCourses()"
        >
          <header class="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-brand via-brand-via to-brand-end px-5 py-3">
            <div class="min-w-0">
              <h2 id="zebron-dialog-title" class="truncate text-lg font-semibold text-white">{{ (zebronMode() === 'assign' ? 'Assign a Zebron course' : 'Zebron courses for your members') | t }}</h2>
              @if (zebronMode() === 'choose') {
              <p class="truncate text-xs text-white/85">{{ 'Ticked courses appear on your organization\\u0027s Courses pages.' | t }}</p>
              }
            </div>
            <button type="button" (click)="closeZebronCourses()" class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/90 hover:bg-always-white/15" [attr.aria-label]="'Close' | t">
              <mat-icon>close</mat-icon>
            </button>
          </header>

          <div class="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-200 px-5 py-3">
            <input
              type="search"
              class="h-9 w-full min-w-0 rounded-lg border border-slate-300 px-3 text-sm sm:w-auto sm:flex-1"
              [placeholder]="'Search Zebron courses' | t"
              [value]="zebronQuery()"
              (input)="zebronQuery.set($any($event.target).value)"
            />
            @if (zebronMode() === 'choose') {
            <button type="button" (click)="selectShownZebron(true)" class="h-9 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              {{ 'Select all shown' | t }}
            </button>
            <button type="button" (click)="selectShownZebron(false)" class="h-9 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              {{ 'Clear shown' | t }}
            </button>
            }
            <p class="w-full text-xs text-slate-600">
              {{ (zebronMode() === 'assign' ? 'Press Assign beside a course, then choose the people.' : 'Save shows the ticked courses to all your members. To give a course to one person, save it first, then press Assign beside it.') | t }}
            </p>
          </div>

          <div class="min-h-0 flex-1 overflow-y-auto px-5 py-3">
            @if (zebronLoading()) {
              <p class="text-sm text-slate-500">{{ 'Loading Zebron courses…' | t }}</p>
            } @else if (!shownZebronCourses().length) {
              <p class="text-sm text-slate-500">{{ 'No Zebron courses match.' | t }}</p>
            } @else {
              <ul class="divide-y divide-slate-100 rounded-xl border border-slate-200">
                @for (course of shownZebronCourses(); track course.id) {
                  <li class="flex items-center gap-2 pr-3 hover:bg-slate-50">
                    <label class="flex min-w-0 flex-1 items-center gap-3 px-3 py-2" [class.cursor-pointer]="zebronMode() === 'choose'">
                      @if (zebronMode() === 'choose') {
                        <input
                          type="checkbox"
                          class="h-4 w-4 shrink-0 accent-brand"
                          [checked]="zebronSelection().has(originalId(course))"
                          (change)="toggleZebron(originalId(course))"
                        />
                      }
                      <span class="h-8 w-8 shrink-0 rounded-lg" [style.background]="cover(course)" aria-hidden="true"></span>
                      <span class="min-w-0 flex-1">
                        <span class="line-clamp-2 text-sm font-medium text-slate-900">{{ course.title }}</span>
                        <span class="block truncate text-xs text-slate-500">
                          @if (course.program) {
                            {{ course.program }}{{ course.programOrder ? ' · ' + ('Step {0}' | t: [course.programOrder]) : '' }} ·
                          }
                          {{ course.lessonCount }} {{ (course.lessonCount === 1 ? 'lesson' : 'lessons') | t }} · {{ minutes(course) }}
                        </span>
                      </span>
                    </label>
                    @if (canAssign() && offered(course)) {
                      <button
                        type="button"
                        data-testid="assign-zebron-course"
                        (click)="openAssign(course)"
                        class="h-9 shrink-0 rounded-lg border border-brand px-3 text-xs font-semibold text-brand hover:bg-teal-50"
                        [attr.aria-label]="'Assign {0}' | t: [course.title]"
                      >
                        {{ 'Assign' | t }}
                      </button>
                    }
                  </li>
                }
              </ul>
            }
          </div>

          <footer class="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-5 py-3">
            @if (zebronAssigned(); as count) {
              <p class="w-full rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="alert">
                {{ 'You are removing courses that are assigned to people ({0}). They could no longer open them from your Courses pages. To go on, press Save anyway.' | t: [count] }}
              </p>
            }
            @if (zebronError()) {
              <p class="w-full rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{{ zebronError()! | t }}</p>
            }
            <span class="text-xs text-slate-500">{{ zebronMode() === 'choose' ? ('{0} selected' | t: [zebronSelection().size]) : '' }}</span>
            <div class="flex gap-2">
              <button type="button" (click)="closeZebronCourses()" class="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                {{ (zebronMode() === 'choose' ? 'Cancel' : 'Close') | t }}
              </button>
              @if (zebronMode() === 'choose') {
              <button
                type="button"
                (click)="saveZebronCourses()"
                [disabled]="zebronSaving() || zebronLoading()"
                class="h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {{ (zebronSaving() ? 'Saving…' : zebronAssigned() ? 'Save anyway' : 'Save') | t }}
              </button>
              }
            </div>
          </footer>
        </section>
      </div>
    }

    <!-- ================= ASSIGN ================= -->
    @if (assignCourse(); as course) {
      <div class="fixed inset-0 z-50 flex items-stretch justify-center bg-slate-900/60 sm:items-center sm:p-6" (click)="closeAssign()">
        <section
          class="flex h-[100dvh] w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[90vh] sm:rounded-2xl"
          role="dialog"
          aria-modal="true"
          aria-labelledby="assign-title"
          (click)="$event.stopPropagation()"
        >
          <header class="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-brand via-brand-via to-brand-end px-5 py-3">
            <div class="min-w-0">
              <h2 id="assign-title" class="truncate text-lg font-semibold text-white">{{ 'Assign course' | t }}</h2>
              <p class="truncate text-xs text-white/85">{{ course.title }}</p>
            </div>
            <button type="button" (click)="closeAssign()" class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/90 hover:bg-always-white/15" [attr.aria-label]="'Close' | t">
              <mat-icon>close</mat-icon>
            </button>
          </header>

          <div class="min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden p-4 sm:p-5">
            <div class="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
              <label class="block text-sm sm:col-span-2">
                <span class="font-medium text-slate-700">{{ 'What to take' | t }}</span>
                <select
                  class="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  [value]="assignLessonId()"
                  (change)="assignLessonId.set($any($event.target).value)"
                >
                  <option value="">{{ 'The whole course' | t }}</option>
                  @for (module of course.modules; track module.id) {
                    <optgroup [label]="module.title">
                      @for (lesson of module.lessons; track lesson.id) {
                        <option [value]="lesson.id">{{ lesson.title }}</option>
                      }
                    </optgroup>
                  }
                </select>
                @if (assignLessonId()) {
                  <span class="mt-1 block text-xs text-slate-500">{{ 'A single lesson has no final exam or certificate.' | t }}</span>
                }
              </label>

              <label class="block text-sm">
                <span class="font-medium text-slate-700">{{ 'Due date (optional)' | t }}</span>
                <input
                  type="date"
                  class="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  [value]="assignDue()"
                  (input)="assignDue.set($any($event.target).value)"
                />
              </label>

              <label class="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
                <input type="checkbox" class="h-4 w-4 accent-brand" [checked]="assignRequired()" (change)="assignRequired.set($any($event.target).checked)" />
                {{ 'Required' | t }}
              </label>

              <label class="block text-sm sm:col-span-2">
                <span class="font-medium text-slate-700">{{ 'Note to learners (optional)' | t }}</span>
                <input
                  type="text"
                  maxlength="500"
                  class="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  [value]="assignNote()"
                  (input)="assignNote.set($any($event.target).value)"
                  [placeholder]="'For example: complete before the team meeting.' | t"
                />
              </label>
            </div>

            <div>
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h3 class="text-sm font-semibold text-slate-900">{{ 'People' | t }}</h3>
                <span class="text-xs text-slate-500">{{ '{0} selected' | t: [selectedPeople().size] }}</span>
              </div>
              <div class="mt-2 flex gap-2">
                <input
                  type="search"
                  class="h-9 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm"
                  [placeholder]="'Search people' | t"
                  [value]="peopleQuery()"
                  (input)="peopleQuery.set($any($event.target).value)"
                />
                <button type="button" (click)="selectAllShown()" class="h-9 rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  {{ 'Select all' | t }}
                </button>
              </div>

              @if (directoryLoading()) {
                <p class="mt-3 text-sm text-slate-500">{{ 'Loading people…' | t }}</p>
              } @else if (!shownPeople().length) {
                <p class="mt-3 text-sm text-slate-500">{{ 'No one matches.' | t }}</p>
              } @else {
                <ul class="mt-2 max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                  @for (person of shownPeople(); track person.userId) {
                    <li>
                      <label class="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-slate-50">
                        <input
                          type="checkbox"
                          class="h-4 w-4 accent-brand"
                          [checked]="selectedPeople().has(person.userId)"
                          (change)="togglePerson(person.userId)"
                        />
                        <span class="min-w-0 flex-1">
                          <span class="block truncate text-sm font-medium text-slate-900">{{ person.displayName || person.email || person.userId }}</span>
                          @if (person.email && person.displayName) {
                            <span class="block truncate text-xs text-slate-500">{{ person.email }}</span>
                          }
                        </span>
                        @if (assignedLabel(person.userId); as label) {
                          <span class="shrink-0 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800">{{ label | t }}</span>
                        }
                      </label>
                    </li>
                  }
                </ul>
              }
            </div>

            @if (existingAssignments().length) {
              <div>
                <h3 class="text-sm font-semibold text-slate-900">{{ 'Already assigned ({0})' | t: [existingAssignments().length] }}</h3>
                <ul class="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
                  @for (assignment of existingAssignments(); track assignment.id) {
                    <li class="flex items-center gap-3 px-3 py-2 text-sm">
                      <span class="min-w-0 flex-1">
                        <span class="block truncate font-medium text-slate-900">{{ assignment.userName }}</span>
                        <span class="block truncate text-xs text-slate-500">
                          {{ assignment.lessonTitle || ('Whole course' | t) }}
                          @if (assignment.dueAt) {
                            · {{ 'Due {0}' | t: [dueLabel(assignment.dueAt)] }}
                          }
                          @if (assignment.required) {
                            · {{ 'Required' | t }}
                          }
                        </span>
                      </span>
                      <button
                        type="button"
                        (click)="removeAssignment(assignment)"
                        class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                        [attr.aria-label]="'Remove assignment for {0}' | t: [assignment.userName]"
                      >
                        <mat-icon class="!h-5 !w-5 !text-[20px]">delete</mat-icon>
                      </button>
                    </li>
                  }
                </ul>
              </div>
            }

            @if (assignError()) {
              <p class="rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">{{ assignError()! | t }}</p>
            }
          </div>

          <footer class="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 px-5 py-3">
            <button type="button" (click)="closeAssign()" class="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              {{ 'Close' | t }}
            </button>
            <button
              type="button"
              (click)="saveAssign(course)"
              [disabled]="assignSaving() || !selectedPeople().size"
              class="h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {{ (assignSaving() ? 'Assigning…' : 'Assign to {0}') | t: [selectedPeople().size] }}
            </button>
          </footer>
        </section>
      </div>
    }
  `,
})
export class CourseManageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(CourseService);
  private readonly logger = inject(LoggerService);
  private readonly i18n = inject(I18nService);

  protected readonly context = courseContextFromRoute(this.route);
  protected readonly courses = signal<Course[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly locale = computed(() => (this.i18n.language() === 'fr' ? 'fr-CA' : 'en-US'));

  private readonly access = inject(CourseAccessService);
  /** Managers and above publish; staff submit for review. */
  protected readonly canPublish = computed(() => this.access.canPublish(this.context));
  protected readonly inReview = computed(() => this.courses().filter((course) => course.status === 'in_review'));

  // ---------- Search ----------
  protected readonly query = signal('');
  protected readonly statusFilter = signal('');
  protected readonly programFilter = signal('');
  protected readonly filtering = computed(() => !!this.query().trim() || !!this.statusFilter() || !!this.programFilter());

  /** Courses matching the search (every word, in any order) and the status filter. */
  protected readonly shownCourses = computed(() => {
    const words = normalize(this.query()).split(' ').filter(Boolean);
    const status = this.statusFilter();
    const program = this.programFilter();
    const matching = this.courses().filter((course) => {
      if (status && course.status !== status) {
        return false;
      }
      if (program && course.program !== program) {
        return false;
      }
      if (!words.length) {
        return true;
      }
      const haystack = normalize(
        [course.title, course.summary, course.program, course.topic, ...(course.skills ?? []), course.authorName, STATUS[course.status]?.label ?? '']
          .filter(Boolean)
          .join(' '),
      );
      return words.every((word) => haystack.includes(word));
    });
    // Show matching / Filter out (the values' filter buttons).
    return this.listFilter.apply(matching, (course, field) => this.courseField(course, field));
  });

  // ---------- Show matching / Filter out (shared/list-filter) ----------
  protected readonly listFilter = inject(ListFilter);

  private courseField(course: Course, field: string): unknown {
    switch (field) {
      case 'status':
        return course.status;
      case 'program':
        return course.program;
      case 'topic':
        return course.topic;
      case 'author':
        return course.authorName;
      default:
        return '';
    }
  }

  protected clearSearch(): void {
    this.query.set('');
    this.statusFilter.set('');
    this.programFilter.set('');
  }

  // ---------- Programs: retire or delete all of a program's courses ----------
  private readonly certificationService = inject(CertificationService);

  /** Programs (the course "program" label), with their courses in step order. */
  protected readonly programs = computed(() => {
    const byName = new Map<string, Course[]>();
    for (const course of this.courses()) {
      const name = (course.program ?? '').trim();
      if (!name) continue;
      byName.set(name, [...(byName.get(name) ?? []), course]);
    }
    return [...byName.entries()]
      .map(([name, courses]) => ({
        name,
        courses: courses.sort((a, b) => (a.programOrder ?? 999) - (b.programOrder ?? 999) || a.title.localeCompare(b.title)),
        published: courses.filter((course) => course.status === 'published').length,
        archived: courses.filter((course) => course.status === 'archived').length,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  });
  /** Dropdown choices with counts (zb-select). */
  protected readonly programOptions = computed<ZbSelectOption[]>(() => [
    { value: '', label: this.i18n.t('All programs'), count: this.courses().length },
    ...this.programs().map((program) => ({ value: program.name, label: program.name, count: program.courses.length })),
  ]);
  protected readonly statusOptions = computed<ZbSelectOption[]>(() => {
    const count = (status: string) => this.courses().filter((course) => course.status === status).length;
    return [
      { value: '', label: this.i18n.t('All statuses'), count: this.courses().length },
      { value: 'draft', label: this.i18n.t('Draft'), count: count('draft'), dot: '#94a3b8' },
      { value: 'in_review', label: this.i18n.t('In review'), count: count('in_review'), dot: '#f59e0b' },
      { value: 'published', label: this.i18n.t('Published'), count: count('published'), dot: '#10b981' },
      { value: 'archived', label: this.i18n.t('Archived'), count: count('archived'), dot: '#cbd5e1' },
    ];
  });
  protected readonly selectedProgram = computed(() => this.programs().find((program) => program.name === this.programFilter()) ?? null);

  protected readonly programAction = signal<{ kind: 'retire' | 'delete'; name: string; courses: Course[] } | null>(null);
  protected readonly programConfirmText = signal('');
  protected readonly programWorking = signal(false);
  protected readonly programChecking = signal(false);
  protected readonly programProgress = signal(0);
  protected readonly programCertifications = signal<CertificationDefinition[]>([]);
  protected readonly alsoRetireCertifications = signal(true);
  protected readonly programMessage = signal<{ text: string; params: (string | number)[]; error: boolean } | null>(null);
  protected readonly programNameTyped = computed(() => {
    const action = this.programAction();
    return !!action && normalize(this.programConfirmText()) === normalize(action.name);
  });
  protected readonly certificationNames = computed(() => this.programCertifications().map((definition) => definition.credentialName).join(', '));

  protected async askProgram(kind: 'retire' | 'delete'): Promise<void> {
    const program = this.selectedProgram();
    if (!program) return;

    // Retire: the courses not already archived. Delete: all of them.
    const courses = kind === 'retire' ? program.courses.filter((course) => course.status !== 'archived') : program.courses;
    this.programMessage.set(null);
    this.programConfirmText.set('');
    this.alsoRetireCertifications.set(true);
    this.programCertifications.set([]);
    this.programAction.set({ kind, name: program.name, courses });

    // Certifications here that use any of these courses (only ones this page manages).
    this.programChecking.set(true);
    try {
      const ids = new Set(courses.map((course) => course.id));
      const organizationId = this.context.organizationId;
      const definitions = await this.certificationService.listForManaging(organizationId);
      this.programCertifications.set(
        definitions.filter(
          (definition) =>
            definition.organizationId === organizationId &&
            definition.status !== 'archived' &&
            definition.courses.some((ref) => ids.has(ref.courseId) && (ref.organizationId ?? null) === organizationId),
        ),
      );
    } catch (error) {
      this.logger.error('CourseManageComponent', 'Could not check the certifications that use the program.', error);
    } finally {
      this.programChecking.set(false);
    }
  }

  protected closeProgram(): void {
    if (!this.programWorking()) {
      this.programAction.set(null);
    }
  }

  protected lessonTotal(courses: Course[]): number {
    return courses.reduce((total, course) => total + (course.lessonCount ?? 0), 0);
  }

  protected publishedIn(courses: Course[]): number {
    return courses.filter((course) => course.status === 'published').length;
  }

  protected async runProgram(): Promise<void> {
    const action = this.programAction();
    if (!action || this.programWorking()) return;
    if (action.kind === 'delete' && !this.programNameTyped()) return;

    const organizationId = this.context.organizationId;
    const ids = action.courses.map((course) => course.id);
    this.programWorking.set(true);
    this.programProgress.set(0);

    try {
      if (action.kind === 'retire') {
        await this.service.setCoursesStatus(organizationId, ids, 'archived');
        this.programProgress.set(ids.length);
        const retired = new Set(ids);
        this.courses.set(this.courses().map((course) => (retired.has(course.id) ? { ...course, status: 'archived' as const } : course)));

        let certifications = 0;
        if (this.alsoRetireCertifications()) {
          for (const definition of this.programCertifications()) {
            await this.certificationService.setStatus(definition, 'archived');
            certifications++;
          }
        }
        this.programMessage.set({
          text: certifications ? '"{0}" was retired: {1} courses and {2} certifications archived.' : '"{0}" was retired: {1} courses archived.',
          params: [action.name, ids.length, certifications],
          error: false,
        });
      } else {
        for (const id of ids) {
          await this.service.deleteCourse(organizationId, id);
          this.programProgress.set(this.programProgress() + 1);
          this.courses.set(this.courses().filter((course) => course.id !== id));
        }
        this.programFilter.set('');
        this.programMessage.set({ text: '"{0}" was deleted: {1} courses and their lessons.', params: [action.name, ids.length], error: false });
      }
    } catch (error) {
      this.logger.error('CourseManageComponent', 'Could not finish the program change.', error);
      this.programMessage.set({
        text: '"{0}" could not be fully changed ({1} of {2} done). Try again.',
        params: [action.name, this.programProgress(), ids.length],
        error: true,
      });
      void this.load();
    } finally {
      this.programWorking.set(false);
      this.programAction.set(null);
    }
  }

  private readonly headerTitle = useLearningHeaderTitle(this.route);

  // ---------- Assignments (own courses and offered Zebron courses, managers and above) ----------
  private readonly assignments = inject(CourseAssignmentService);
  private readonly auth = inject(AuthService);

  protected readonly canAssign = computed(() => !!this.context.organizationId && this.canPublish());
  protected readonly assignCourse = signal<Course | null>(null);
  protected readonly assignLessonId = signal('');
  protected readonly assignDue = signal('');
  protected readonly assignRequired = signal(true);
  protected readonly assignNote = signal('');
  protected readonly assignSaving = signal(false);
  protected readonly assignError = signal<string | null>(null);
  protected readonly existingAssignments = signal<CourseAssignment[]>([]);
  protected readonly selectedPeople = signal<Set<string>>(new Set());
  protected readonly peopleQuery = signal('');
  private readonly directory = signal<DirectoryEntry[]>([]);
  protected readonly directoryLoading = signal(false);

  protected readonly shownPeople = computed(() => {
    const term = this.peopleQuery().trim().toLowerCase();
    return this.directory()
      .filter((person) => person.active !== false)
      .filter((person) => !term || `${person.displayName ?? ''} ${person.email ?? ''}`.toLowerCase().includes(term))
      .sort((a, b) => (a.displayName || a.email || '').localeCompare(b.displayName || b.email || ''));
  });

  constructor() {
    void this.load();
    void this.loadEnabled();
  }

  // ---------- Zebron courses offered to the organization's members ----------
  private readonly partnerAccess = inject(PartnerAccessService);

  /** Organization admins and owners (and platform administrators) choose them. */
  protected readonly canChooseZebronCourses = computed(() => !!this.context.organizationId && this.partnerAccess.isAdmin());
  protected readonly enabledIds = signal<Set<string>>(new Set());
  /** Courses offered, a course and its French copy counted once. */
  protected readonly offeredCount = computed(
    () => [...this.enabledIds()].filter((id) => !id.endsWith('-fr') || !this.enabledIds().has(id.slice(0, -3))).length,
  );
  protected readonly enabledLoading = signal(false);
  protected readonly zebronDialogOpen = signal(false);
  /** 'choose': admins tick what members see. 'assign': managers give an offered course to people. */
  protected readonly zebronMode = signal<'choose' | 'assign'>('choose');
  /** Assignments of the courses being removed, once Save found some. */
  protected readonly zebronAssigned = signal(0);
  private readonly zebronCourses = signal<Course[]>([]);
  protected readonly zebronLoading = signal(false);
  protected readonly zebronSaving = signal(false);
  protected readonly zebronError = signal<string | null>(null);
  protected readonly zebronSelection = signal<Set<string>>(new Set());
  protected readonly zebronQuery = signal('');

  /** Published Zebron courses, in program and step order, filtered by the dialog's search. */
  protected readonly shownZebronCourses = computed(() => {
    const words = normalize(this.zebronQuery()).split(' ').filter(Boolean);
    const assigning = this.zebronMode() === 'assign';
    return inSiteLanguage(this.zebronCourses(), this.i18n.language())
      .filter((course) => !assigning || this.offered(course))
      .filter((course) => {
        if (!words.length) return true;
        const haystack = normalize([course.title, course.summary, course.program, course.topic, ...(course.skills ?? [])].filter(Boolean).join(' '));
        return words.every((word) => haystack.includes(word));
      })
      .sort(
        (a, b) =>
          (a.program || '\uffff').localeCompare(b.program || '\uffff') ||
          (a.programOrder ?? 0) - (b.programOrder ?? 0) ||
          a.title.localeCompare(b.title),
      );
  });

  private async loadEnabled(): Promise<void> {
    const organizationId = this.context.organizationId;
    if (!organizationId) return;

    this.enabledLoading.set(true);
    try {
      this.enabledIds.set(await this.service.getEnabledPlatformCourseIds(organizationId));
    } catch (error) {
      this.logger.error('CourseManageComponent', 'Could not load the Zebron courses offered to members.', error);
    } finally {
      this.enabledLoading.set(false);
    }
  }

  protected async openZebronCourses(mode: 'choose' | 'assign' = 'choose'): Promise<void> {
    this.zebronMode.set(mode);
    this.zebronAssigned.set(0);
    this.zebronSelection.set(this.offeredOriginals());
    this.zebronQuery.set('');
    this.zebronError.set(null);
    this.zebronDialogOpen.set(true);

    if (this.zebronCourses().length) return;
    this.zebronLoading.set(true);
    try {
      this.zebronCourses.set(await this.service.listPublished(null));
      this.zebronSelection.set(this.offeredOriginals());
    } catch (error) {
      this.logger.error('CourseManageComponent', 'Could not load Zebron courses.', error);
      this.zebronError.set('Zebron courses could not be loaded. Try again.');
    } finally {
      this.zebronLoading.set(false);
    }
  }

  protected closeZebronCourses(): void {
    this.zebronDialogOpen.set(false);
  }

  /** A course and its French copy are one row: the original's id stands for both. */
  protected originalId(course: Course): string {
    return course.translationOf || course.id;
  }

  protected offered(course: Course): boolean {
    return isOffered(course.id, this.enabledIds());
  }

  private offeredOriginals(): Set<string> {
    const originals = new Map(this.zebronCourses().map((course) => [course.id, this.originalId(course)]));
    return new Set([...this.enabledIds()].map((id) => originals.get(id) ?? id));
  }

  protected toggleZebron(courseId: string): void {
    const next = new Set(this.zebronSelection());
    if (next.has(courseId)) {
      next.delete(courseId);
    } else {
      next.add(courseId);
    }
    this.zebronSelection.set(next);
    this.zebronAssigned.set(0);
  }

  protected selectShownZebron(selected: boolean): void {
    const next = new Set(this.zebronSelection());
    for (const course of this.shownZebronCourses()) {
      if (selected) {
        next.add(this.originalId(course));
      } else {
        next.delete(this.originalId(course));
      }
    }
    this.zebronSelection.set(next);
    this.zebronAssigned.set(0);
  }

  protected async saveZebronCourses(): Promise<void> {
    const organizationId = this.context.organizationId;
    const user = this.auth.firebaseUser();
    if (!organizationId || !user) return;

    // Keep only courses that still exist and are published.
    const published = new Set(this.zebronCourses().map((course) => course.id));
    const ids = [...this.zebronSelection()].filter((id) => published.has(id));

    this.zebronSaving.set(true);
    this.zebronError.set(null);
    try {
      // Removing a course somebody was asked to take: say so once, then save on the second press.
      const kept = new Set(ids);
      const removed = [...this.offeredOriginals()].filter((id) => published.has(id) && !kept.has(id)).flatMap(courseCopies);
      if (removed.length && !this.zebronAssigned()) {
        const count = await this.assignments.countForCourses(organizationId, removed);
        if (count) {
          this.zebronAssigned.set(count);
          return;
        }
      }
      await this.service.setEnabledPlatformCourseIds(organizationId, ids, user.uid);
      this.enabledIds.set(new Set(ids));
      this.zebronDialogOpen.set(false);
    } catch (error) {
      this.logger.error('CourseManageComponent', 'Could not save the Zebron courses offered to members.', error);
      this.zebronError.set('The selection could not be saved. Try again.');
    } finally {
      this.zebronSaving.set(false);
    }
  }

  private async load(): Promise<void> {
    try {
      this.courses.set(await this.service.listAll(this.context.organizationId));
    } catch (error) {
      this.logger.error('CourseManageComponent', 'Could not list courses.', error);
      this.error.set('Courses could not be loaded. Try again.');
    } finally {
      this.loading.set(false);
    }
  }

  // ---------- Delete ----------

  protected readonly confirmDelete = signal<Course | null>(null);
  protected readonly deletingId = signal<string | null>(null);
  protected readonly deleteMessage = signal<{ text: string; title: string; error: boolean } | null>(null);

  /**
   * Same rule as the course builder and firestore.rules: managers and above
   * (platform administrators for Zebron courses) delete any course; staff
   * only drafts and courses in review.
   */
  protected canDelete(course: Course): boolean {
    return this.canPublish() || (!!this.context.organizationId && course.status !== 'published');
  }

  protected askDelete(course: Course): void {
    this.deleteMessage.set(null);
    this.confirmDelete.set(course);
  }

  protected async deleteCourse(course: Course): Promise<void> {
    this.confirmDelete.set(null);
    this.deletingId.set(course.id);
    try {
      await this.service.deleteCourse(this.context.organizationId, course.id);
      this.courses.set(this.courses().filter((item) => item.id !== course.id));
      this.deleteMessage.set({ text: '"{0}" was deleted.', title: course.title, error: false });
    } catch (error) {
      this.logger.error('CourseManageComponent', 'Could not delete the course.', error);
      this.deleteMessage.set({ text: '"{0}" could not be deleted. Try again.', title: course.title, error: true });
    } finally {
      this.deletingId.set(null);
    }
  }

  // ---------- Share link ----------

  /**
   * Share a published course's page: the phone's share sheet where there is
   * one, otherwise the link is copied. Organization courses open only for
   * the organization's members.
   */
  protected async shareLink(course: Course): Promise<void> {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}${this.context.basePath}/${encodeURIComponent(course.id)}`;
    this.deleteMessage.set(null);

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: course.title, url });
        return;
      } catch (error) {
        if ((error as { name?: string } | null)?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      this.deleteMessage.set({ text: 'Link to "{0}" copied.', title: course.title, error: false });
    } catch {
      window.prompt(this.i18n.t('Copy this link'), url);
    }
  }

  // ---------- Duplicate ----------

  protected readonly duplicatingId = signal<string | null>(null);
  protected readonly duplicateError = signal<string | null>(null);

  /** Copy a course and its lessons into a new draft, then open it in the builder. */
  protected async duplicate(course: Course): Promise<void> {
    const user = this.auth.firebaseUser();
    if (!user || this.duplicatingId()) return;

    this.duplicatingId.set(course.id);
    this.duplicateError.set(null);
    try {
      const id = await this.service.duplicateCourse(this.context.organizationId, course.id, {
        id: user.uid,
        name: user.displayName || user.email || '',
      });
      await this.router.navigate([this.context.basePath, 'manage', id]);
    } catch (error) {
      this.logger.error('CourseManageComponent', 'Could not duplicate the course.', error);
      this.duplicateError.set('The course could not be duplicated. Try again.');
    } finally {
      this.duplicatingId.set(null);
    }
  }

  protected cover(course: Course): string {
    return COURSE_COVERS[course.cover] ?? COURSE_COVERS.teal;
  }

  protected status(course: Course): { label: string; classes: string } {
    return STATUS[course.status] ?? STATUS['draft'];
  }

  protected minutes(course: Course): string {
    return formatMinutes(course.estimatedMinutes);
  }

  protected submitted(course: Course): string {
    return courseDate(course.review?.submittedAt ?? null, this.locale());
  }

  protected updated(course: Course): string {
    return courseDate(course.updatedAt, this.locale());
  }

  // ---------- Assignments ----------

  protected openAssign(course: Course): void {
    this.assignCourse.set(course);
    this.assignLessonId.set('');
    this.assignDue.set('');
    this.assignRequired.set(true);
    this.assignNote.set('');
    this.assignError.set(null);
    this.selectedPeople.set(new Set());
    this.peopleQuery.set('');
    this.existingAssignments.set([]);
    void this.loadDirectory();
    void this.loadExisting(course);
  }

  protected closeAssign(): void {
    this.assignCourse.set(null);
  }

  protected togglePerson(userId: string): void {
    const next = new Set(this.selectedPeople());
    if (next.has(userId)) {
      next.delete(userId);
    } else {
      next.add(userId);
    }
    this.selectedPeople.set(next);
  }

  protected selectAllShown(): void {
    const next = new Set(this.selectedPeople());
    for (const person of this.shownPeople()) {
      next.add(person.userId);
    }
    this.selectedPeople.set(next);
  }

  /** Shown next to people who already have this course (or the chosen lesson). */
  protected assignedLabel(userId: string): string | null {
    const lessonId = this.assignLessonId() || null;
    return this.existingAssignments().some((item) => item.userId === userId && item.lessonId === lessonId) ? 'Assigned' : null;
  }

  protected dueLabel(date: Date): string {
    return date.toLocaleDateString(this.locale(), { month: 'short', day: 'numeric', year: 'numeric' });
  }

  protected async saveAssign(course: Course): Promise<void> {
    const organizationId = this.context.organizationId;
    const user = this.auth.firebaseUser();
    if (!organizationId || !user || !this.selectedPeople().size) {
      return;
    }

    const lessonId = this.assignLessonId() || null;
    const lesson = lessonId ? course.modules.flatMap((module) => module.lessons).find((item) => item.id === lessonId) ?? null : null;
    const byId = new Map(this.directory().map((person) => [person.userId, person]));
    const profile = this.auth.user() as { displayName?: string } | null;

    this.assignSaving.set(true);
    this.assignError.set(null);

    try {
      await this.assignments.assign(
        organizationId,
        [...this.selectedPeople()].map((userId) => ({
          userId,
          userName: byId.get(userId)?.displayName || byId.get(userId)?.email || userId,
        })),
        {
          courseId: course.id,
          courseTitle: course.title,
          cover: course.cover,
          lessonId: lesson?.id ?? null,
          lessonTitle: lesson?.title ?? null,
          dueAt: dueDateFromInput(this.assignDue()),
          required: this.assignRequired(),
          note: this.assignNote(),
        },
        { uid: user.uid, name: profile?.displayName || user.displayName || user.email || '' },
      );
      this.selectedPeople.set(new Set());
      await this.loadExisting(course);
    } catch (error) {
      this.logger.error('CourseManageComponent', 'Could not assign the course.', error);
      this.assignError.set('The course could not be assigned. Try again.');
    } finally {
      this.assignSaving.set(false);
    }
  }

  protected async removeAssignment(assignment: CourseAssignment): Promise<void> {
    const organizationId = this.context.organizationId;
    if (!organizationId) {
      return;
    }

    try {
      await this.assignments.remove(organizationId, assignment.id);
      this.existingAssignments.set(this.existingAssignments().filter((item) => item.id !== assignment.id));
    } catch (error) {
      this.logger.error('CourseManageComponent', 'Could not remove the assignment.', error);
      this.assignError.set('The assignment could not be removed. Try again.');
    }
  }

  private async loadExisting(course: Course): Promise<void> {
    if (!this.context.organizationId) {
      return;
    }
    try {
      this.existingAssignments.set(await this.assignments.listForCourse(this.context.organizationId, course.id));
    } catch (error) {
      this.logger.error('CourseManageComponent', 'Could not load assignments.', error);
    }
  }

  private async loadDirectory(): Promise<void> {
    if (this.directory().length || !this.context.organizationId) {
      return;
    }

    this.directoryLoading.set(true);
    try {
      const callable = httpsCallable<{ organizationId: string }, { members: DirectoryEntry[] }>(
        firebaseFunctions,
        'getOrganizationMemberDirectory',
      );
      this.directory.set((await callable({ organizationId: this.context.organizationId })).data.members ?? []);
    } catch (error) {
      this.logger.error('CourseManageComponent', 'Member directory unavailable.', error);
      this.assignError.set('People could not be loaded. Try again.');
    } finally {
      this.directoryLoading.set(false);
    }
  }
}
