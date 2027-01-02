import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { EDUCORE_STYLES } from '../educore-ui';
import { LifePage } from '../life/life-page';
import { PORTAL_LIMITS } from '../portal/portal-model';

/** Whether parents and pupils may open their portal, and what the school shows there. */
@Component({
  selector: 'app-portal-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe],
  template: `
    @if (error()) { <p class="error mb-3" role="alert" data-testid="portals-error">{{ error() }}</p> }
    @if (done()) { <p class="m-0 mb-3 text-sm font-semibold text-emerald-700" role="status" data-testid="portals-done">{{ done() }}</p> }
    <form class="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5" (ngSubmit)="save()" data-testid="portals-form">
      <h2 class="text-navy sm:col-span-2">{{ 'Parent and student portals' | t }}</h2>
      <p class="m-0 text-sm sm:col-span-2">{{ 'Parents and pupils read their school at {address}. They only see their own child, and never change anything in the school.' | t: { address: address } }}</p>
      <label class="flex min-h-10 items-center gap-2 text-sm font-semibold sm:col-span-2"><input type="checkbox" name="parents" [(ngModel)]="form.parents" data-testid="portals-parents" />{{ 'The parent portal is open' | t }}</label>
      <label class="flex min-h-10 items-center gap-2 text-sm font-semibold sm:col-span-2"><input type="checkbox" name="pupils" [(ngModel)]="form.pupils" data-testid="portals-pupils" />{{ 'The student portal is open, from 16 years and with the agreement of a parent' | t }}</label>
      <h3 class="m-0 mt-2 text-sm font-bold sm:col-span-2">{{ 'On the report card in the portal' | t }}</h3>
      <label class="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" name="rank" [(ngModel)]="form.rank" />{{ 'Show the rank' | t }}</label>
      <label class="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" name="extremes" [(ngModel)]="form.extremes" />{{ 'Show the highest and lowest average' | t }}</label>
      <p class="hint m-0 sm:col-span-2">{{ 'The average of the class appears only from 10 ranked pupils. The printed report card does not change.' | t }}</p>
      @for (field of fields; track field.key) {
        <label class="field">{{ field.fr | t }}<textarea [name]="field.key + 'Fr'" rows="3" [(ngModel)]="form[field.key].fr" [maxlength]="limit" lang="fr" [attr.data-testid]="'portals-' + field.key + '-fr'"></textarea></label>
        <label class="field">{{ field.en | t }}<textarea [name]="field.key + 'En'" rows="3" [(ngModel)]="form[field.key].en" [maxlength]="limit" lang="en"></textarea></label>
      }
      <div class="flex flex-wrap gap-2 sm:col-span-2">
        <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="portals-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
        <a class="btn" [routerLink]="[educore.base(), 'portal']" data-testid="see-as-parent"><mat-icon>visibility</mat-icon>{{ 'See as a parent' | t }}</a>
        <a class="btn" [routerLink]="[educore.base(), 'families']">{{ 'Links to confirm' | t }}</a>
      </div>
    </form>
    <section class="card mt-4 p-4 text-sm sm:p-5">
      <h2 class="text-navy">{{ 'How a parent gets in' | t }}</h2>
      <ol class="mb-0 mt-2 list-decimal pl-5"><li>{{ 'The office opens the pupil, adds the parent and prints the invitation.' | t }}</li><li>{{ 'The office gives the paper in person, after checking who the parent is.' | t }}</li><li>{{ 'The parent signs in and types the code and the pupil’s number.' | t }}</li><li>{{ 'The office confirms the account under Links to confirm.' | t }}</li></ol>
      <p class="mb-0 mt-2">{{ 'A report card appears only after Show to parents, on the page Report cards.' | t }}</p>
    </section>
  `,
  styles: [EDUCORE_STYLES],
})
export class PortalSettingsComponent extends LifePage {
  protected readonly limit = PORTAL_LIMITS.text;
  protected readonly address = typeof location === 'undefined' ? '' : `${location.host}/my-school`;
  protected readonly fields = [
    { key: 'contact', fr: 'How to reach the school, in French', en: 'How to reach the school, in English' },
    { key: 'pay', fr: 'How to pay the fees, in French', en: 'How to pay the fees, in English' },
    { key: 'care', fr: 'Whom to speak to when worried about a child, in French', en: 'Whom to speak to when worried about a child, in English' },
  ] as const;
  protected form = structuredClone(this.educore.portals());

  protected async save(): Promise<void> {
    await this.run(async () => {
      await this.educore.call('savePortals', { portals: this.form });
      await this.educore.refresh();
      return 'Saved.';
    });
  }
}
