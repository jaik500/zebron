import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { FEE_NAMES, FeeLine, LIMITS, feeNames, SchoolClass, levelOf } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';
import { FeesNavComponent } from './fees-nav.component';

interface Row { id: string; en: string; fr: string; amount: number | null; dueOn: string }

/** The fees of each class: what is paid, how much, and by which day. One list can be saved for several classes. */
@Component({
  selector: 'app-educore-fee-lists',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, TranslatePipe, FeesNavComponent],
  template: `
    @if (!educore.may('seeFees')) {
      <p class="card m-0 p-5 text-sm">{{ 'Your role in this school does not allow this.' | t }} <span translate="no">(ZEDU-ACC-002)</span></p>
    } @else {
      <app-fees-nav />
      @if (error()) { <p class="error mb-3" role="alert">{{ error() }}</p> }
      @if (saved()) { <p class="m-0 mb-3 text-sm font-semibold text-emerald-700" role="status">{{ 'Saved.' | t }}</p> }
      @if (loading()) {
        <div class="h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
      } @else {
        <ul class="card lines overflow-hidden" data-testid="fee-lists">
          @for (item of educore.classes(); track item.id) {
            <li>
              <button type="button" class="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-slate-50 sm:px-4" (click)="toggle(item)" [attr.aria-expanded]="open() === item.id" data-testid="fee-class">
                <span class="flex-1 font-semibold text-navy" translate="no">{{ item.name }}</span>
                <span class="text-slate-600">{{ total(item.id) ? educore.money(total(item.id)) : ('No fee list' | t) }}</span>
                <mat-icon class="text-slate-400" aria-hidden="true">{{ open() === item.id ? 'expand_less' : 'expand_more' }}</mat-icon>
              </button>
              @if (open() === item.id) {
                <div class="grid gap-3 border-t border-slate-200 bg-slate-50 p-3 sm:p-4">
                  @if (may) {
                    <p class="hint m-0">{{ 'One line for each part the parents pay, for example registration, then each instalment. A pupil is late the day after the date.' | t }}</p>
                    @for (row of rows(); track row) {
                      <div class="card grid grid-cols-2 gap-2 p-3 sm:grid-cols-[1fr_9rem_10rem_auto] sm:items-end" data-testid="fee-line">
                        <label class="field col-span-2 sm:col-span-1">{{ 'What for' | t }}<input [(ngModel)]="row[language]" maxlength="60" list="fee-names" autocomplete="off" data-testid="fee-name" /></label>
                        <label class="field">{{ 'Amount (FCFA)' | t }}<input type="number" inputmode="numeric" min="1" step="1" [(ngModel)]="row.amount" data-testid="fee-amount" /></label>
                        <label class="field">{{ 'To pay by' | t }}<input type="date" [(ngModel)]="row.dueOn" data-testid="fee-due" /></label>
                        <button type="button" class="btn btn-small justify-self-start" (click)="drop(row)">{{ 'Remove' | t }}</button>
                      </div>
                    }
                    @if (rows().length < max) { <button type="button" class="btn btn-small justify-self-start" (click)="add()" data-testid="fee-add"><mat-icon>add</mat-icon>{{ 'Add a line' | t }}</button> }
                    <datalist id="fee-names">@for (item of names; track item.en) { <option [value]="item[language]"></option> }</datalist>
                    @if (others().length) {
                      <fieldset class="m-0 border-0 p-0"><legend class="text-sm font-semibold">{{ 'Also for these classes' | t }}</legend>
                        <p class="hint m-0">{{ 'Their own fee list is replaced.' | t }}</p>
                        <div class="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                          @for (other of others(); track other.id) { <label class="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" class="h-4 w-4" [checked]="also().has(other.id)" (change)="mark(other.id)" /><span translate="no">{{ other.name }}</span></label> }
                        </div>
                      </fieldset>
                    }
                    <button type="button" class="btn btn-main justify-self-start" (click)="save()" [disabled]="busy()" data-testid="fee-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
                  } @else {
                    <ul class="lines text-sm">
                      @for (line of fees().get(item.id) ?? []; track line.id) { <li class="flex flex-wrap justify-between gap-x-3 py-1.5"><span>{{ educore.name(line) }} · {{ 'by {date}' | t: { date: educore.day(line.dueOn) } }}</span><span class="font-semibold">{{ educore.money(line.amount) }}</span></li> }
                      @empty { <li>{{ 'This class has no fee list yet.' | t }}</li> }
                    </ul>
                  }
                </div>
              }
            </li>
          } @empty { <li class="p-4 text-sm">{{ 'No class yet.' | t }}</li> }
        </ul>
      }
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class FeeListsComponent {
  protected readonly educore = inject(EducoreService);
  protected readonly names = FEE_NAMES;
  /** A name is typed in the person's language (feeNames gives the other). */
  protected readonly language = inject(I18nService).language() === 'fr' ? ('fr' as const) : ('en' as const);
  protected readonly may = this.educore.may('fees');
  protected readonly max = LIMITS.feeLines;
  protected readonly fees = signal(new Map<string, FeeLine[]>());
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal('');
  protected readonly open = signal('');
  protected readonly rows = signal<Row[]>([]);
  protected readonly also = signal<ReadonlySet<string>>(new Set());
  /** The classes of the same level first proposed: they usually pay the same. */
  protected readonly others = computed(() => {
    const mine = this.educore.classes().find((item) => item.id === this.open());
    if (!mine) return [];
    const level = levelOf(mine.name).level;
    const rest = this.educore.classes().filter((item) => item.id !== mine.id);
    return [...rest.filter((item) => levelOf(item.name).level === level), ...rest.filter((item) => levelOf(item.name).level !== level)];
  });

  constructor() {
    const asked = inject(ActivatedRoute).snapshot.queryParamMap.get('class');
    void this.load().then(() => {
      const item = this.educore.classes().find((one) => one.id === asked);
      if (item) this.toggle(item);
    });
  }

  private async load(): Promise<void> {
    try {
      if (this.educore.may('seeFees')) this.fees.set(await this.educore.feesOf(this.educore.school()?.currentYearId ?? ''));
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected total(classId: string): number {
    return (this.fees().get(classId) ?? []).reduce((sum, line) => sum + line.amount, 0);
  }
  protected toggle(item: SchoolClass): void {
    this.saved.set(false);
    this.error.set('');
    this.also.set(new Set());
    if (this.open() === item.id) return this.open.set('');
    this.rows.set((this.fees().get(item.id) ?? []).map((line) => ({ ...line })));
    if (this.may && !this.rows().length) this.add();
    this.open.set(item.id);
  }
  protected add(): void {
    this.rows.update((rows) => [...rows, { id: '', en: '', fr: '', amount: null, dueOn: '' }]);
  }
  protected drop(row: Row): void {
    this.rows.update((rows) => rows.filter((item) => item !== row));
  }
  protected mark(id: string): void {
    this.also.update((before) => {
      const after = new Set(before);
      if (!after.delete(id)) after.add(id);
      return after;
    });
  }

  protected async save(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.saved.set(false);
    try {
      const before = new Map((this.fees().get(this.open()) ?? []).map((line) => [line.id, line]));
      const lines = this.rows().map((row) => ({ ...row, ...feeNames(row[this.language], this.language, before.get(row.id)) }));
      await this.educore.call('saveFees', { classIds: [this.open(), ...this.also()], lines });
      await this.load();
      this.open.set('');
      this.saved.set(true);
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
