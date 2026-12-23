import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ReviewedApplication } from '../../../core/models/job.model';
import { EMPLOYEE_TYPE_LABELS, EmployeeType, dateInputMillis, dateInputValue } from '../../companies/employees.service';
import { JobApplicationService } from '../job-application.service';
import { OfferLetter, offerLetterBlocks, offerLetterFileName, offerLetterHtml } from './offer-letter-template';

export interface OfferLetterDialogData {
  application: ReviewedApplication;
  /** Called after a save or "Mark as sent", so the list can update its summary. */
  changed: (summary: ReviewedApplication['offerLetter']) => void;
}

/**
 * Offer letter (ZEB-PLT-ARC-004 phase 3), opened from an application at
 * Offer or Hired. Owners and administrators write it (form with a live
 * preview, saved as a new revision); owners, administrators and managers
 * print it, download it for Word, copy the candidate's email and mark it as
 * sent. Zebron sends nothing to the candidate: the person sends it.
 */
@Component({
  selector: 'app-offer-letter-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, FormsModule, MatDialogModule, MatIconModule, TranslatePipe],
  template: `
    <div class="flex max-h-[92vh] flex-col" data-testid="offer-letter">
      <div class="flex items-center gap-2 border-b border-slate-200 px-5 py-3 dark:border-slate-700">
        <mat-icon class="!text-brand" aria-hidden="true">description</mat-icon>
        <h2 class="m-0 flex-1 text-base font-semibold text-navy dark:text-slate-100">
          {{ 'Offer letter' | t }} · {{ data.application.name }}
          @if (letter()?.revision) { <span class="text-sm font-normal text-slate-500">· {{ 'revision {n}' | t: { n: letter()!.revision } }}</span> }
        </h2>
        <button type="button" (click)="close()" class="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" [attr.aria-label]="'Close' | t"><mat-icon>close</mat-icon></button>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto p-5 text-sm">
        <p class="m-0 rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-100" data-testid="offer-letter-law-note">
          {{ 'This letter is a template. Check it against the labour law of your country, and your own contracts, before you send it. Zebron does not send it: you send it to the candidate yourself.' | t }}
        </p>

        @if (loading()) {
          <div class="mt-4 h-64 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" aria-hidden="true"></div>
        } @else if (error()) {
          <p class="mt-4 text-red-700 dark:text-red-300" role="alert">{{ error() }}</p>
        } @else if (!letter()) {
          <p class="mt-4 text-slate-600 dark:text-slate-300" data-testid="offer-letter-none">{{ 'No offer letter yet. An owner or administrator of the organization writes it.' | t }}</p>
        } @else {
          <div class="mt-4 grid gap-5" [class.lg:grid-cols-2]="editing()">
            @if (editing()) {
              <form class="grid content-start gap-3 sm:grid-cols-2" (ngSubmit)="save()" (input)="bump()" (change)="bump()" data-testid="offer-letter-form">
                <label class="field sm:col-span-2">{{ 'Language of the letter' | t }}
                  <select name="language" [(ngModel)]="draft.language"><option value="en">{{ 'English' | t }}</option><option value="fr">{{ 'French' | t }}</option></select>
                </label>
                <label class="field">{{ 'Candidate name' | t }}<input name="candidateName" [(ngModel)]="draft.candidateName" maxlength="120" required /></label>
                <label class="field">{{ 'Job title' | t }}<input name="jobTitle" [(ngModel)]="draft.jobTitle" maxlength="120" required /></label>
                <label class="field">{{ 'Type' | t }}
                  <select name="type" [(ngModel)]="draft.type">
                    @for (option of types; track option) { <option [value]="option">{{ typeLabels[option] | t }}</option> }
                  </select>
                </label>
                <label class="field">{{ 'Start date' | t }}<input type="date" name="startDate" [(ngModel)]="startDate" required /></label>
                <label class="field">{{ 'Pay amount (optional)' | t }}<input type="number" min="0" name="payAmount" [(ngModel)]="payAmount" /></label>
                <div class="grid grid-cols-2 gap-2">
                  <label class="field">{{ 'Currency' | t }}<select name="payCurrency" [(ngModel)]="payCurrency"><option value="XAF">FCFA</option><option value="USD">USD</option></select></label>
                  <label class="field">{{ 'Per' | t }}<select name="payPeriod" [(ngModel)]="payPeriod"><option value="month">{{ 'Month' | t }}</option><option value="hour">{{ 'Hour' | t }}</option><option value="year">{{ 'Year' | t }}</option></select></label>
                </div>
                <label class="field">{{ 'Place of work' | t }}<input name="placeOfWork" [(ngModel)]="draft.placeOfWork" maxlength="200" /></label>
                <label class="field">{{ 'Manager' | t }}<input name="manager" [(ngModel)]="draft.manager" maxlength="120" [placeholder]="'Who they report to' | t" /></label>
                <label class="field">{{ 'Reply by' | t }}<input type="date" name="replyBy" [(ngModel)]="replyBy" required /></label>
                <label class="field sm:col-span-2">{{ 'Extra terms (optional)' | t }}
                  <textarea name="extraTerms" rows="4" maxlength="4000" [(ngModel)]="draft.extraTerms" [placeholder]="'For example: probation period, working hours, benefits. Leave a blank line between paragraphs.' | t"></textarea>
                </label>
                <label class="field">{{ 'Signed by (name)' | t }}<input name="signatoryName" [(ngModel)]="draft.signatoryName" maxlength="120" required /></label>
                <label class="field">{{ 'Signatory title' | t }}<input name="signatoryTitle" [(ngModel)]="draft.signatoryTitle" maxlength="120" [placeholder]="'For example: Director' | t" /></label>
                <label class="field">{{ 'Employer name' | t }}<input name="employerName" [(ngModel)]="draft.employerName" maxlength="160" required /></label>
                <label class="field">{{ 'Employer address' | t }}<input name="employerAddress" [(ngModel)]="draft.employerAddress" maxlength="300" /></label>
                @if (formError()) { <p class="sm:col-span-2 text-red-700 dark:text-red-300" role="alert">{{ formError() }}</p> }
                <div class="flex flex-wrap gap-2 sm:col-span-2">
                  <button type="submit" [disabled]="busy()" class="h-10 rounded-full bg-brand px-4 font-semibold text-white disabled:opacity-60" data-testid="offer-letter-save">
                    {{ (letter()!.revision ? 'Save as revision {n}' : 'Save letter') | t: { n: letter()!.revision + 1 } }}
                  </button>
                  @if (letter()!.revision) {
                    <button type="button" (click)="editing.set(false)" class="h-10 rounded-full border border-slate-300 px-4 font-semibold dark:border-slate-600">{{ 'Cancel' | t }}</button>
                  }
                </div>
                @if (letter()!.sent) { <p class="sm:col-span-2 text-xs text-slate-500">{{ 'Saving makes a new revision; it is no longer marked as sent.' | t }}</p> }
              </form>
            }

            <article class="rounded-xl border border-slate-200 bg-white p-5 font-serif text-[13px] leading-6 text-slate-900 shadow-sm" data-testid="offer-letter-preview" [attr.lang]="preview().language">
              <header class="flex items-start justify-between gap-3 border-b border-slate-300 pb-3">
                <div><p class="m-0 font-bold">{{ preview().employerName }}</p><p class="m-0 whitespace-pre-line text-xs text-slate-600">{{ preview().employerAddress }}</p></div>
                @if (preview().employerLogoUrl) { <img [src]="preview().employerLogoUrl" alt="" class="max-h-12 max-w-[8rem] object-contain" /> }
              </header>
              <p class="mt-3 text-right">{{ blocks().date }}</p>
              <p>{{ preview().candidateName }}</p>
              <h3 class="mt-3 text-base font-bold">{{ blocks().title }}{{ preview().language === 'fr' ? ' :' : ':' }} {{ preview().jobTitle }}</h3>
              <p class="mt-2">{{ blocks().greeting }}</p>
              @for (p of blocks().paragraphs.slice(0, -2); track $index) { <p class="mt-2">{{ p }}</p> }
              @for (p of blocks().extraTerms; track $index) { <p class="mt-2 whitespace-pre-line">{{ p }}</p> }
              @for (p of blocks().paragraphs.slice(-2); track $index) { <p class="mt-2">{{ p }}</p> }
              <p class="mt-2">{{ blocks().closing }}</p>
              <p class="mt-4">{{ preview().signatoryName }}@if (preview().signatoryTitle) {<br />{{ preview().signatoryTitle }}}<br />{{ preview().employerName }}</p>
              <div class="mt-5 border-t border-slate-300 pt-3">
                <p class="font-bold">{{ blocks().acceptanceTitle }}</p>
                <p>{{ blocks().acceptanceText }}</p>
                @for (f of blocks().acceptanceFields; track f) { <p class="mt-3">{{ f }}{{ preview().language === 'fr' ? ' :' : ':' }} ______________________</p> }
              </div>
            </article>
          </div>

          @if (!editing() && letter()!.revision) {
            <div class="mt-4 flex flex-wrap gap-2" data-testid="offer-letter-actions">
              <button type="button" (click)="print()" class="action"><mat-icon aria-hidden="true">print</mat-icon>{{ 'Print or save as PDF' | t }}</button>
              <button type="button" (click)="download()" class="action" data-testid="offer-letter-download"><mat-icon aria-hidden="true">download</mat-icon>{{ 'Download for Word (.doc)' | t }}</button>
              <button type="button" (click)="copyEmail()" class="action"><mat-icon aria-hidden="true">content_copy</mat-icon>{{ 'Copy email address' | t }}</button>
              <a [href]="mailto()" class="action"><mat-icon aria-hidden="true">mail</mat-icon>{{ 'Open my email' | t }}</a>
              @if (canEdit()) {
                <button type="button" (click)="editing.set(true)" class="action"><mat-icon aria-hidden="true">edit</mat-icon>{{ 'Edit letter' | t }}</button>
              }
            </div>
            <p class="mt-2 text-xs text-slate-500">{{ '"Open my email" starts an empty email to {email}: attach the letter yourself.' | t: { email: data.application.email } }}</p>

            <section class="mt-4 rounded-xl border border-slate-200 p-3 dark:border-slate-700" data-testid="offer-letter-sent">
              @if (letter()!.sent; as sent) {
                <p class="m-0 font-semibold text-emerald-700 dark:text-emerald-300">
                  <mat-icon aria-hidden="true" class="!h-5 !w-5 align-middle !text-[20px]">mark_email_read</mat-icon>
                  {{ 'Sent on {date} by {name}' | t: { date: (sent.at | date: 'mediumDate') ?? '', name: sent.byName } }}
                </p>
                @if (sent.note) { <p class="m-0 mt-1 text-slate-600 dark:text-slate-300">{{ sent.note }}</p> }
                <button type="button" (click)="markSent(true)" [disabled]="busy()" class="mt-2 text-sm font-semibold text-brand hover:underline">{{ 'Not sent after all' | t }}</button>
              } @else {
                <p class="m-0 font-semibold">{{ 'Mark as sent' | t }}</p>
                <p class="m-0 text-xs text-slate-500">{{ 'After you send the letter yourself (email, WhatsApp, by hand), record it here.' | t }}</p>
                <div class="mt-2 flex flex-wrap items-end gap-2">
                  <label class="field">{{ 'Date sent' | t }}<input type="date" [(ngModel)]="sentDate" /></label>
                  <label class="field min-w-[12rem] flex-1">{{ 'Note (optional)' | t }}<input [(ngModel)]="sentNote" maxlength="500" [placeholder]="'For example: sent by email' | t" /></label>
                  <button type="button" (click)="markSent(false)" [disabled]="busy()" class="h-10 rounded-full bg-brand px-4 font-semibold text-white disabled:opacity-60" data-testid="offer-letter-mark-sent">{{ 'Mark as sent' | t }}</button>
                </div>
              }
            </section>
          }
        }
      </div>
    </div>
  `,
  styles: [
    `
      .field { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.75rem; font-weight: 600; }
      .field input, .field select, .field textarea { border: 1px solid rgb(203 213 225); border-radius: 0.5rem; padding: 0.4rem 0.6rem; font-size: 0.875rem; font-weight: 400; background: white; color: inherit; min-height: 2.5rem; }
      .action { display: inline-flex; align-items: center; gap: 0.25rem; height: 2.5rem; padding: 0 0.9rem; border-radius: 9999px; border: 1px solid rgb(203 213 225); font-weight: 600; }
      .action mat-icon { width: 20px; height: 20px; font-size: 20px; }
    `,
  ],
})
export class OfferLetterDialogComponent {
  protected readonly data = inject<OfferLetterDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<OfferLetterDialogComponent>);
  private readonly service = inject(JobApplicationService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  protected readonly typeLabels = EMPLOYEE_TYPE_LABELS;
  protected readonly types = Object.keys(EMPLOYEE_TYPE_LABELS) as EmployeeType[];

  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly formError = signal('');
  protected readonly letter = signal<OfferLetter | null>(null);
  protected readonly canEdit = signal(false);
  protected readonly editing = signal(false);
  /** Bumped on every form change so the preview follows. */
  private readonly tick = signal(0);

  protected draft!: OfferLetter;
  protected startDate = '';
  protected replyBy = '';
  protected payAmount: number | null = null;
  protected payCurrency: 'XAF' | 'USD' = 'XAF';
  protected payPeriod: 'hour' | 'month' | 'year' = 'month';
  protected sentDate = dateInputValue(Date.now());
  protected sentNote = '';

  /** The letter shown: the form's values while editing, else the saved letter. */
  protected readonly preview = computed<OfferLetter>(() => {
    this.tick();
    return this.editing() ? this.fromForm() : (this.letter() as OfferLetter);
  });
  protected readonly blocks = computed(() => offerLetterBlocks(this.preview()));

  constructor() {
    void this.load();
  }

  /** Keeps the preview in step with typing (ngModel writes plain fields). */
  protected bump(): void {
    queueMicrotask(() => this.tick.update((n) => n + 1));
  }

  private async load(): Promise<void> {
    try {
      const result = await this.service.offerLetter(this.data.application.id);
      this.canEdit.set(result.canEdit);
      if (result.letter) this.fill(result.letter);
      this.letter.set(result.letter);
      this.editing.set(result.isDraft);
    } catch (error) {
      this.error.set(this.message(error, 'The offer letter could not be loaded. Try again (ZPLT-OFR-004).'));
    } finally {
      this.loading.set(false);
    }
  }

  private fill(letter: OfferLetter): void {
    this.draft = { ...letter };
    this.startDate = dateInputValue(letter.startDate);
    this.replyBy = dateInputValue(letter.replyBy);
    this.payAmount = letter.pay?.amount ?? null;
    this.payCurrency = letter.pay?.currency ?? 'XAF';
    this.payPeriod = letter.pay?.period ?? 'month';
  }

  private fromForm(): OfferLetter {
    const amount = Number(this.payAmount);
    return {
      ...this.draft,
      startDate: dateInputMillis(this.startDate) || this.draft.startDate,
      replyBy: dateInputMillis(this.replyBy) || this.draft.replyBy,
      pay: this.payAmount !== null && String(this.payAmount) !== '' && amount > 0 ? { amount, currency: this.payCurrency, period: this.payPeriod } : null,
    };
  }

  protected async save(): Promise<void> {
    if (this.busy()) return;
    const form = this.fromForm();
    if (!Number.isFinite(dateInputMillis(this.startDate)) || !Number.isFinite(dateInputMillis(this.replyBy))) {
      this.formError.set(this.i18n.t('Choose the start date and the reply-by date.'));
      return;
    }
    this.busy.set(true);
    this.formError.set('');
    try {
      const { revision: _r, updatedAt: _u, updatedByName: _n, sent: _s, ...input } = form;
      const { letter } = await this.service.saveOfferLetter(this.data.application.id, input);
      this.letter.set(letter);
      this.fill(letter);
      this.editing.set(false);
      this.toast.success(this.i18n.t('Offer letter saved (revision {n}).', { n: letter.revision }));
      this.report(letter);
    } catch (error) {
      this.formError.set(this.message(error, 'The offer letter could not be saved. Try again (ZPLT-OFR-004).'));
    } finally {
      this.busy.set(false);
    }
  }

  protected print(): void {
    const letter = this.letter();
    if (!letter) return;
    const url = URL.createObjectURL(new Blob([offerLetterHtml(letter)], { type: 'text/html' }));
    const win = window.open(url, '_blank');
    if (win) win.addEventListener('load', () => win.print(), { once: true });
    else this.toast.error(this.i18n.t('Allow pop-ups for Zebron to print the letter.'));
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  protected download(): void {
    const letter = this.letter();
    if (!letter) return;
    const url = URL.createObjectURL(new Blob(['\ufeff', offerLetterHtml(letter)], { type: 'application/msword' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = offerLetterFileName(letter);
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  protected async copyEmail(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.data.application.email);
      this.toast.success(this.i18n.t('Email address copied.'));
    } catch {
      this.toast.error(this.data.application.email);
    }
  }

  protected mailto(): string {
    const letter = this.letter();
    const subject = letter?.language === 'fr' ? `Offre d’emploi : ${letter.jobTitle}` : `Job offer: ${letter?.jobTitle ?? ''}`;
    return `mailto:${encodeURIComponent(this.data.application.email)}?subject=${encodeURIComponent(subject)}`;
  }

  protected async markSent(undo: boolean): Promise<void> {
    if (this.busy()) return;
    const at = dateInputMillis(this.sentDate);
    if (!undo && !Number.isFinite(at)) return;
    this.busy.set(true);
    try {
      const { letter } = await this.service.markOfferSent(this.data.application.id, at, this.sentNote.trim(), undo);
      this.letter.set(letter);
      this.sentNote = '';
      this.report(letter);
    } catch (error) {
      this.toast.error(this.message(error, 'That didn’t work. Try again.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected close(): void {
    this.ref.close();
  }

  private report(letter: OfferLetter): void {
    this.data.changed({ revision: letter.revision, language: letter.language, sentAt: letter.sent?.at ?? null, sentByName: letter.sent?.byName ?? '' });
  }

  private message(error: unknown, fallback: string): string {
    const text = error instanceof Error && error.message && !/^internal$/i.test(error.message) ? error.message : fallback;
    return this.i18n.t(text);
  }
}
