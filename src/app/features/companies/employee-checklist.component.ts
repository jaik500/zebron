import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { ChecklistItem } from './employees.service';

/**
 * An onboarding checklist (ZEB-PLT-ARC-004, phase 2): steps with a tick,
 * who ticked it and when. Used on the Employees page (staff tick any step)
 * and on My employment (the employee ticks steps marked "employee does
 * this"; `employeeView`).
 */
@Component({
  selector: 'app-employee-checklist',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, MatIconModule, TranslatePipe],
  template: `
    <div class="flex items-center gap-2 text-xs text-slate-500">
      <div class="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" role="progressbar" [attr.aria-valuenow]="done()" aria-valuemin="0" [attr.aria-valuemax]="items().length">
        <div class="h-full rounded-full bg-emerald-500" [style.width.%]="items().length ? (done() * 100) / items().length : 0"></div>
      </div>
      <span class="font-semibold">{{ '{done} of {total} done' | t: { done: done(), total: items().length } }}</span>
    </div>
    <ul class="mt-2 space-y-1">
      @for (item of items(); track item.id) {
        <li class="flex items-start gap-2 rounded-lg px-1 py-1 text-sm" data-testid="checklist-step">
          <input type="checkbox" class="mt-0.5 h-4 w-4 accent-brand" [checked]="item.done" [disabled]="busy() || !canTick(item)"
            (change)="$any($event.target).checked = item.done; toggle.emit({ item, done: !item.done })" [attr.aria-label]="item.text" />
          <div class="min-w-0 flex-1">
            <span [class.line-through]="item.done" [class.text-slate-500]="item.done">{{ item.text | t }}</span>
            @if (item.byEmployee) {
              <span class="ml-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-800 dark:bg-sky-950 dark:text-sky-200">{{ (employeeView() ? 'You do this' : 'Employee does this') | t }}</span>
            }
            @if (item.done && item.doneAt) {
              <p class="m-0 text-xs text-slate-500">{{ 'Done by {name} on {date}' | t: { name: item.doneByName || '—', date: (item.doneAt | date: 'medium') ?? '' } }}</p>
            }
          </div>
        </li>
      }
    </ul>
  `,
})
export class EmployeeChecklistComponent {
  readonly items = input.required<ChecklistItem[]>();
  readonly employeeView = input(false);
  readonly busy = input(false);
  readonly toggle = output<{ item: ChecklistItem; done: boolean }>();

  protected readonly done = computed(() => this.items().filter((item) => item.done).length);

  protected canTick(item: ChecklistItem): boolean {
    return !this.employeeView() || item.byEmployee;
  }
}
