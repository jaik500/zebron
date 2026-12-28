import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { FIELD_STYLES } from '../inventory/inventory-ui';
import { TaskCardComponent } from './task-card.component';
import { TaskFormComponent } from './task-form.component';
import { LINE_KINDS, MISSING, dayText, groupsOf } from './work-model';
import { WorkStore } from './work.store';

/** Everything this person has to do, from every application, the most urgent first. */
@Component({
  selector: 'app-work-today',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, RouterLink, TaskCardComponent, TaskFormComponent, TranslatePipe],
  template: `
    @if (store.page(); as page) {
      <div class="mb-3">
        @if (adding()) {
          <div class="card p-4"><app-task-form [today]="page.today" (closed)="adding.set(false)" /><p class="hint m-0 mt-3">{{ 'Only you see the tasks you write down for yourself.' | t }}</p></div>
        } @else {
          <button type="button" class="btn btn-line btn-small bg-white" (click)="adding.set(true)" data-testid="work-add"><mat-icon aria-hidden="true">add</mat-icon>{{ 'Add a task for myself' | t }}</button>
        }
      </div>
      @if (missing()) {
        <p class="mb-3 mt-0 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="status" data-testid="work-missing">{{ 'Could not be read just now: {names}. The rest of your list is complete.' | t: { names: missing() } }}</p>
      }
      @for (group of groups(); track group.id) {
        <section class="mb-5" [attr.data-testid]="'work-group-' + group.id">
          @if (group.id === 'closed') {
            <button type="button" class="mb-2 flex min-h-9 items-center gap-1 text-sm font-semibold text-slate-600" [attr.aria-expanded]="showClosed()" (click)="showClosed.set(!showClosed())" data-testid="work-closed">{{ group.label | t }} ({{ group.entries.length }})<mat-icon aria-hidden="true">{{ showClosed() ? 'expand_less' : 'expand_more' }}</mat-icon></button>
          } @else {
            <h2 class="m-0 mb-2 text-sm font-bold" [class]="group.id === 'late' ? 'text-red-700' : 'text-navy'">{{ group.label | t }} ({{ group.entries.length }})</h2>
          }
          @if (group.id !== 'closed' || showClosed()) {
            <div class="grid gap-2">
              @for (entry of group.entries; track entry.key) {
                @if (entry.task; as task) {
                  <app-task-card [task]="task" [today]="page.today" [uid]="page.uid" />
                } @else if (entry.line; as line) {
                  <a class="card flex items-center gap-3 p-3 hover:border-brand" [routerLink]="line.link" [attr.data-testid]="'line-' + line.kind">
                    <mat-icon aria-hidden="true" class="shrink-0 !text-brand">{{ kinds[line.kind].icon }}</mat-icon>
                    <span class="min-w-0 flex-1">
                      <span class="block break-words text-sm font-semibold text-navy" translate="no">{{ line.title }}</span>
                      <span class="block text-xs text-slate-600">{{ kinds[line.kind].label | t }}@if (line.detail) { · <span translate="no">{{ line.detail }}</span> }@if (line.due) { · {{ day(line.due) }} }</span>
                    </span>
                    <mat-icon aria-hidden="true" class="shrink-0 !text-slate-400">chevron_right</mat-icon>
                  </a>
                }
              }
            </div>
          }
        </section>
      }
      @if (nothing()) {
        <div class="card p-6 text-center" data-testid="work-nothing">
          <p class="m-0 text-base font-bold text-navy">{{ 'Nothing waits for you.' | t }}</p>
          <p class="mx-auto mb-0 mt-1 max-w-md text-sm text-slate-600">{{ 'Tasks from your manager, courses, approvals and requests appear here.' | t }}</p>
        </div>
      }
    } @else if (store.error()) {
      <div class="card p-5 text-sm" role="alert"><p class="m-0">{{ store.error() }}</p><button type="button" class="btn btn-main mt-3" (click)="store.load()">{{ 'Try again' | t }}</button></div>
    } @else {
      <div class="grid gap-2" aria-hidden="true">@for (item of [1, 2, 3]; track item) { <div class="h-16 animate-pulse rounded-2xl bg-slate-100"></div> }</div>
    }
  `,
  styles: [FIELD_STYLES],
})
export class WorkTodayComponent {
  protected readonly store = inject(WorkStore);
  private readonly i18n = inject(I18nService);
  protected readonly kinds = LINE_KINDS;
  protected readonly adding = signal(false);
  protected readonly showClosed = signal(false);
  protected readonly groups = computed(() => {
    const page = this.store.page();
    return page ? groupsOf(page.tasks, page.lines, page.today) : [];
  });
  protected readonly nothing = computed(() => this.groups().every((group) => group.id === 'closed'));
  protected readonly missing = computed(() => (this.store.page()?.missing ?? []).map((name) => this.i18n.t(MISSING[name] ?? name)).join(', '));

  protected day(due: string): string {
    return dayText(due, this.i18n.language(), this.store.page()?.today);
  }
}
