import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { FeeLine, FeeState, Pupil, feeState, fullName, schoolDay } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';
import { FeesNavComponent } from './fees-nav.component';

/** Who still owes in a class. A pupil opens their payments. */
@Component({
  selector: 'app-educore-fees',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe, FeesNavComponent],
  template: `
    @if (!educore.may('seeFees')) {
      <p class="card m-0 p-5 text-sm">{{ 'Your role in this school does not allow this.' | t }} <span translate="no">(ZEDU-ACC-002)</span></p>
    } @else {
      <app-fees-nav />
      <div class="grid grid-cols-2 gap-3 sm:max-w-lg">
        <label class="field">{{ 'Class' | t }}
          <select [ngModel]="classId()" (ngModelChange)="choose($event)" data-testid="fees-class">@for (item of educore.classes(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }</select>
        </label>
        <label class="field">{{ 'Show' | t }}
          <select [ngModel]="show()" (ngModelChange)="show.set($event)" data-testid="fees-show">
            <option value="all">{{ 'Everyone' | t }}</option><option value="owing">{{ 'Still owe' | t }}</option><option value="late">{{ 'Late' | t }}</option>
          </select>
        </label>
      </div>
      @if (error()) { <p class="error mt-3" role="alert">{{ error() }}</p> }
      @if (loading()) {
        <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
      } @else if (!educore.classes().length) {
        <p class="card m-0 mt-3 p-5 text-sm">{{ 'No class yet.' | t }}</p>
      } @else if (!lines().length) {
        <p class="card m-0 mt-3 p-5 text-sm" data-testid="fees-none">{{ 'This class has no fee list yet.' | t }}
          @if (educore.may('fees')) { <a class="font-semibold text-brand hover:underline" [routerLink]="[educore.base(), 'fees', 'lists']" [queryParams]="{ class: classId() }">{{ 'Write the fee list' | t }}</a> }</p>
      } @else {
        <dl class="card m-0 mt-3 grid gap-1 px-4 py-3 sm:max-w-lg sm:grid-cols-3 sm:gap-2 sm:text-center" data-testid="fees-totals">
          <div class="flex items-baseline justify-between gap-3 sm:block"><dt class="text-sm text-slate-600 sm:text-xs">{{ 'Paid' | t }}</dt><dd class="m-0 text-sm font-bold text-emerald-700">{{ educore.money(totals().paid) }}</dd></div>
          <div class="flex items-baseline justify-between gap-3 sm:block"><dt class="text-sm text-slate-600 sm:text-xs">{{ 'Left to pay' | t }}</dt><dd class="m-0 text-sm font-bold text-navy">{{ educore.money(totals().left) }}</dd></div>
          <div class="flex items-baseline justify-between gap-3 sm:block"><dt class="text-sm text-slate-600 sm:text-xs">{{ 'Of which late' | t }}</dt><dd class="m-0 text-sm font-bold text-red-700">{{ educore.money(totals().late) }}</dd></div>
        </dl>
        <p class="mb-2 mt-3 text-sm text-slate-600">{{ 'Pupils: {count}' | t: { count: shown().length } }}</p>
        <ul class="card lines overflow-hidden" data-testid="fees-list">
          @for (row of shown(); track row.pupil.id) {
            <li><a [routerLink]="[educore.base(), 'fees', 'pupil', row.pupil.id]" class="flex items-center gap-3 px-3 py-2 hover:bg-slate-50 sm:px-4" data-testid="fees-row">
              <span class="min-w-0 flex-1"><span class="block text-sm font-semibold text-navy" translate="no">{{ fullName(row.pupil) }}</span><span class="block text-xs text-slate-500" translate="no">{{ row.pupil.number }}</span></span>
              <span class="shrink-0 text-right text-sm">
                @if (row.state.left > 0) { <span class="block font-semibold">{{ educore.money(row.state.left) }}</span>
                  @if (row.state.late) { <span class="block text-xs font-semibold text-red-700">{{ 'Late: {amount}' | t: { amount: educore.money(row.state.late) } }}</span> } }
                @else if (row.state.left < 0) { <span class="font-semibold text-amber-800">{{ 'Paid too much: {amount}' | t: { amount: educore.money(-row.state.left) } }}</span> }
                @else { <span class="font-semibold text-emerald-700">{{ 'All paid' | t }}</span> }
              </span>
              <mat-icon class="shrink-0 text-slate-400" aria-hidden="true">chevron_right</mat-icon>
            </a></li>
          } @empty { <li class="p-4 text-sm text-slate-600">{{ 'Nobody here.' | t }}</li> }
        </ul>
        <p class="hint mt-2">{{ 'Pupils who left are not in this list. Open them under Pupils to see what they paid.' | t }}</p>
      }
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class FeesComponent {
  protected readonly educore = inject(EducoreService);
  private readonly router = inject(Router);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap);
  protected readonly fullName = fullName;
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly show = signal<'all' | 'owing' | 'late'>('all');
  protected readonly lines = signal<FeeLine[]>([]);
  private readonly rows = signal<{ pupil: Pupil; state: FeeState }[]>([]);
  protected readonly classId = computed(() => {
    const asked = this.query()?.get('class');
    return (this.educore.classes().find((item) => item.id === asked) ?? this.educore.classes()[0])?.id ?? '';
  });
  protected readonly shown = computed(() => this.rows().filter(({ state }) => this.show() === 'all' || (this.show() === 'late' ? state.late > 0 : state.left > 0)));
  protected readonly totals = computed(() => this.rows().reduce(
    (sum, { state }) => ({ paid: sum.paid + state.paid, left: sum.left + Math.max(0, state.left), late: sum.late + state.late }), { paid: 0, left: 0, late: 0 },
  ));

  constructor() {
    effect(() => {
      const id = this.classId();
      untracked(() => void this.load(id));
    });
  }

  protected choose(id: string): void {
    void this.router.navigate([], { queryParams: { class: id }, replaceUrl: true });
  }

  private async load(id: string): Promise<void> {
    this.error.set('');
    if (!id || !this.educore.may('seeFees')) return this.loading.set(false);
    this.loading.set(true);
    try {
      const [lines, pupils, accounts] = await Promise.all([this.educore.feesOfClass(id), this.educore.pupilsOf(id), this.educore.accountsOf(id)]);
      if (id !== this.classId()) return;
      const today = schoolDay();
      const byPupil = new Map(accounts.map((item) => [item.pupilId, item]));
      this.lines.set(lines);
      this.rows.set(pupils.map((pupil) => ({ pupil, state: feeState(lines, byPupil.get(pupil.id), today) })));
    } catch (error) {
      if (id === this.classId()) this.error.set(this.educore.explain(error));
    } finally {
      if (id === this.classId()) this.loading.set(false);
    }
  }
}
