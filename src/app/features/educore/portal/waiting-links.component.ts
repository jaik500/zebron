import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { EDUCORE_STYLES } from '../educore-ui';
import { LifePage } from '../life/life-page';
import { FamilyLink, RELATION_LABELS } from './portal-model';

/** The accounts that used a code and wait for the office. Several can be confirmed at once. */
@Component({
  selector: 'app-waiting-links',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, RouterLink, TranslatePipe],
  template: `
    <a [routerLink]="[educore.base(), 'pupils']" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">arrow_back</mat-icon>{{ 'Pupils' | t }}</a>
    @if (!educore.may('pupils')) {
      <p class="card m-0 mt-3 p-5 text-sm">{{ 'Your role in this school does not allow this.' | t }} <span translate="no">(ZEDU-ACC-002)</span></p>
    } @else {
      <section class="card mt-3 p-4 sm:p-5">
        <h2 class="text-navy">{{ 'Links to confirm' | t }}</h2>
        <p class="m-0 mt-1 text-sm text-slate-600">{{ 'These people typed the code of an invitation. Confirm only those you know: compare the name and the email address with the person who received the paper.' | t }}</p>
        @if (error()) { <p class="error !mt-3" role="alert">{{ error() }}</p> }
        @if (done()) { <p class="m-0 mt-3 text-sm font-semibold text-emerald-700" role="status" data-testid="links-done">{{ done() }}</p> }
        @if (loading()) { <div class="mt-3 h-24 animate-pulse rounded-xl bg-slate-100" aria-hidden="true"></div> } @else {
          <ul class="lines mt-2" data-testid="waiting">
            @for (link of links(); track link.id) {
              <li class="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm">
                <input type="checkbox" class="h-5 w-5" [checked]="chosen().includes(link.id)" (change)="choose(link.id, $any($event.target).checked)" [attr.aria-label]="link.accountName || link.accountEmail" data-testid="link-check" />
                <span class="min-w-0 flex-1"><strong class="block" translate="no">{{ link.accountName || '–' }}</strong><span class="block break-all" translate="no">{{ link.accountEmail }}</span>
                  @if (!link.accountVerified) { <span class="block text-xs text-amber-900">{{ 'This email address was never confirmed. Check with the person.' | t }}</span> }
                  <span class="block text-xs text-slate-600">{{ (link.kind === 'pupil' ? 'The pupil' : relations[link.relation || 'guardian']) | t }} <span translate="no">{{ link.name }}</span> → <span translate="no">{{ link.pupilName }} ({{ link.pupilNumber }})</span></span></span>
                <button type="button" class="btn btn-small btn-risk" (click)="refuse(link)" [disabled]="busy()">{{ 'Refuse' | t }}</button>
              </li>
            } @empty { <li class="py-2 text-sm text-slate-600" data-testid="waiting-none">{{ 'Nobody is waiting.' | t }}</li> }
          </ul>
          @if (links().length) { <button type="button" class="btn btn-main mt-3" (click)="confirmAll()" [disabled]="busy() || !chosen().length" data-testid="links-confirm">{{ 'Confirm ({count})' | t: { count: chosen().length } }}</button> }
        }
      </section>
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class WaitingLinksComponent extends LifePage {
  protected readonly relations = RELATION_LABELS;
  protected readonly links = signal<FamilyLink[]>([]);
  protected readonly chosen = signal<string[]>([]);

  constructor() {
    super();
    if (this.educore.may('pupils')) void this.load(() => this.read());
  }
  private async read(): Promise<void> {
    this.links.set((await this.educore.call<{ links: FamilyLink[] }>('waitingLinks')).links);
    this.chosen.set([]);
  }
  protected choose(id: string, on: boolean): void {
    this.chosen.update((chosen) => this.toggle(chosen, id, on));
  }
  protected async confirmAll(): Promise<void> {
    await this.run(async () => {
      await this.educore.call('confirmLinks', { guardianIds: this.chosen() });
      await this.read();
      return 'Confirmed.';
    });
  }
  protected async refuse(link: FamilyLink): Promise<void> {
    if (!this.sure('Refuse this account? It sees nothing. You can give a new invitation later.')) return;
    await this.run(async () => {
      await this.educore.call('limitLink', { guardianId: link.id, stop: true });
      await this.read();
      return 'Refused.';
    });
  }
}
