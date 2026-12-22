import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { httpsCallable } from 'firebase/functions';
import { HotToastService } from '@ngxpert/hot-toast';
import { firebaseFunctions } from '../../../core/services/firebase-config';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/** What the dialog posts: a zebron.org link and a suggested message. */
export interface FacebookPostDialogData {
  /** Full https://zebron.org/... address; Facebook builds the link card from it. */
  link: string;
  /** Suggested text, editable before posting. */
  message: string;
  /** For the preview's link card only. */
  cardTitle: string;
  cardSubtitle?: string;
}

/** Facebook's limit is far higher; the posting function keeps 2,000. */
export const FACEBOOK_MESSAGE_MAX = 2000;

/**
 * Post to Zebron's Facebook Page, with an editable preview.
 * Platform administrators only: postToFacebookPage (functions/src/facebook-page.ts)
 * checks it and posts as the Page, through the Page's own access token, so
 * no personal Facebook profile is involved. It only works on zebron.org.
 * Opened from Admin → Jobs (⋮ → Post to Facebook).
 */
@Component({
  selector: 'app-facebook-post-dialog',
  standalone: true,
  imports: [FormsModule, MatDialogModule, MatIconModule, TranslatePipe],
  template: `
    <div class="flex max-h-[90vh] flex-col" data-testid="facebook-post-dialog">
      <div class="flex items-center gap-2 border-b border-slate-200 px-5 py-3 dark:border-slate-700">
        <mat-icon class="!text-[#1877f2]" aria-hidden="true">campaign</mat-icon>
        <h2 class="m-0 flex-1 text-base font-semibold">{{ 'Post to Zebron\\u0027s Facebook Page' | t }}</h2>
        <button type="button" (click)="close()" [disabled]="posting()" class="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" [attr.aria-label]="'Close' | t">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <div class="grid min-h-0 flex-1 gap-5 overflow-y-auto p-5 md:grid-cols-2">
        <div class="flex flex-col gap-2">
          <label for="fb-message" class="text-xs font-semibold text-slate-700 dark:text-slate-300">{{ 'Post text' | t }}</label>
          <textarea
            id="fb-message"
            data-testid="facebook-post-message"
            [ngModel]="message()"
            (ngModelChange)="message.set($event)"
            rows="14"
            class="w-full resize-y rounded-lg border border-slate-300 bg-white p-3 text-sm leading-relaxed text-slate-900 focus:border-[#1877f2] focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
          ></textarea>
          <div class="flex justify-between text-xs" [class.text-red-600]="tooLong()" [class.text-slate-500]="!tooLong()">
            <span>{{ 'The link card is added below the text.' | t }}</span>
            <span>{{ message().length }} / {{ max }}</span>
          </div>
          <p class="m-0 text-xs text-slate-500 dark:text-slate-400">{{ 'Link' | t }}: <span class="break-all">{{ data.link }}</span></p>
        </div>

        <div class="flex flex-col gap-2">
          <span class="text-xs font-semibold text-slate-700 dark:text-slate-300">{{ 'Preview' | t }}</span>
          <div class="overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100" data-testid="facebook-post-preview">
            <div class="flex items-center gap-2.5 px-3.5 py-3">
              <img src="/zebron-favicon.svg" alt="" class="h-10 w-10 rounded-full border border-slate-200 bg-white p-1 dark:border-slate-700" />
              <div>
                <p class="m-0 text-sm font-semibold">Zebron</p>
                <p class="m-0 text-xs text-slate-500">{{ 'Just now' | t }} · <mat-icon class="!h-3 !w-3 align-middle !text-[12px]" aria-hidden="true">public</mat-icon></p>
              </div>
            </div>
            <p class="m-0 whitespace-pre-wrap break-words px-3.5 pb-3 text-sm leading-relaxed">{{ message() }}</p>
            <div class="border-t border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
              <img src="/zebron-share.png" alt="" class="block aspect-[1200/630] w-full object-cover" />
              <div class="px-3.5 py-2.5">
                <p class="m-0 text-[11px] uppercase text-slate-500">zebron.org</p>
                <p class="m-0 text-sm font-semibold">{{ data.cardTitle }}</p>
                @if (data.cardSubtitle) {
                  <p class="m-0 text-xs text-slate-500">{{ data.cardSubtitle }}</p>
                }
              </div>
            </div>
          </div>
          <p class="m-0 text-xs text-slate-500 dark:text-slate-400">{{ 'Facebook builds the link card from the page itself; its picture may differ slightly.' | t }}</p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2 border-t border-slate-200 px-5 py-3 dark:border-slate-700">
        @if (error()) {
          <p class="m-0 w-full text-xs text-red-600" role="alert">{{ error() }}</p>
        }
        <span class="flex-1 text-xs text-slate-500 dark:text-slate-400">{{ 'Posts as Zebron, straight away. Your personal profile isn\\u0027t shown.' | t }}</span>
        <button type="button" (click)="close()" [disabled]="posting()" class="h-9 rounded-lg border border-slate-300 px-4 text-sm font-semibold dark:border-slate-600">{{ 'Cancel' | t }}</button>
        <button type="button" data-testid="facebook-post-submit" (click)="post()" [disabled]="posting()" class="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#1877f2] px-4 text-sm font-semibold text-white hover:bg-[#166fe5] disabled:opacity-60">
          <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">send</mat-icon>
          {{ (posting() ? 'Posting…' : 'Post to Facebook') | t }}
        </button>
      </div>
    </div>
  `,
})
export class FacebookPostDialogComponent {
  protected readonly data = inject<FacebookPostDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<FacebookPostDialogComponent, { url: string } | undefined>);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  protected readonly max = FACEBOOK_MESSAGE_MAX;
  protected readonly message = signal(this.data.message);
  protected readonly posting = signal(false);
  protected readonly error = signal('');
  protected readonly tooLong = computed(() => this.message().length > FACEBOOK_MESSAGE_MAX);

  protected close(): void {
    if (!this.posting()) this.ref.close();
  }

  protected async post(): Promise<void> {
    const message = this.message().trim();
    if (!message) {
      this.error.set(this.i18n.t('Write the post text first.'));
      return;
    }
    if (message.length > FACEBOOK_MESSAGE_MAX) {
      this.error.set(this.i18n.t('Keep the text under 2,000 characters.'));
      return;
    }
    this.error.set('');
    this.posting.set(true);
    try {
      const call = httpsCallable<{ link: string; message: string }, { postId: string; url: string }>(firebaseFunctions, 'postToFacebookPage');
      const result = await call({ link: this.data.link, message });
      this.toast.success(this.i18n.t('Posted to Zebron\'s Facebook Page.'));
      this.ref.close({ url: result.data.url });
    } catch (e) {
      this.error.set(e instanceof Error && e.message ? e.message : this.i18n.t('The post could not be sent. Try again.'));
    } finally {
      this.posting.set(false);
    }
  }
}

/** A suggested Facebook message for a job, in English, and French for Cameroon jobs. */
export function jobFacebookMessage(job: {
  title: string;
  organizationName?: string;
  employmentType?: string;
  workArrangement?: string;
  location?: { city?: string; country?: string };
  compensation?: { min?: number; max?: number; currency?: string; period?: string };
  applyOnZebron?: boolean;
}): string {
  const place = [job.location?.city, job.location?.country].filter(Boolean).join(', ');
  const employer = job.organizationName || 'Zebron';
  const kind = [job.employmentType, job.workArrangement].filter(Boolean).join(', ').replace(/-/g, ' ');
  const pay = payText(job.compensation);
  const apply = job.applyOnZebron ? 'Apply on Zebron with your CV and cover letter:' : 'See the job and apply:';
  const en = [
    `We're hiring${place ? ` in ${job.location?.city || place}` : ''}! ${employer} is looking for: ${job.title}${kind ? ` (${kind})` : ''}.`,
    pay,
    apply,
  ].filter(Boolean).join('\n');
  if (!/cameroon|cameroun/i.test(job.location?.country ?? '')) return en;
  const fr = [
    `${employer} recrute${job.location?.city ? ` à ${job.location.city}` : ''} : ${job.title}.`,
    pay ? pay.replace(/\/month/, '/mois').replace(/\/year/, '/an').replace(/\/hour/, '/heure') : '',
    job.applyOnZebron ? 'Postulez sur Zebron avec votre CV et votre lettre de motivation :' : 'Voir l’offre et postuler :',
  ].filter(Boolean).join('\n');
  return `${en}\n\n${fr}`;
}

function payText(pay?: { min?: number; max?: number; currency?: string; period?: string }): string {
  if (!pay || (pay.min == null && pay.max == null)) return '';
  const currency = pay.currency === 'XAF' ? 'FCFA' : (pay.currency ?? '');
  const n = (v: number) => v.toLocaleString('en-US');
  const range = pay.min != null && pay.max != null && pay.min !== pay.max ? `${n(pay.min)}–${n(pay.max)}` : n((pay.min ?? pay.max) as number);
  const per = pay.period ? `/${pay.period}` : '';
  return currency === 'FCFA' ? `${range} FCFA${per}` : `${currency === 'USD' || !currency ? '$' : currency + ' '}${range}${per}`;
}
