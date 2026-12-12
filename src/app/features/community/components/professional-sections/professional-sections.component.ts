import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { doc, getDoc, Timestamp } from 'firebase/firestore';

import { firestore } from '../../../../core/services/firebase-config';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { LocalizationService } from '../../../../core/services/localization.service';
import { CommunityUser } from '../../models/community-user.model';
import { SkillEndorsement, skillKey, tallyEndorsements, toggleSkill } from '../../models/skill-endorsements';
import { SkillEndorsementService } from '../../services/skill-endorsement.service';
import { AuthService } from '../../../../core/services/auth.service';
import { HotToastService } from '@ngxpert/hot-toast';
import {
  LANGUAGE_LEVEL_LABELS,
  OPEN_TO_LABELS,
  emptyProfessionalProfile,
  formatMonth,
  profileCompleteness,
  sortEducation,
  sortExperience,
} from '../../models/professional-profile';

/** A shown certificate, as read from certificates/{code}. */
interface ShownCertificate {
  code: string;
  courseTitle: string;
  providerName: string;
  issuedAt: Date | null;
}

/**
 * The professional part of a member's Community profile: open to,
 * experience, education, skills, languages, Zebron certificates (checked:
 * each must belong to this member and not be revoked), portfolio and
 * interests. On the member's own profile: how complete it is and a link to
 * the editor. Plan: docs/PROFESSIONAL-NETWORK-PLAN.md, step 1a.
 */
@Component({
  selector: 'app-professional-sections',
  standalone: true,
  imports: [RouterLink, MatIconModule, TranslatePipe],
  template: `
    @if (own()) {
      <section class="mt-3 rounded-xl border border-[#007979]/30 bg-[#F2FAFA] p-3" aria-labelledby="pp-own">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 id="pp-own" class="text-sm font-bold text-[#032D42]">{{ 'Profile {0}% complete' | t: [completeness().percent] }}</h2>
          <a routerLink="/community/profile/edit" class="inline-flex items-center gap-1.5 rounded-lg bg-[#007979] px-3 py-1.5 text-sm font-semibold text-white hover:bg-[#032D42]">
            <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">edit</mat-icon>
            {{ 'Edit professional profile' | t }}
          </a>
        </div>
        <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-white" aria-hidden="true">
          <div class="h-full rounded-full bg-[#007979]" [style.width.%]="completeness().percent"></div>
        </div>
        @if (nextStep(); as step) {
          <p class="mt-2 text-xs text-gray-600">
            <a [routerLink]="step.link" class="font-semibold text-[#007979] hover:underline">{{ 'Next: {0}' | t: [(step.label | t)] }}</a>
            @if (step.link === '/profile') {
              <span> · {{ 'in My Profile' | t }}</span>
            }
          </p>
        }
      </section>
    }

    @if (profile().openTo.length) {
      <section class="mt-3" aria-labelledby="pp-open">
        <h2 id="pp-open" class="text-xs font-semibold uppercase tracking-wide text-[#007979]">{{ 'Open to' | t }}</h2>
        <ul class="mt-1.5 flex flex-wrap gap-2">
          @for (option of profile().openTo; track option) {
            <li class="inline-flex items-center gap-1 rounded-full bg-[#E5F4F4] px-3 py-1 text-sm font-semibold text-[#007979]">
              <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">check_circle</mat-icon>{{ openToLabels[option] | t }}
            </li>
          }
        </ul>
      </section>
    }

    @if (experience().length) {
      <section class="mt-4 border-t border-gray-200 pt-3" aria-labelledby="pp-exp">
        <h2 id="pp-exp" class="text-base font-semibold text-[#032D42]">{{ 'Experience' | t }}</h2>
        <ol class="mt-2 space-y-3">
          @for (item of experience(); track $index) {
            <li class="flex gap-3">
              <span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500"><mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">work</mat-icon></span>
              <div class="min-w-0">
                <p class="font-semibold text-[#032D42]">{{ item.title || item.organization }}
                  @if (item.hidden) { <span class="ml-1 rounded-full bg-gray-100 px-2 py-0.5 align-middle text-[11px] font-semibold text-gray-600">{{ 'Hidden' | t }}</span> }
                </p>
                @if (item.title && item.organization) { <p class="text-sm text-gray-700">{{ item.organization }}</p> }
                <p class="text-xs text-gray-500">
                  {{ period(item.start, item.end) }}@if (item.place) { · {{ item.place }} }
                </p>
                @if (item.description) { <p class="mt-1 whitespace-pre-line text-sm leading-6 text-gray-600">{{ item.description }}</p> }
              </div>
            </li>
          }
        </ol>
      </section>
    }

    @if (education().length) {
      <section class="mt-4 border-t border-gray-200 pt-3" aria-labelledby="pp-edu">
        <h2 id="pp-edu" class="text-base font-semibold text-[#032D42]">{{ 'Education' | t }}</h2>
        <ol class="mt-2 space-y-3">
          @for (item of education(); track $index) {
            <li class="flex gap-3">
              <span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500"><mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">school</mat-icon></span>
              <div class="min-w-0">
                <p class="font-semibold text-[#032D42]">{{ item.school || item.degree }}
                  @if (item.hidden) { <span class="ml-1 rounded-full bg-gray-100 px-2 py-0.5 align-middle text-[11px] font-semibold text-gray-600">{{ 'Hidden' | t }}</span> }
                </p>
                @if (item.school && (item.degree || item.field)) {
                  <p class="text-sm text-gray-700">{{ joined([item.degree, item.field], ', ') }}</p>
                }
                @if (item.startYear || item.endYear) {
                  <p class="text-xs text-gray-500">{{ joined([item.startYear, item.endYear], ' – ') }}</p>
                }
              </div>
            </li>
          }
        </ol>
      </section>
    }

    @if (certificates().length) {
      <section class="mt-4 border-t border-gray-200 pt-3" aria-labelledby="pp-cert">
        <h2 id="pp-cert" class="text-base font-semibold text-[#032D42]">{{ 'Zebron certificates' | t }}</h2>
        <ul class="mt-2 grid gap-2 sm:grid-cols-2">
          @for (certificate of certificates(); track certificate.code) {
            <li>
              <a [routerLink]="['/verify', certificate.code]" class="flex items-start gap-3 rounded-lg border border-gray-200 p-3 hover:border-[#007979]">
                <mat-icon aria-hidden="true" class="shrink-0 !text-[#007979]">verified</mat-icon>
                <span class="min-w-0">
                  <span class="block font-semibold text-[#032D42]">{{ certificate.courseTitle }}</span>
                  <span class="block text-xs text-gray-500">
                    {{ certificate.providerName }}@if (certificate.issuedAt) { · {{ formatDate(certificate.issuedAt) }} }
                  </span>
                  <span class="mt-0.5 block text-xs font-semibold text-[#007979]">{{ 'Verified · check it' | t }}</span>
                </span>
              </a>
            </li>
          }
        </ul>
      </section>
    }

    @if (profile().skills.length) {
      <section class="mt-4 border-t border-gray-200 pt-3" aria-labelledby="pp-skills">
        <h2 id="pp-skills" class="text-base font-semibold text-[#032D42]">{{ 'Skills' | t }}</h2>
        <!-- Endorsements (network plan 1e): the count, who, and Endorse for other members. -->
        <ul class="mt-2 flex flex-wrap gap-2">
          @for (skill of profile().skills; track skill) {
            <li class="inline-flex items-center overflow-hidden rounded-full bg-[#E5F4F4] text-sm font-semibold text-[#032D42]">
              <span class="py-1 pl-3" [class.pr-3]="!countOf(skill) && !canEndorse()">{{ skill }}</span>
              @if (countOf(skill)) {
                <button type="button" class="ml-1.5 rounded-full bg-white/70 px-1.5 text-xs font-bold text-[#007979] hover:bg-white"
                  [class.mr-2]="!canEndorse()"
                  [attr.aria-expanded]="shownSkill() === skill"
                  [attr.aria-label]="(countOf(skill) === 1 ? '{n} endorsement for {skill}' : '{n} endorsements for {skill}') | t: { n: countOf(skill), skill: skill }"
                  (click)="shownSkill.set(shownSkill() === skill ? null : skill)">{{ countOf(skill) }}</button>
              }
              @if (canEndorse()) {
                <button type="button" class="ml-1.5 flex h-full items-center border-l border-[#C9E5E5] px-2 py-1 hover:bg-[#D3ECEC] disabled:opacity-50"
                  [disabled]="saving()"
                  [attr.aria-pressed]="endorsedByMe(skill)"
                  [attr.aria-label]="(endorsedByMe(skill) ? 'Take back your endorsement of {skill}' : 'Endorse {skill}') | t: { skill: skill }"
                  [title]="(endorsedByMe(skill) ? 'Endorsed' : 'Endorse') | t"
                  (click)="toggleEndorsement(skill)">
                  <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-base" [class]="endorsedByMe(skill) ? 'text-[#007979]' : ''">{{ endorsedByMe(skill) ? 'check_circle' : 'add' }}</mat-icon>
                </button>
              }
            </li>
          }
        </ul>
        @if (shownSkill(); as skill) {
          <div class="mt-2 rounded-xl bg-[#F6FAFA] px-3 py-2 text-sm">
            <p class="font-semibold text-[#032D42]">{{ 'Endorsed for {skill} by' | t: { skill: skill } }}</p>
            <ul class="mt-1 flex flex-wrap gap-x-3 gap-y-1">
              @for (person of endorsersOf(skill); track person.endorserId) {
                <li><a class="text-[#007979] hover:underline" [routerLink]="['/community/users', person.endorserId]">{{ person.displayName }}</a></li>
              }
            </ul>
          </div>
        }
        @if (canEndorse() && !endorsements().length) {
          <p class="mt-2 text-xs text-gray-500">{{ 'Know their work? Endorse a skill with +.' | t }}</p>
        }
      </section>
    }

    @if (profile().languages.length) {
      <section class="mt-4 border-t border-gray-200 pt-3" aria-labelledby="pp-lang">
        <h2 id="pp-lang" class="text-base font-semibold text-[#032D42]">{{ 'Languages' | t }}</h2>
        <ul class="mt-2 flex flex-wrap gap-x-5 gap-y-1">
          @for (language of profile().languages; track language.name) {
            <li class="text-sm text-[#032D42]"><span class="font-semibold">{{ language.name }}</span><span class="text-gray-500">&nbsp;· {{ levelLabels[language.level] | t }}</span></li>
          }
        </ul>
      </section>
    }

    @if (profile().portfolio.length) {
      <section class="mt-4 border-t border-gray-200 pt-3" aria-labelledby="pp-portfolio">
        <h2 id="pp-portfolio" class="text-base font-semibold text-[#032D42]">{{ 'Portfolio' | t }}</h2>
        <ul class="mt-2 grid gap-2 sm:grid-cols-2">
          @for (item of profile().portfolio; track $index) {
            <li>
              <a [href]="item.url" target="_blank" rel="noopener noreferrer nofollow ugc" class="block rounded-lg border border-gray-200 p-3 hover:border-[#007979]">
                <span class="flex items-center gap-1 font-semibold text-[#032D42]">
                  {{ item.title }}<mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px] text-gray-400">open_in_new</mat-icon>
                </span>
                <span class="block truncate text-xs text-gray-500">{{ host(item.url) }}</span>
                @if (item.description) { <span class="mt-1 block text-sm text-gray-600">{{ item.description }}</span> }
              </a>
            </li>
          }
        </ul>
      </section>
    }

    @if (profile().interests.length) {
      <section class="mt-4 border-t border-gray-200 pt-3" aria-labelledby="pp-interests">
        <h2 id="pp-interests" class="text-base font-semibold text-[#032D42]">{{ 'Professional interests' | t }}</h2>
        <ul class="mt-2 flex flex-wrap gap-2">
          @for (interest of profile().interests; track interest) {
            <li class="rounded-full bg-gray-100 px-3 py-1 text-sm text-[#032D42]">{{ interest }}</li>
          }
        </ul>
      </section>
    }
  `,
})
export class ProfessionalSectionsComponent {
  private readonly localization = inject(LocalizationService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);

  readonly user = input.required<CommunityUser>();
  /** The signed-in member is looking at their own profile. */
  readonly own = input(false);

  protected readonly openToLabels = OPEN_TO_LABELS;
  protected readonly levelLabels = LANGUAGE_LEVEL_LABELS;

  protected readonly profile = computed(() => this.user().professional ?? emptyProfessionalProfile());
  /** Hidden entries are shown to the member only (marked Hidden). */
  protected readonly experience = computed(() => sortExperience(this.profile().experience.filter((item) => this.own() || !item.hidden)));
  protected readonly education = computed(() => sortEducation(this.profile().education.filter((item) => this.own() || !item.hidden)));
  protected readonly completeness = computed(() => profileCompleteness(this.profile(), this.user()));
  protected readonly nextStep = computed(() => this.completeness().steps.find((step) => !step.done) ?? null);
  protected readonly certificates = signal<ShownCertificate[]>([]);

  // Skill endorsements (network plan 1e)
  private readonly endorsementService = inject(SkillEndorsementService);
  private readonly auth = inject(AuthService);
  protected readonly endorsements = signal<SkillEndorsement[]>([]);
  protected readonly shownSkill = signal<string | null>(null);
  protected readonly saving = signal(false);
  private readonly tally = computed(() => tallyEndorsements(this.profile().skills, this.endorsements(), this.user().id));
  private readonly viewerId = computed(() => this.auth.user()?.id ?? '');
  /** Signed in, and not the member's own profile. */
  protected readonly canEndorse = computed(() => !this.own() && !!this.viewerId() && this.viewerId() !== this.user().id);
  private readonly mySkills = computed(() =>
    this.endorsements().find((e) => e.endorserId === this.viewerId())?.skills ?? []);

  private readonly locale = computed(() => (this.localization.language()?.startsWith('en') ? 'en-US' : 'fr-FR'));

  constructor() {
    effect(() => {
      const user = this.user();
      untracked(() => void this.loadCertificates(user.id, user.professional?.credentials ?? []));
    });
    effect(() => {
      const userId = this.user().id;
      untracked(() => void this.loadEndorsements(userId));
    });
  }

  private async loadEndorsements(userId: string): Promise<void> {
    this.shownSkill.set(null);
    try {
      const list = await this.endorsementService.list(userId);
      if (this.user().id === userId) this.endorsements.set(list);
    } catch {
      this.endorsements.set([]);
    }
  }

  protected countOf(skill: string): number {
    return this.tally().get(skillKey(skill))?.count ?? 0;
  }

  protected endorsersOf(skill: string): SkillEndorsement[] {
    return this.tally().get(skillKey(skill))?.endorsers ?? [];
  }

  protected endorsedByMe(skill: string): boolean {
    const key = skillKey(skill);
    return this.mySkills().some((s) => skillKey(s) === key);
  }

  /** Endorse a skill, or take the endorsement back. */
  protected async toggleEndorsement(skill: string): Promise<void> {
    const userId = this.user().id;
    const skills = toggleSkill(this.mySkills(), skill);
    this.saving.set(true);
    try {
      await this.endorsementService.save(userId, skills);
      await this.loadEndorsements(userId);
    } catch {
      this.toast.error(this.i18n.t('Your endorsement could not be saved. Please try again.'));
    } finally {
      this.saving.set(false);
    }
  }

  /**
   * Reads each chosen certificate by its code (anyone may) and keeps those
   * issued to this member and not revoked, so nobody can show someone
   * else's certificate.
   */
  private async loadCertificates(userId: string, codes: string[]): Promise<void> {
    if (!codes.length) {
      this.certificates.set([]);
      return;
    }
    const results = await Promise.allSettled(codes.map((code) => getDoc(doc(firestore, 'certificates', code))));
    const shown: ShownCertificate[] = [];
    results.forEach((result, index) => {
      if (result.status !== 'fulfilled' || !result.value.exists()) return;
      const data = result.value.data();
      if (data['userId'] !== userId || data['revoked'] === true) return;
      const issuedAt = data['issuedAt'];
      shown.push({
        code: codes[index],
        courseTitle: typeof data['courseTitle'] === 'string' ? data['courseTitle'] : codes[index],
        providerName: typeof data['providerName'] === 'string' ? data['providerName'] : 'Zebron',
        issuedAt: issuedAt instanceof Timestamp ? issuedAt.toDate() : null,
      });
    });
    if (this.user().id === userId) this.certificates.set(shown);
  }

  protected period(start: string, end: string): string {
    const from = formatMonth(start, this.locale());
    const to = end ? formatMonth(end, this.locale()) : this.i18n.t('Present');
    return from ? `${from} – ${to}` : end ? to : '';
  }

  protected joined(parts: string[], separator: string): string {
    return parts.filter((part) => !!part).join(separator);
  }

  protected formatDate(date: Date): string {
    return new Intl.DateTimeFormat(this.locale(), { month: 'short', year: 'numeric' }).format(date);
  }

  protected host(url: string): string {
    try {
      return new URL(url).host.replace(/^www\./, '');
    } catch {
      return url;
    }
  }
}
