import { Component, ElementRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { AuthService } from '../../../../core/services/auth.service';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { PageTitleService } from '../../../../core/services/page-title.service';
import { CourseStore } from '../../../courses/course.store';
import { hasCertificate } from '../../../courses/course.model';
import { CommunityUser } from '../../models/community-user.model';
import {
  LANGUAGE_LEVELS,
  LANGUAGE_LEVEL_LABELS,
  OPEN_TO,
  OPEN_TO_LABELS,
  OpenTo,
  PROFILE_LIMITS,
  ProfessionalProfile,
  cleanProfessionalProfile,
  emptyEducation,
  emptyExperience,
  emptyPortfolioItem,
  emptyProfessionalProfile,
  profileCompleteness,
  splitTags,
} from '../../models/professional-profile';
import { CommunityUserService } from '../../services/community-user.service';

/** Shared input classes. */
const FIELD =
  'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-[#032D42] focus:border-[#007979] focus:outline-none focus:ring-2 focus:ring-[#007979]/20';

/**
 * The signed-in member edits their professional profile
 * (/community/profile/edit): headline, open to, experience, education,
 * skills, languages, portfolio, interests and the Zebron certificates to
 * show. Photo, About and location stay in My Profile (/profile).
 * Plan: docs/PROFESSIONAL-NETWORK-PLAN.md, step 1a.
 */
@Component({
  selector: 'app-professional-profile-editor',
  standalone: true,
  imports: [FormsModule, RouterLink, MatIconModule, TranslatePipe],
  template: `
    <main class="mx-auto mt-16 max-w-3xl px-3 pb-28 pt-4 sm:px-6">
      <div #top class="flex scroll-mt-24 flex-wrap items-start justify-between gap-3">
        <div>
          <h1 class="text-2xl font-black text-[#032D42]">{{ 'Your professional profile' | t }}</h1>
          <p class="mt-1 text-sm text-gray-600">{{ 'What members see on your Community profile: your work, studies, skills and languages.' | t }}</p>
        </div>
        @if (userId()) {
          <a #viewProfile [routerLink]="['/community/users', userId()]" class="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-[#032D42] hover:border-[#007979] hover:text-[#007979]">
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">visibility</mat-icon>
            {{ 'View my profile' | t }}
          </a>
        }
      </div>

      @if (loading()) {
        <p class="mt-8 text-sm text-gray-600">{{ 'Loading…' | t }}</p>
      } @else if (loadError()) {
        <p class="mt-8 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{{ loadError() | t }}</p>
      } @else {
        <!-- Completeness -->
        <section class="mt-5 rounded-2xl border border-gray-200 bg-white p-4" aria-labelledby="pp-complete">
          <div class="flex items-center justify-between gap-3">
            <h2 id="pp-complete" class="text-sm font-bold text-[#032D42]">{{ 'Profile {0}% complete' | t: [completeness().percent] }}</h2>
            <a routerLink="/profile" class="text-sm font-semibold text-[#007979] hover:underline">{{ 'Photo, About and location' | t }}</a>
          </div>
          <div class="mt-2 h-2 overflow-hidden rounded-full bg-gray-100" role="progressbar" [attr.aria-valuenow]="completeness().percent" aria-valuemin="0" aria-valuemax="100">
            <div class="h-full rounded-full bg-[#007979] transition-all" [style.width.%]="completeness().percent"></div>
          </div>
          @if (completeness().percent < 100) {
            <ul class="mt-3 flex flex-wrap gap-2">
              @for (step of completeness().steps; track step.key) {
                @if (!step.done) {
                  <li><a [routerLink]="step.link" class="block rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100">{{ step.label | t }}</a></li>
                }
              }
            </ul>
          }
        </section>

        <!-- Headline and open to -->
        <section class="mt-4 rounded-2xl border border-gray-200 bg-white p-4" aria-labelledby="pp-headline">
          <h2 id="pp-headline" class="text-base font-bold text-[#032D42]">{{ 'Headline' | t }}</h2>
          <label class="mt-2 block text-sm text-gray-700">
            <span class="sr-only">{{ 'Headline' | t }}</span>
            <input [class]="field" [(ngModel)]="model.headline" (ngModelChange)="touch()" name="headline" [maxlength]="limits.headline"
              [placeholder]="'For example: Angular developer · Douala' | t" />
          </label>
          <p class="mt-1 text-right text-xs text-gray-500">{{ model.headline.length }}/{{ limits.headline }}</p>

          <h3 class="mt-3 text-sm font-semibold text-[#032D42]">{{ 'Open to' | t }}</h3>
          <div class="mt-2 flex flex-wrap gap-2">
            @for (option of openToOptions; track option) {
              <button type="button" (click)="toggleOpenTo(option)" [attr.aria-pressed]="model.openTo.includes(option)"
                class="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-semibold transition"
                [class]="model.openTo.includes(option) ? 'border-[#007979] bg-[#E5F4F4] text-[#007979]' : 'border-gray-300 text-gray-700 hover:border-[#007979]'">
                @if (model.openTo.includes(option)) { <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">check</mat-icon> }
                {{ openToLabels[option] | t }}
              </button>
            }
          </div>

          <label class="mt-4 flex items-start gap-2 text-sm text-gray-700">
            <input type="checkbox" class="mt-0.5 h-4 w-4 accent-[#007979]" name="locationShown"
              [ngModel]="!model.hideLocation" (ngModelChange)="model.hideLocation = !$event; touch()" />
            <span>
              <span class="font-semibold text-[#032D42]">{{ 'Show my city and country' | t }}</span>
              <span class="block text-xs text-gray-500">{{ 'Under your name on your profile. When hidden, members cannot find you by place either.' | t }}</span>
            </span>
          </label>

          <label class="mt-3 flex items-start gap-2 text-sm text-gray-700">
            <input type="checkbox" class="mt-0.5 h-4 w-4 accent-[#007979]" name="listedInPeople"
              [ngModel]="!model.hiddenFromPeople" (ngModelChange)="model.hiddenFromPeople = !$event; touch()" />
            <span>
              <span class="font-semibold text-[#032D42]">{{ 'Show me in the people directory' | t }}</span>
              <span class="block text-xs text-gray-500">{{ 'Signed-in members can find you by name, skill, city and country. Your profile stays open to people who have its link.' | t }}</span>
            </span>
          </label>
        </section>

        <!-- Experience -->
        <section class="mt-4 rounded-2xl border border-gray-200 bg-white p-4" aria-labelledby="pp-experience">
          <div class="flex items-center justify-between gap-3">
            <h2 id="pp-experience" class="text-base font-bold text-[#032D42]">{{ 'Experience' | t }}</h2>
            @if (model.experience.length < limits.experience) {
              <button type="button" (click)="addExperience()" class="inline-flex items-center gap-1 text-sm font-semibold text-[#007979] hover:underline">
                <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">add</mat-icon>{{ 'Add' | t }}
              </button>
            }
          </div>
          @for (item of model.experience; track $index; let i = $index) {
            <fieldset class="mt-3 rounded-xl border border-gray-200 p-3">
              <legend class="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">{{ 'Job {0}' | t: [i + 1] }}</legend>
              <div class="grid gap-3 sm:grid-cols-2">
                <label class="block text-sm text-gray-700">{{ 'Job title' | t }}
                  <input [class]="field" [(ngModel)]="item.title" (ngModelChange)="touch()" [name]="'exp-title-' + i" [maxlength]="limits.shortText" />
                </label>
                <label class="block text-sm text-gray-700">{{ 'Company or organization' | t }}
                  <input [class]="field" [(ngModel)]="item.organization" (ngModelChange)="touch()" [name]="'exp-org-' + i" [maxlength]="limits.shortText" />
                </label>
                <label class="block text-sm text-gray-700">{{ 'Place' | t }}
                  <input [class]="field" [(ngModel)]="item.place" (ngModelChange)="touch()" [name]="'exp-place-' + i" [maxlength]="limits.shortText" [placeholder]="'Douala, Cameroon' | t" />
                </label>
                <div class="grid grid-cols-2 gap-2">
                  <label class="block text-sm text-gray-700">{{ 'From' | t }}
                    <input type="month" [class]="field" [(ngModel)]="item.start" (ngModelChange)="touch()" [name]="'exp-start-' + i" placeholder="2024-01" />
                  </label>
                  <label class="block text-sm text-gray-700">{{ 'To' | t }}
                    <input type="month" [class]="field" [(ngModel)]="item.end" (ngModelChange)="touch()" [name]="'exp-end-' + i" placeholder="2025-06" />
                  </label>
                </div>
              </div>
              <p class="mt-1 text-xs text-gray-500">{{ 'Leave "To" empty for your current job.' | t }}</p>
              <label class="mt-2 block text-sm text-gray-700">{{ 'What you did' | t }}
                <textarea [class]="field" rows="3" [(ngModel)]="item.description" (ngModelChange)="touch()" [name]="'exp-desc-' + i" [maxlength]="limits.description"></textarea>
              </label>
              <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
              <button type="button" (click)="remove(model.experience, i)" class="inline-flex items-center gap-1 text-sm font-semibold text-red-700 hover:underline">
                <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">delete</mat-icon>{{ 'Remove' | t }}
              </button>
              <label class="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                <span>{{ (item.hidden ? 'Hidden from others' : 'Shown on my profile') | t }}</span>
                <input type="checkbox" role="switch" class="peer sr-only" [ngModel]="!item.hidden" (ngModelChange)="item.hidden = !$event; touch()" [name]="'exp-shown-' + i" />
                <span aria-hidden="true" class="relative h-6 w-11 rounded-full bg-gray-300 transition after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-[#007979] peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-[#007979] peer-focus-visible:ring-offset-2"></span>
              </label>
              </div>
            </fieldset>
          } @empty {
            <p class="mt-2 text-sm text-gray-500">{{ 'Add the jobs, internships or volunteering you have done.' | t }}</p>
          }
        </section>

        <!-- Education -->
        <section class="mt-4 rounded-2xl border border-gray-200 bg-white p-4" aria-labelledby="pp-education">
          <div class="flex items-center justify-between gap-3">
            <h2 id="pp-education" class="text-base font-bold text-[#032D42]">{{ 'Education' | t }}</h2>
            @if (model.education.length < limits.education) {
              <button type="button" (click)="addEducation()" class="inline-flex items-center gap-1 text-sm font-semibold text-[#007979] hover:underline">
                <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">add</mat-icon>{{ 'Add' | t }}
              </button>
            }
          </div>
          @for (item of model.education; track $index; let i = $index) {
            <fieldset class="mt-3 rounded-xl border border-gray-200 p-3">
              <legend class="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">{{ 'School {0}' | t: [i + 1] }}</legend>
              <div class="grid gap-3 sm:grid-cols-2">
                <label class="block text-sm text-gray-700">{{ 'School or university' | t }}
                  <input [class]="field" [(ngModel)]="item.school" (ngModelChange)="touch()" [name]="'edu-school-' + i" [maxlength]="limits.shortText" />
                </label>
                <label class="block text-sm text-gray-700">{{ 'Degree or diploma' | t }}
                  <input [class]="field" [(ngModel)]="item.degree" (ngModelChange)="touch()" [name]="'edu-degree-' + i" [maxlength]="limits.shortText" [placeholder]="'Licence, Master, BTS…' | t" />
                </label>
                <label class="block text-sm text-gray-700">{{ 'Field of study' | t }}
                  <input [class]="field" [(ngModel)]="item.field" (ngModelChange)="touch()" [name]="'edu-field-' + i" [maxlength]="limits.shortText" />
                </label>
                <div class="grid grid-cols-2 gap-2">
                  <label class="block text-sm text-gray-700">{{ 'From (year)' | t }}
                    <input inputmode="numeric" [class]="field" [(ngModel)]="item.startYear" (ngModelChange)="touch()" [name]="'edu-start-' + i" maxlength="4" placeholder="2019" />
                  </label>
                  <label class="block text-sm text-gray-700">{{ 'To (year)' | t }}
                    <input inputmode="numeric" [class]="field" [(ngModel)]="item.endYear" (ngModelChange)="touch()" [name]="'edu-end-' + i" maxlength="4" placeholder="2022" />
                  </label>
                </div>
              </div>
              <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
              <button type="button" (click)="remove(model.education, i)" class="inline-flex items-center gap-1 text-sm font-semibold text-red-700 hover:underline">
                <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">delete</mat-icon>{{ 'Remove' | t }}
              </button>
              <label class="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700">
                <span>{{ (item.hidden ? 'Hidden from others' : 'Shown on my profile') | t }}</span>
                <input type="checkbox" role="switch" class="peer sr-only" [ngModel]="!item.hidden" (ngModelChange)="item.hidden = !$event; touch()" [name]="'edu-shown-' + i" />
                <span aria-hidden="true" class="relative h-6 w-11 rounded-full bg-gray-300 transition after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-[#007979] peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-[#007979] peer-focus-visible:ring-offset-2"></span>
              </label>
              </div>
            </fieldset>
          } @empty {
            <p class="mt-2 text-sm text-gray-500">{{ 'Add your schools, universities and training.' | t }}</p>
          }
        </section>

        <!-- Skills -->
        <section class="mt-4 rounded-2xl border border-gray-200 bg-white p-4" aria-labelledby="pp-skills">
          <h2 id="pp-skills" class="text-base font-bold text-[#032D42]">{{ 'Skills' | t }}</h2>
          <ul class="mt-2 flex flex-wrap gap-2">
            @for (skill of model.skills; track skill; let i = $index) {
              <li class="inline-flex items-center gap-1 rounded-full bg-[#E5F4F4] py-1 pl-3 pr-1 text-sm font-semibold text-[#032D42]">
                {{ skill }}
                <button type="button" (click)="remove(model.skills, i)" [attr.aria-label]="'Remove {0}' | t: [skill]" class="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white">
                  <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">close</mat-icon>
                </button>
              </li>
            }
          </ul>
          @if (model.skills.length < limits.skills) {
            <div class="mt-2 flex gap-2">
              <label class="min-w-0 flex-1">
                <span class="sr-only">{{ 'Add skills' | t }}</span>
                <input [class]="field" [(ngModel)]="skillDraft" name="skill-draft" (keydown.enter)="$event.preventDefault(); addTags('skills')"
                  [placeholder]="'Angular, Accounting, Plumbing…' | t" />
              </label>
              <button type="button" (click)="addTags('skills')" class="mt-1 shrink-0 rounded-lg border border-[#007979] px-3 text-sm font-semibold text-[#007979] hover:bg-[#E5F4F4]">{{ 'Add' | t }}</button>
            </div>
            <p class="mt-1 text-xs text-gray-500">{{ 'Separate several with commas.' | t }}</p>
          }
        </section>

        <!-- Languages -->
        <section class="mt-4 rounded-2xl border border-gray-200 bg-white p-4" aria-labelledby="pp-languages">
          <div class="flex items-center justify-between gap-3">
            <h2 id="pp-languages" class="text-base font-bold text-[#032D42]">{{ 'Languages' | t }}</h2>
            @if (model.languages.length < limits.languages) {
              <button type="button" (click)="addLanguage()" class="inline-flex items-center gap-1 text-sm font-semibold text-[#007979] hover:underline">
                <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">add</mat-icon>{{ 'Add' | t }}
              </button>
            }
          </div>
          @for (item of model.languages; track $index; let i = $index) {
            <div class="mt-2 flex items-end gap-2">
              <label class="min-w-0 flex-1 text-sm text-gray-700">{{ 'Language' | t }}
                <input [class]="field" [(ngModel)]="item.name" (ngModelChange)="touch()" [name]="'lang-name-' + i" maxlength="40" [placeholder]="'Français' | t" />
              </label>
              <label class="w-40 text-sm text-gray-700">{{ 'Level' | t }}
                <select [class]="field" [(ngModel)]="item.level" (ngModelChange)="touch()" [name]="'lang-level-' + i">
                  @for (level of languageLevels; track level) {
                    <option [value]="level">{{ languageLevelLabels[level] | t }}</option>
                  }
                </select>
              </label>
              <button type="button" (click)="remove(model.languages, i)" [attr.aria-label]="'Remove' | t" class="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-red-700 hover:bg-red-50">
                <mat-icon aria-hidden="true">delete</mat-icon>
              </button>
            </div>
          } @empty {
            <p class="mt-2 text-sm text-gray-500">{{ 'French, English, Pidgin, Duala, Ewondo…' | t }}</p>
          }
        </section>

        <!-- Portfolio -->
        <section class="mt-4 rounded-2xl border border-gray-200 bg-white p-4" aria-labelledby="pp-portfolio">
          <div class="flex items-center justify-between gap-3">
            <h2 id="pp-portfolio" class="text-base font-bold text-[#032D42]">{{ 'Portfolio' | t }}</h2>
            @if (model.portfolio.length < limits.portfolio) {
              <button type="button" (click)="addPortfolio()" class="inline-flex items-center gap-1 text-sm font-semibold text-[#007979] hover:underline">
                <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">add</mat-icon>{{ 'Add' | t }}
              </button>
            }
          </div>
          @for (item of model.portfolio; track $index; let i = $index) {
            <fieldset class="mt-3 rounded-xl border border-gray-200 p-3">
              <legend class="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">{{ 'Work {0}' | t: [i + 1] }}</legend>
              <div class="grid gap-3 sm:grid-cols-2">
                <label class="block text-sm text-gray-700">{{ 'Title' | t }}
                  <input [class]="field" [(ngModel)]="item.title" (ngModelChange)="touch()" [name]="'pf-title-' + i" [maxlength]="limits.shortText" />
                </label>
                <label class="block text-sm text-gray-700">{{ 'Link' | t }}
                  <input type="url" inputmode="url" [class]="field" [(ngModel)]="item.url" (ngModelChange)="touch()" [name]="'pf-url-' + i" [maxlength]="limits.url" placeholder="https://" />
                </label>
              </div>
              <label class="mt-2 block text-sm text-gray-700">{{ 'Short description' | t }}
                <textarea [class]="field" rows="2" [(ngModel)]="item.description" (ngModelChange)="touch()" [name]="'pf-desc-' + i" [maxlength]="limits.portfolioDescription"></textarea>
              </label>
              <button type="button" (click)="remove(model.portfolio, i)" class="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-red-700 hover:underline">
                <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">delete</mat-icon>{{ 'Remove' | t }}
              </button>
            </fieldset>
          } @empty {
            <p class="mt-2 text-sm text-gray-500">{{ 'Links to websites, designs, articles or videos of your work.' | t }}</p>
          }
        </section>

        <!-- Certificates -->
        <section class="mt-4 rounded-2xl border border-gray-200 bg-white p-4" aria-labelledby="pp-certificates">
          <h2 id="pp-certificates" class="text-base font-bold text-[#032D42]">{{ 'Zebron certificates' | t }}</h2>
          <p class="mt-1 text-sm text-gray-600">{{ 'Choose the certificates to show. Members can check each one.' | t }}</p>
          @if (myCertificates().length) {
            <ul class="mt-2 divide-y divide-gray-100">
              @for (certificate of myCertificates(); track certificate.code) {
                <li>
                  <label class="flex cursor-pointer items-center gap-3 py-2 text-sm text-[#032D42]">
                    <input type="checkbox" class="h-4 w-4 accent-[#007979]" [checked]="model.credentials.includes(certificate.code)" (change)="toggleCredential(certificate.code)" />
                    <span class="min-w-0 flex-1 font-semibold">{{ certificate.title }}</span>
                    <span class="shrink-0 font-mono text-xs text-gray-500">{{ certificate.code }}</span>
                  </label>
                </li>
              }
            </ul>
          } @else {
            <p class="mt-2 text-sm text-gray-500">
              {{ 'Pass the final exam of a course to earn a certificate.' | t }}
              <a routerLink="/courses" class="font-semibold text-[#007979] hover:underline">{{ 'Browse courses' | t }}</a>
            </p>
          }
        </section>

        <!-- Interests -->
        <section class="mt-4 rounded-2xl border border-gray-200 bg-white p-4" aria-labelledby="pp-interests">
          <h2 id="pp-interests" class="text-base font-bold text-[#032D42]">{{ 'Professional interests' | t }}</h2>
          <ul class="mt-2 flex flex-wrap gap-2">
            @for (interest of model.interests; track interest; let i = $index) {
              <li class="inline-flex items-center gap-1 rounded-full bg-gray-100 py-1 pl-3 pr-1 text-sm font-semibold text-[#032D42]">
                {{ interest }}
                <button type="button" (click)="remove(model.interests, i)" [attr.aria-label]="'Remove {0}' | t: [interest]" class="flex h-6 w-6 items-center justify-center rounded-full hover:bg-white">
                  <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">close</mat-icon>
                </button>
              </li>
            }
          </ul>
          @if (model.interests.length < limits.interests) {
            <div class="mt-2 flex gap-2">
              <label class="min-w-0 flex-1">
                <span class="sr-only">{{ 'Add interests' | t }}</span>
                <input [class]="field" [(ngModel)]="interestDraft" name="interest-draft" (keydown.enter)="$event.preventDefault(); addTags('interests')"
                  [placeholder]="'Fintech, Agriculture, Education…' | t" />
              </label>
              <button type="button" (click)="addTags('interests')" class="mt-1 shrink-0 rounded-lg border border-[#007979] px-3 text-sm font-semibold text-[#007979] hover:bg-[#E5F4F4]">{{ 'Add' | t }}</button>
            </div>
          }
        </section>

        <!-- Save bar: above the phone bottom bar (--zb-app-nav-offset). Save is
             on the left: the help assistant's button sits bottom right. -->
        <div class="fixed inset-x-0 z-30 border-t border-gray-200 bg-white/95 px-3 py-3 backdrop-blur" style="bottom: var(--zb-app-nav-offset, 0px)">
          <div class="mx-auto flex max-w-3xl items-center gap-3">
            <button type="button" (click)="save()" [disabled]="saving() || !dirty()"
              class="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#007979] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#032D42] disabled:cursor-not-allowed disabled:opacity-50">
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">{{ saving() ? 'hourglass_top' : 'save' }}</mat-icon>
              {{ (saving() ? 'Saving…' : 'Save') | t }}
            </button>
            <p class="min-w-0 truncate text-sm text-gray-600" aria-live="polite">{{ (dirty() ? 'Unsaved changes' : 'All changes saved') | t }}</p>
          </div>
        </div>
      }
    </main>
  `,
})
export class ProfessionalProfileEditorComponent {
  private readonly auth = inject(AuthService);
  private readonly users = inject(CommunityUserService);
  private readonly courses = inject(CourseStore);
  private readonly toast = inject(HotToastService);
  /** The page title and "View my profile": shown again after a save. */
  private readonly top = viewChild<ElementRef<HTMLElement>>('top');
  private readonly viewProfile = viewChild<ElementRef<HTMLAnchorElement>>('viewProfile');
  private readonly i18n = inject(I18nService);

  protected readonly field = FIELD;
  protected readonly limits = PROFILE_LIMITS;
  protected readonly openToOptions = OPEN_TO;
  protected readonly openToLabels = OPEN_TO_LABELS;
  protected readonly languageLevels = LANGUAGE_LEVELS;
  protected readonly languageLevelLabels = LANGUAGE_LEVEL_LABELS;

  /** The form's working copy (mutated by ngModel; `version` tracks changes). */
  protected model: ProfessionalProfile = emptyProfessionalProfile();
  private readonly version = signal(0);
  protected readonly dirty = signal(false);
  protected readonly saving = signal(false);
  protected readonly loading = signal(true);
  protected readonly loadError = signal('');
  protected readonly userId = signal('');
  private readonly basics = signal<Pick<CommunityUser, 'photoUrl' | 'bio' | 'city' | 'currentCountry'>>({});

  protected skillDraft = '';
  protected interestDraft = '';

  protected readonly completeness = computed(() => {
    this.version();
    return profileCompleteness(cleanProfessionalProfile(this.model), this.basics());
  });

  /** The member's course certificates (code and course title). */
  protected readonly myCertificates = computed(() =>
    this.courses
      .completed()
      .map((record) => ({ record, exam: this.courses.exams()[record.id] }))
      .filter(({ record, exam }) => hasCertificate(record, exam) && !!exam?.certificateCode)
      .map(({ record, exam }) => ({ code: exam!.certificateCode as string, title: record.courseTitle })),
  );

  constructor() {
    inject(PageTitleService).setTitle('Professional profile');
    effect(() => {
      const uid = this.auth.firebaseUser()?.uid ?? '';
      untracked(() => {
        if (!uid) return;
        this.userId.set(uid);
        void this.load(uid);
        void this.courses.loadProgress();
      });
    });
  }

  private async load(uid: string): Promise<void> {
    this.loading.set(true);
    this.loadError.set('');
    try {
      const user = await this.users.getUserById(uid);
      this.model = structuredClone(user?.professional ?? emptyProfessionalProfile());
      this.basics.set({ photoUrl: user?.photoUrl, bio: user?.bio, city: user?.city, currentCountry: user?.currentCountry });
      this.dirty.set(false);
      this.version.update((value) => value + 1);
    } catch (error) {
      console.error('[ProfessionalProfileEditor] Load failed:', error);
      this.loadError.set('Your profile could not be loaded. Check your connection and try again.');
    } finally {
      this.loading.set(false);
    }
  }

  protected touch(): void {
    this.dirty.set(true);
    this.version.update((value) => value + 1);
  }

  protected toggleOpenTo(option: OpenTo): void {
    this.model.openTo = this.model.openTo.includes(option)
      ? this.model.openTo.filter((value) => value !== option)
      : [...this.model.openTo, option];
    this.touch();
  }

  protected toggleCredential(code: string): void {
    this.model.credentials = this.model.credentials.includes(code)
      ? this.model.credentials.filter((value) => value !== code)
      : [...this.model.credentials, code].slice(0, PROFILE_LIMITS.credentials);
    this.touch();
  }

  protected addExperience(): void {
    this.model.experience.push(emptyExperience());
    this.touch();
  }

  protected addEducation(): void {
    this.model.education.push(emptyEducation());
    this.touch();
  }

  protected addLanguage(): void {
    this.model.languages.push({ name: '', level: 'conversational' });
    this.touch();
  }

  protected addPortfolio(): void {
    this.model.portfolio.push(emptyPortfolioItem());
    this.touch();
  }

  protected remove(items: unknown[], index: number): void {
    items.splice(index, 1);
    this.touch();
  }

  /** Adds the skills or interests typed in the box (comma-separated). */
  protected addTags(kind: 'skills' | 'interests'): void {
    const draft = kind === 'skills' ? this.skillDraft : this.interestDraft;
    const max = kind === 'skills' ? PROFILE_LIMITS.skills : PROFILE_LIMITS.interests;
    const length = kind === 'skills' ? PROFILE_LIMITS.skill : PROFILE_LIMITS.interest;
    const existing = new Set(this.model[kind].map((value) => value.toLocaleLowerCase()));
    for (const tag of splitTags(draft)) {
      const value = tag.slice(0, length);
      if (this.model[kind].length >= max || existing.has(value.toLocaleLowerCase())) continue;
      existing.add(value.toLocaleLowerCase());
      this.model[kind].push(value);
    }
    if (kind === 'skills') this.skillDraft = '';
    else this.interestDraft = '';
    this.touch();
  }

  protected async save(): Promise<void> {
    const uid = this.userId();
    if (!uid || this.saving()) return;
    // A skill or interest still in its box is kept too.
    if (this.skillDraft.trim()) this.addTags('skills');
    if (this.interestDraft.trim()) this.addTags('interests');

    const dropped = this.droppedItems();
    this.saving.set(true);
    try {
      this.model = structuredClone(await this.users.updateProfessionalProfile(uid, this.model));
      this.dirty.set(false);
      this.version.update((value) => value + 1);
      this.toast.success(this.i18n.t('Your professional profile is saved.'));
      if (dropped) this.toast.info(this.i18n.t(dropped));
      this.showTop();
    } catch (error) {
      console.error('[ProfessionalProfileEditor] Save failed:', error);
      this.toast.error(this.i18n.t('Your profile could not be saved. Check your connection and try again.'));
    } finally {
      this.saving.set(false);
    }
  }

  /** Back to the top after a save, with "View my profile" focused (keyboard and screen readers). */
  private showTop(): void {
    const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.top()?.nativeElement.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    this.viewProfile()?.nativeElement.focus({ preventScroll: true });
  }

  /** Why some items will not be kept (cleanProfessionalProfile drops them). */
  private droppedItems(): string {
    const cleaned = cleanProfessionalProfile(this.model);
    if (cleaned.portfolio.length < this.model.portfolio.filter((item) => item.title || item.url).length) {
      return 'Portfolio items need a title and a valid link; the others were not kept.';
    }
    if (
      cleaned.experience.length < this.model.experience.filter((item) => Object.values(item).some(Boolean)).length ||
      cleaned.education.length < this.model.education.filter((item) => Object.values(item).some(Boolean)).length
    ) {
      return 'Items without a title or school were not kept.';
    }
    return '';
  }
}
