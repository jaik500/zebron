import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../core/i18n/i18n.service';
import { LocalDatePipe } from '../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { FIELD_STYLES } from '../inventory/inventory-ui';
import { TaskFormComponent } from './task-form.component';
import { Person, REPEATS, Task, TaskState, dayText, isLate } from './work-model';
import { WorkStore } from './work.store';

/** One task: a line that opens to its details, its comments and what can be done with it. */
@Component({
  selector: 'app-task-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, LocalDatePipe, MatIconModule, TaskFormComponent, TranslatePipe],
  template: `
    <article class="card" [attr.data-testid]="'task-' + task().id">
      <div class="flex items-start gap-1 p-1.5 pr-3">
        @if (mine() && task().state !== 'cancelled') {
          <button type="button" class="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-slate-100" [disabled]="busy()" (click)="move(task().open ? 'done' : 'todo')" data-testid="task-tick"
            [attr.aria-label]="(task().open ? 'Mark as done: {title}' : 'Open again: {title}') | t: { title: task().title }">
            <mat-icon aria-hidden="true" [class]="task().open ? '!text-slate-500' : '!text-brand'">{{ task().open ? 'radio_button_unchecked' : 'check_circle' }}</mat-icon>
          </button>
        } @else { <span class="w-2 shrink-0"></span> }
        <button type="button" class="min-w-0 flex-1 rounded-lg py-1.5 text-left" [attr.aria-expanded]="open()" (click)="toggle()" data-testid="task-open">
          <span class="block break-words text-sm font-semibold text-navy" [class.line-through]="!task().open" translate="no">{{ task().title }}</span>
          <span class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
            @if (!mine()) { <span translate="no" [class.text-red-700]="task().left">{{ task().assigneeName }}</span> }
            @else if (!task().own && task().byUid !== uid()) { <span>{{ 'From {name}' | t: { name: task().byName } }}</span> }
            @if (task().due) { <span [class]="late() ? 'font-semibold text-red-700' : ''">{{ day() }}</span> }
            @if (task().repeat !== 'none') { <span>{{ repeats[task().repeat] | t }}</span> }
            @if (task().left) { <span class="pill bg-red-50 text-red-800">{{ 'Needs another person' | t }}</span> }
            @if (task().high && task().open) { <span class="pill bg-amber-50 text-amber-900">{{ 'Important' | t }}</span> }
            @if (task().state === 'doing') { <span class="pill bg-teal-50 text-teal-900">{{ 'Doing it' | t }}</span> }
            @if (task().state === 'blocked') { <span class="pill bg-red-50 text-red-800">{{ 'Is blocked' | t }}</span> }
            @if (task().comments.length) { <span class="inline-flex items-center gap-0.5"><mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">chat_bubble_outline</mat-icon>{{ task().comments.length }}<span class="sr-only">{{ 'Comments' | t }}</span></span> }
          </span>
        </button>
        <mat-icon aria-hidden="true" class="mt-2.5 shrink-0 !text-slate-400">{{ open() ? 'expand_less' : 'expand_more' }}</mat-icon>
      </div>

      @if (error()) { <p class="error px-4 pb-3" role="alert" data-testid="task-card-error">{{ error() }}</p> }

      @if (open()) {
        <div class="border-t border-slate-100 p-4" data-testid="task-details">
          @if (editing()) {
            <app-task-form [today]="today()" [task]="task()" [people]="people()" (closed)="editing.set(false)" />
          } @else {
            @if (task().state === 'blocked') { <p class="m-0 mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-800"><strong>{{ 'Is blocked' | t }}:</strong>&ngsp;<span translate="no">{{ task().reason }}</span></p> }
            @if (task().note) { <p class="m-0 mb-3 whitespace-pre-line break-words text-sm" translate="no">{{ task().note }}</p> }
            @if (!task().own) { <p class="m-0 mb-3 text-xs text-slate-600">{{ 'Given by {name}' | t: { name: task().byName } }}</p> }

            @if (blocking()) {
              <form class="mb-3 grid gap-2" (ngSubmit)="move('blocked')">
                <label class="field">{{ 'What stops you?' | t }}<input name="reason" [(ngModel)]="reason" required maxlength="300" autocomplete="off" data-testid="task-reason" /></label>
                <div class="flex gap-2">
                  <button type="submit" class="btn btn-main btn-small" [disabled]="busy()" data-testid="task-blocked-save">{{ 'Save' | t }}</button>
                  <button type="button" class="btn btn-small" (click)="blocking.set(false)">{{ 'Back' | t }}</button>
                </div>
              </form>
            } @else if (cancelling()) {
              <div class="mb-3 rounded-lg border border-slate-200 p-3" role="alertdialog" [attr.aria-label]="'Cancel this task?' | t">
                <p class="m-0 mb-2 text-sm font-semibold">{{ 'Cancel this task?' | t }}</p>
                <div class="flex gap-2">
                  <button type="button" class="btn btn-risk btn-small" [disabled]="busy()" (click)="cancel()" data-testid="task-cancel-yes">{{ 'Yes, cancel it' | t }}</button>
                  <button type="button" class="btn btn-small" (click)="cancelling.set(false)">{{ 'Keep it' | t }}</button>
                </div>
              </div>
            } @else if (task().open) {
              <div class="flex flex-wrap gap-2">
                @if (mine()) {
                  @if (task().state !== 'doing') { <button type="button" class="btn btn-small btn-line" [disabled]="busy()" (click)="move('doing')" data-testid="task-doing">{{ 'I am doing it' | t }}</button> }
                  @if (task().state !== 'blocked') { <button type="button" class="btn btn-small" [disabled]="busy()" (click)="blocking.set(true)" data-testid="task-blocked">{{ 'I am blocked' | t }}</button> }
                  <button type="button" class="btn btn-small btn-main" [disabled]="busy()" (click)="move('done')" data-testid="task-done">{{ 'Done' | t }}</button>
                }
                @if (manages()) {
                  <button type="button" class="btn btn-small" [disabled]="busy()" (click)="editing.set(true)" data-testid="task-edit">{{ 'Edit' | t }}</button>
                  <button type="button" class="btn btn-small btn-risk" [disabled]="busy()" (click)="cancelling.set(true)" data-testid="task-cancel">{{ 'Cancel the task' | t }}</button>
                }
              </div>
            }

            @if (!task().own) {
              <section class="mt-4 border-t border-slate-100 pt-3" [attr.aria-label]="'Comments' | t">
                @for (item of task().comments; track $index) {
                  <p class="m-0 mb-2 text-sm"><strong translate="no">{{ item.name }}</strong>&ngsp;<span class="text-xs text-slate-500">{{ item.at | date: 'short' }}</span><br /><span class="whitespace-pre-line break-words" translate="no">{{ item.text }}</span></p>
                }
                <form class="flex items-end gap-2" (ngSubmit)="comment()">
                  <label class="field flex-1">{{ 'Write a comment' | t }}<input name="comment" [(ngModel)]="words" maxlength="500" autocomplete="off" data-testid="task-comment" /></label>
                  <button type="submit" class="btn" [disabled]="busy() || !words.trim()" data-testid="task-comment-send">{{ 'Send' | t }}</button>
                </form>
              </section>
            }
          }
        </div>
      }
    </article>
  `,
  styles: [FIELD_STYLES],
})
export class TaskCardComponent {
  readonly task = input.required<Task>();
  readonly today = input.required<string>();
  readonly uid = input.required<string>();
  /** My team: the people it can be moved to, and the right to change it. */
  readonly people = input<readonly Person[] | null>(null);

  private readonly store = inject(WorkStore);
  private readonly i18n = inject(I18nService);
  protected readonly repeats = REPEATS;
  protected readonly open = signal(false);
  protected readonly editing = signal(false);
  protected readonly blocking = signal(false);
  protected readonly cancelling = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected reason = '';
  protected words = '';

  protected readonly mine = computed(() => this.task().assigneeUid === this.uid());
  protected readonly manages = computed(() => this.task().byUid === this.uid() || (!!this.people() && (!this.mine() || (this.store.team()?.manager ?? false))));
  protected readonly late = computed(() => isLate(this.task(), this.today()));
  protected readonly day = computed(() => dayText(this.task().due, this.i18n.language(), this.today()));

  protected toggle(): void {
    this.open.update((open) => !open);
    for (const state of [this.editing, this.blocking, this.cancelling]) state.set(false);
  }

  private async send(op: string, data: Record<string, unknown>): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.store.change(op, { taskId: this.task().id, ...data });
      return true;
    } catch (error) {
      this.error.set(this.store.explain(error));
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  protected async move(state: TaskState): Promise<void> {
    if (await this.send('moveTask', { state, reason: this.reason, revision: this.task().revision })) {
      this.blocking.set(false);
      this.reason = '';
    }
  }

  protected async comment(): Promise<void> {
    if (this.words.trim() && (await this.send('comment', { text: this.words }))) this.words = '';
  }

  protected async cancel(): Promise<void> {
    if (!(await this.send('cancelTask', { revision: this.task().revision }))) this.cancelling.set(false);
  }
}
