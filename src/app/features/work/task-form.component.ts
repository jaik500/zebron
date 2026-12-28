import { ChangeDetectionStrategy, Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { FIELD_STYLES } from '../inventory/inventory-ui';
import { Person, REPEATS, Repeat, Task, newRequestId } from './work-model';
import { WorkStore } from './work.store';

/** A new task, or a change of one: for oneself, or for the people given. */
@Component({
  selector: 'app-task-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, TranslatePipe],
  template: `
    <form (ngSubmit)="save()" class="grid gap-3 sm:grid-cols-2" data-testid="task-form">
      <label class="field sm:col-span-2">{{ 'What has to be done?' | t }}
        <input name="title" [(ngModel)]="title" required maxlength="140" autocomplete="off" data-testid="task-title" />
      </label>
      @if (people(); as list) {
        <label class="field">{{ 'Who does it?' | t }}
          <select name="person" [(ngModel)]="person" required data-testid="task-person">
            <option value="">{{ 'Choose a person' | t }}</option>
            @for (item of list; track item.uid) { <option [value]="item.uid" translate="no">{{ item.name }}</option> }
          </select>
        </label>
      }
      <label class="field">{{ 'By which day? (optional)' | t }}
        <input type="date" name="due" [(ngModel)]="due" [min]="task()?.due && task()!.due < today() ? task()!.due : today()" data-testid="task-due" />
      </label>
      <label class="field">{{ 'Repeat' | t }}
        <select name="repeat" [(ngModel)]="repeat" data-testid="task-repeat">
          @for (item of repeats; track item[0]) { <option [value]="item[0]">{{ item[1] | t }}</option> }
        </select>
      </label>
      <label class="field sm:col-span-2">{{ 'Details (optional)' | t }}
        <textarea name="note" [(ngModel)]="note" rows="3" maxlength="2000" data-testid="task-note"></textarea>
      </label>
      <label class="flex min-h-10 items-center gap-2 text-sm font-semibold sm:col-span-2">
        <input type="checkbox" name="high" [(ngModel)]="high" class="h-5 w-5 accent-[var(--color-brand)]" data-testid="task-high" />{{ 'Important' | t }}
      </label>
      @if (error()) { <p class="error sm:col-span-2" role="alert" data-testid="task-error">{{ error() }}</p> }
      <div class="flex gap-2 sm:col-span-2">
        <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="task-save">{{ (busy() ? 'Saving…' : task() ? 'Save' : people() ? 'Give the task' : 'Add the task') | t }}</button>
        <button type="button" class="btn" [disabled]="busy()" (click)="closed.emit()">{{ 'Cancel' | t }}</button>
      </div>
    </form>
  `,
  styles: [FIELD_STYLES],
})
export class TaskFormComponent implements OnInit {
  readonly today = input.required<string>();
  /** Whom it can be given to; without a list, it is for oneself. */
  readonly people = input<readonly Person[] | null>(null);
  readonly personUid = input('');
  readonly task = input<Task | null>(null);
  readonly closed = output<void>();

  private readonly store = inject(WorkStore);
  private readonly requestId = newRequestId();
  protected readonly repeats = Object.entries(REPEATS) as [Repeat, string][];
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected title = '';
  protected note = '';
  protected due = '';
  protected high = false;
  protected repeat: Repeat = 'none';
  protected person = '';

  ngOnInit(): void {
    const task = this.task();
    this.person = task ? (task.left ? '' : task.assigneeUid) : this.personUid();
    if (task) ({ title: this.title, note: this.note, due: this.due, high: this.high, repeat: this.repeat } = task);
  }

  protected async save(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    const saved = this.task();
    const data = { task: { title: this.title, note: this.note, due: this.due ?? '', high: this.high, repeat: this.repeat }, assigneeUid: this.person };
    try {
      if (saved) await this.store.change('editTask', { ...data, taskId: saved.id, revision: saved.revision });
      else await this.store.change('giveTask', { ...data, requestId: this.requestId });
      this.closed.emit();
    } catch (error) {
      this.error.set(this.store.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
