import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { ChecklistItem } from './employees.service';

/**
 * An onboarding checklist (ZEB-PLT-ARC-004, phase 2): steps with a tick,
 * who ticked it and when. Used on the Employees page (staff tick any step)
 * and on My employment (the employee ticks steps marked "employee does
 * this"; `employeeView`). Zebron ticks two steps itself (`auto`): the
 * account step, and the training step, where staff get "Assign training?"
 * with the way to the courses (`trainingLink`).
 */
@Component({
  selector: 'app-employee-checklist',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, MatIconModule, TranslatePipe],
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
            @if (item.auto === 'training' && !item.done && trainingLink(); as link) {
              @if (assigning()) {
                <div class="mt-1 rounded-lg bg-slate-50 p-2 dark:bg-slate-800" data-testid="assign-training-link">
                  @if (hasCourses()) {
                  <a [routerLink]="link" class="inline-flex min-h-9 items-center gap-1 font-semibold text-brand hover:underline"><mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">school</mat-icon>{{ 'Choose the courses' | t }}</a>
                  <p class="m-0 text-xs text-slate-600 dark:text-slate-300">{{ 'Press the three dots beside a published course, then Assign, and tick {name}. This step then ticks itself.' | t: { name: employeeName() } }}</p>
                  <p class="m-0 mt-1 text-xs text-slate-600 dark:text-slate-300">{{ '{name} is not in the list? Invite them first: Administration, then Invite member.' | t: { name: employeeName() } }}</p>
                  } @else {
                    <p class="m-0 text-xs text-slate-600 dark:text-slate-300">{{ 'Your organization does not use Zebron courses yet. An owner or administrator can request them: Contract & Billing, then Applications.' | t }}</p>
                    <p class="m-0 mt-1 text-xs text-slate-600 dark:text-slate-300">{{ 'Training given another way? Tick this step yourself.' | t }}</p>
                  }
                </div>
              } @else {
                <div class="mt-1 flex flex-wrap items-center gap-2" data-testid="assign-training">
                  <span class="text-xs font-semibold">{{ 'Assign training?' | t }}</span>
                  <button type="button" (click)="assigning.set(true)" class="h-8 rounded-full bg-brand px-4 text-xs font-semibold text-white" [attr.aria-label]="('Assign training?' | t) + ' ' + ('Yes' | t)">{{ 'Yes' | t }}</button>
                </div>
              }
            }
            @if (item.done && item.doneAt) {
              <p class="m-0 text-xs text-slate-500">{{ 'Done by {name} on {date}' | t: { name: item.doneByName || '—', date: (item.doneAt | date: 'medium') ?? '' } }}</p>
            } @else if (item.auto === 'account') {
              <p class="m-0 text-xs text-slate-500">{{ (item.done ? 'Ticked by Zebron.' : 'Zebron ticks this when the person signs in with the email on this record and opens My employment.') | t }}</p>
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
  /** Where courses are assigned; null hides "Assign training?". */
  readonly trainingLink = input<string[] | null>(null);
  readonly hasCourses = input(true);
  readonly employeeName = input('');
  readonly toggle = output<{ item: ChecklistItem; done: boolean }>();

  /** Yes was pressed; asked again for the next person. */
  protected readonly assigning = linkedSignal({ source: this.employeeName, computation: () => false });
  protected readonly done = computed(() => this.items().filter((item) => item.done).length);

  protected canTick(item: ChecklistItem): boolean {
    return item.auto !== 'account' && (!this.employeeView() || item.byEmployee);
  }
}
