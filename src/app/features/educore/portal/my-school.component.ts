import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { httpsCallable } from 'firebase/functions';

import { isProductionEnvironment } from '../../../core/environment/environments';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { AuthService } from '../../../core/services/auth.service';
import { firebaseFunctions } from '../../../core/services/firebase-config';
import { PageBarComponent } from '../../../shared/components/page-bar/page-bar.component';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';
import { PortalPerson, PortalSource } from './portal-model';
import { PortalViewComponent } from './portal-view.component';

/**
 * /my-school (ZEB-EDU-ARC-002 phases C and E): parents and pupils read their
 * school here, with any Zebron account, linked by a paper code the school gives.
 */
@Component({
  selector: 'app-my-school',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, TranslatePipe, PageBarComponent, PortalViewComponent],
  template: `
    <div class="mt-16 min-h-screen bg-gray-50 pb-24 print:mt-0">
      <app-page-bar class="print:hidden" icon="school" [title]="'My school' | t" [text]="'Results, fees and news from the school.' | t">
        <button type="button" class="zb-bar-action" (click)="signOut()" data-testid="portal-signout">{{ 'Sign out' | t }}</button>
      </app-page-bar>
      @if (preview) { <p class="m-0 border-b border-amber-300 bg-amber-50 px-3 py-2 text-center text-sm text-amber-900 print:hidden" role="note"><strong>{{ 'Preview for Zebron administrators only.' | t }}</strong></p> }
      <div class="mx-auto w-full max-w-2xl px-2 py-3 sm:px-6 sm:py-6">
        @if (error()) { <div class="card p-4"><p class="error" role="alert" data-testid="my-school-error">{{ error() }}</p><button type="button" class="btn mt-2" (click)="load()">{{ 'Try again' | t }}</button></div> }
        @else if (loading()) { <div class="h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div> }
        @else {
          @if (people().length > 1) {
            <label class="field mb-3 print:hidden">{{ 'Choose' | t }}
              <select [ngModel]="person()?.key" (ngModelChange)="key.set($event)" data-testid="portal-picker">@for (item of people(); track item.key) { <option [value]="item.key">{{ label(item) }}</option> }</select>
            </label>
          }
          @if (person(); as at) {
            @if (at.problem; as problem) {
              <section class="card p-5 text-sm" data-testid="portal-problem"><h2 class="text-navy" translate="no">{{ at.school }}</h2><p class="m-0 mt-2">{{ educore.message(problem.id, problem.template) }}</p><button type="button" class="btn mt-3" (click)="load()">{{ 'Look again' | t }}</button></section>
            } @else { <app-portal-view [source]="source()" /> }
          }
          @if (adding() || !people().length) {
            <form class="card mt-3 grid gap-3 p-5" (ngSubmit)="link()" data-testid="portal-link">
              <h2 class="text-navy">{{ 'Link your account to a pupil' | t }}</h2>
              <p class="m-0 text-sm">{{ 'The school gives you a paper with a code and the pupil’s number. The school then confirms your account before anything opens.' | t }}</p>
              <label class="field">{{ 'Code' | t }}<input name="code" [(ngModel)]="code" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" [placeholder]="sample" required data-testid="link-code" /></label>
              <label class="field">{{ 'Pupil number' | t }}<input name="number" [(ngModel)]="number" maxlength="24" autocomplete="off" autocapitalize="characters" required data-testid="link-number" /></label>
              @if (failed()) { <p class="error" role="alert" data-testid="link-error">{{ failed() }}</p> }
              <button type="submit" class="btn btn-main justify-self-start" [disabled]="busy() || !code.trim() || !number.trim()" data-testid="link-save">{{ (busy() ? 'Saving…' : 'Link') | t }}</button>
            </form>
          } @else { <button type="button" class="btn mt-4 print:hidden" (click)="adding.set(true)" data-testid="portal-add"><mat-icon>add</mat-icon>{{ 'Link another pupil' | t }}</button> }
        }
      </div>
    </div>
  `,
  styles: [EDUCORE_STYLES],
})
export class MySchoolComponent {
  protected readonly educore = inject(EducoreService);
  private readonly i18n = inject(I18nService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly preview = isProductionEnvironment();
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly failed = signal('');
  protected readonly adding = signal(false);
  protected readonly people = signal<PortalPerson[]>([]);
  protected readonly key = signal('');
  protected readonly person = computed(() => this.people().find((item) => item.key === this.key()) ?? this.people()[0] ?? null);
  protected readonly source = computed<PortalSource>(() => {
    const key = this.person()?.key;
    return (page, data = {}) => this.call(page, { ...data, key });
  });
  protected readonly sample = 'XXXX-XXXX-XXXX';
  protected code = '';
  protected number = '';

  constructor() {
    if (typeof window !== 'undefined') void this.load();
  }
  private async call<T>(op: string, data: Record<string, unknown> = {}): Promise<T> {
    return this.educore.asked<T>(() => httpsCallable<Record<string, unknown>, T>(firebaseFunctions, 'educorePortal')({ op, ...data }));
  }
  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      this.people.set((await this.call<{ people: PortalPerson[] }>('people')).people);
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.loading.set(false);
    }
  }
  protected async link(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.failed.set('');
    try {
      const { key } = await this.call<{ key: string }>('link', { code: this.code, number: this.number });
      this.code = this.number = '';
      this.adding.set(false);
      await this.load();
      this.key.set(key);
    } catch (error) {
      this.failed.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
  protected label(item: PortalPerson): string {
    return item.name ? `${item.name} · ${item.school}` : `${item.school} · ${this.i18n.t('not open yet')}`;
  }
  protected async signOut(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/login');
  }
}
