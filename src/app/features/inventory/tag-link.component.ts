import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { FIELD_STYLES } from './inventory-ui';

type Answer = { on: boolean; name?: string; logoUrl?: string; sent?: boolean };

/**
 * /t/:orgKey/:tag, the address in a tag's QR code: opens the item in the
 * organization's register, after signing in if needed. For visitors without
 * an account, "Found this item?" where the organization's owner switched it
 * on (design 8.7): its public name and a message form. Nothing about the item
 * is shown here, not even whether the tag exists.
 */
@Component({
  selector: 'app-tag-link',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, TranslatePipe],
  template: `
    @if (page(); as organization) {
      <main class="mx-auto mt-16 w-full max-w-lg px-4 py-8" data-testid="found-page">
        <div class="card p-5 sm:p-6">
          @if (organization.logoUrl) { <img [src]="organization.logoUrl" alt="" class="mb-3 max-h-16 max-w-40 object-contain" referrerpolicy="no-referrer" /> }
          <h1 class="m-0 text-xl font-semibold text-navy">{{ 'Found this item?' | t }}</h1>
          <p class="m-0 mt-1 text-sm">{{ 'It carries a tag of {organization}. Thank you for telling them.' | t: { organization: organization.name || '' } }}</p>
          @if (sent()) {
            <p class="m-0 mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900" role="status" data-testid="found-sent">{{ 'Your message was sent to {organization}. Thank you.' | t: { organization: organization.name || '' } }}</p>
          } @else {
            <form class="mt-4 grid grid-cols-1 gap-3" (ngSubmit)="send()">
              <label class="field">{{ 'Your name' | t }}<input name="name" maxlength="80" required autocomplete="name" [(ngModel)]="v.name" data-testid="found-name" /></label>
              <label class="field">{{ 'Your phone number or email' | t }}<input name="contact" maxlength="120" required [(ngModel)]="v.contact" data-testid="found-contact" /></label>
              <label class="field">{{ 'Message' | t }}<textarea name="message" rows="4" maxlength="1000" required [(ngModel)]="v.message" [placeholder]="'Where did you find it? Where can it be collected?' | t" data-testid="found-message"></textarea></label>
              <input name="website" [(ngModel)]="v.website" tabindex="-1" autocomplete="off" aria-hidden="true" class="absolute -left-[9999px] h-px w-px" />
              <p class="hint m-0">{{ 'Your message goes to the managers of this organization only. It is deleted after 2 years.' | t }}</p>
              @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
              <button type="submit" class="btn btn-main justify-self-start" [disabled]="busy()" data-testid="found-send">{{ (busy() ? 'Sending…' : 'Send') | t }}</button>
            </form>
          }
          <p class="m-0 mt-5 border-t border-slate-100 pt-3 text-sm">{{ 'Do you work there?' | t }} <a routerLink="/login" [queryParams]="{ returnUrl: address }" class="font-semibold text-brand hover:underline" data-testid="found-login">{{ 'Sign in to open the item' | t }}</a></p>
        </div>
      </main>
    } @else {
      <main class="mt-16 grid min-h-[50vh] place-items-center p-6 text-sm text-slate-600" aria-live="polite">{{ 'Opening the item…' | t }}</main>
    }
  `,
  styles: [FIELD_STYLES],
})
export class TagLinkComponent {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly params = inject(ActivatedRoute).snapshot.paramMap;
  private readonly organizationId = this.params.get('orgKey') ?? '';
  private readonly tag = this.params.get('tag') ?? '';
  protected readonly address = `/t/${encodeURIComponent(this.organizationId)}/${encodeURIComponent(this.tag)}`;

  protected readonly page = signal<Answer | null>(null);
  protected readonly sent = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly v = { name: '', contact: '', message: '', website: '' };
  private openedAt = 0;

  constructor() {
    const auth = inject(AuthService);
    // The server renders only one line; the browser knows who is signed in.
    if (typeof window === 'undefined') return;
    const waiting = effect(() => {
      if (auth.isLoading()) return;
      waiting.destroy();
      if (auth.firebaseUser()) void this.router.navigate(['/partner/org', this.organizationId, 'inventory', 'scan'], { queryParams: { tag: this.tag }, replaceUrl: true });
      else void this.visit();
    });
  }

  private async ask(data: object): Promise<Answer> {
    const [{ httpsCallable }, { firebaseFunctions }] = await Promise.all([import('firebase/functions'), import('../../core/services/firebase-config')]);
    return (await httpsCallable<object, Answer>(firebaseFunctions, 'reportFoundItem')({ organizationId: this.organizationId, ...data })).data;
  }

  private async visit(): Promise<void> {
    const answer = await this.ask({}).catch((): Answer => ({ on: false }));
    if (!answer.on) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: this.address }, replaceUrl: true });
      return;
    }
    this.openedAt = Date.now();
    this.page.set(answer);
  }

  protected async send(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.ask({ send: true, tag: this.tag, ...this.v, elapsedMs: Date.now() - this.openedAt });
      this.sent.set(true);
    } catch (error) {
      const details = (error as { details?: { id?: string; template?: string } })?.details;
      this.error.set(details?.template ? `${this.i18n.t(details.template)} (${details.id})` : this.i18n.t('The message could not be sent. Check your connection and try again.'));
    } finally {
      this.busy.set(false);
    }
  }
}
