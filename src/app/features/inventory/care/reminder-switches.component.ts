import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HotToastService } from '@ngxpert/hot-toast';
import { doc, getDoc } from 'firebase/firestore';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { FIELD_STYLES } from '../inventory-ui';
import { InventoryService } from '../inventory.service';
import { REMINDER_HINTS, REMINDER_KINDS, REMINDER_LABELS, ReminderKind } from './care-model';

/** Rules, Reminders: which ones the organization wants. */
@Component({
  selector: 'app-reminder-switches',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, TranslatePipe],
  template: `
    <section class="card mt-4 p-4 sm:p-5">
      <p class="m-0 text-sm text-slate-600">{{ 'Every morning, managers get one notification in Zebron for everything new. Nothing is sent by email or SMS.' | t }}</p>
      @if (on(); as switches) {
        <form (ngSubmit)="save()" class="mt-3">
          <div class="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            @for (kind of kinds; track kind) {
              <label class="flex cursor-pointer items-start gap-3 border-b border-slate-100 py-2.5 text-sm">
                <input type="checkbox" class="mt-0.5 h-4 w-4 shrink-0" [name]="kind" [(ngModel)]="switches[kind]" [attr.data-testid]="'remind-' + kind" />
                <span><strong>{{ labels[kind] | t }}</strong><span class="hint block">{{ hints[kind] | t }}</span></span>
              </label>
            }
          </div>
          <button type="submit" class="btn btn-small btn-main mt-3" [disabled]="busy()" data-testid="reminders-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
        </form>
      } @else if (!error()) {
        <div class="mt-3 h-32 animate-pulse rounded-xl bg-slate-100" aria-hidden="true"></div>
      }
      @if (error()) { <p class="error mt-3" role="alert">{{ error() }}</p> }
    </section>
  `,
  styles: [FIELD_STYLES],
})
export class ReminderSwitchesComponent {
  private readonly inventory = inject(InventoryService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  protected readonly kinds = REMINDER_KINDS;
  protected readonly labels = REMINDER_LABELS;
  protected readonly hints = REMINDER_HINTS;
  protected readonly on = signal<Record<ReminderKind, boolean> | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    getDoc(doc(this.inventory.database(), 'tenants', this.inventory.organizationId(), 'settings', 'automation')).then(
      (saved) => this.on.set(Object.fromEntries(REMINDER_KINDS.map((kind) => [kind, saved.get('reminders')?.[kind] !== false])) as Record<ReminderKind, boolean>),
      (error) => this.error.set(this.inventory.explain(error)),
    );
  }

  protected async save(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.inventory.call('saveReminders', { reminders: this.on() });
      this.toast.success(this.i18n.t('Saved.'));
    } catch (error) {
      this.error.set(this.inventory.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
