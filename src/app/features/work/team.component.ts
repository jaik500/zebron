import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { firebaseAuth } from '../../core/services/firebase-config';
import { FIELD_STYLES } from '../inventory/inventory-ui';
import { TaskCardComponent } from './task-card.component';
import { TaskFormComponent } from './task-form.component';
import { TeamFormComponent } from './team-form.component';
import { inOrder, rowsOf } from './work-model';
import { WorkStore } from './work.store';

/** Managers and team leads: who has what, what is late, and giving a task. */
@Component({
  selector: 'app-work-team',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, TaskCardComponent, TaskFormComponent, TeamFormComponent, TranslatePipe],
  template: `
    @if (store.team(); as page) {
      <div class="mb-4">
        @if (giving()) {
          <div class="card p-4"><app-task-form [today]="page.today" [people]="page.people" [personUid]="chosen()" (closed)="giving.set(false)" /></div>
        } @else {
          <button type="button" class="btn btn-main" (click)="giving.set(true)" data-testid="team-give"><mat-icon aria-hidden="true">add_task</mat-icon>{{ 'Give a task' | t }}</button>
        }
      </div>

      @if (left().length) {
        <section class="mb-5" data-testid="team-left">
          <h2 class="m-0 mb-2 text-sm font-bold text-red-700">{{ 'Tasks of people who left ({count})' | t: { count: left().length } }}</h2>
          <div class="grid gap-2">@for (task of left(); track task.id) { <app-task-card [task]="task" [today]="page.today" [uid]="uid" [people]="page.people" /> }</div>
        </section>
      }

      <section class="mb-5">
        <h2 class="m-0 mb-2 text-sm font-bold text-navy">{{ 'People' | t }}</h2>
        <div class="card divide-y divide-slate-100 overflow-hidden">
          @for (row of rows(); track row.uid) {
            <button type="button" class="flex min-h-12 w-full flex-wrap items-center gap-x-2 gap-y-1 px-4 py-2 text-left text-sm hover:bg-slate-50" [class.bg-teal-50]="chosen() === row.uid" [attr.aria-pressed]="chosen() === row.uid" (click)="choose(row.uid)" [attr.data-testid]="'team-person-' + row.uid">
              <span class="min-w-[45%] flex-1 break-words font-semibold text-navy" translate="no">{{ row.name }}</span>
              @if (row.blocked) { <span class="pill bg-red-50 text-red-800">{{ 'Blocked: {count}' | t: { count: row.blocked } }}</span> }
              @if (row.late) { <span class="pill bg-red-50 text-red-800">{{ 'Late: {count}' | t: { count: row.late } }}</span> }
              <span class="pill bg-slate-100 text-slate-700">{{ 'Open: {count}' | t: { count: row.open } }}</span>
            </button>
          }
        </div>
        <p class="hint m-0 mt-2">{{ 'Press a name to see only that person. Tasks people wrote down for themselves are not shown.' | t }}</p>
      </section>

      <section class="mb-5" data-testid="team-tasks">
        <h2 class="m-0 mb-2 text-sm font-bold text-navy">{{ (chosen() ? 'Tasks of {name} ({count})' : 'All tasks ({count})') | t: { name: chosenName(), count: tasks().length } }}</h2>
        <div class="grid gap-2">
          @for (task of tasks(); track task.id) { <app-task-card [task]="task" [today]="page.today" [uid]="uid" [people]="page.people" /> }
          @empty { <p class="card m-0 p-4 text-sm text-slate-600">{{ 'No open tasks.' | t }}</p> }
        </div>
      </section>

      <section data-testid="team-teams">
        <h2 class="m-0 mb-2 text-sm font-bold text-navy">{{ 'Teams' | t }}</h2>
        <div class="grid gap-2">
          @for (team of page.teams; track team.id) {
            <div class="card p-4">
              @if (editing() === team.id) {
                <app-team-form [people]="page.people" [team]="team" (closed)="editing.set('')" />
              } @else {
                <div class="flex items-start gap-3">
                  <p class="m-0 min-w-0 flex-1 text-sm"><strong class="block text-navy" translate="no">{{ team.name }}</strong><span class="text-slate-600">{{ 'led by {name}' | t: { name: team.leadName } }}</span><br /><span class="break-words text-slate-600" translate="no">{{ names(team.members) }}</span></p>
                  @if (page.manager) { <button type="button" class="btn btn-small" (click)="editing.set(team.id)" data-testid="team-edit">{{ 'Edit' | t }}</button> }
                </div>
              }
            </div>
          }
          @if (page.manager) {
            @if (editing() === 'new') { <div class="card p-4"><app-team-form [people]="page.people" (closed)="editing.set('')" /></div> }
            @else {
              @if (!page.teams.length) { <p class="hint m-0">{{ 'With a team, a person who is not a manager can lead others: give them tasks and see how far they are.' | t }}</p> }
              <div><button type="button" class="btn btn-small bg-white" (click)="editing.set('new')" data-testid="team-new"><mat-icon aria-hidden="true">group_add</mat-icon>{{ 'New team' | t }}</button></div>
            }
          }
        </div>
      </section>
    } @else if (store.error()) {
      <div class="card p-5 text-sm" role="alert"><p class="m-0">{{ store.error() }}</p><button type="button" class="btn btn-main mt-3" (click)="store.loadTeam()">{{ 'Try again' | t }}</button></div>
    } @else { <div class="h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div> }
  `,
  styles: [FIELD_STYLES],
})
export class WorkTeamComponent {
  protected readonly store = inject(WorkStore);
  protected readonly uid = typeof window === 'undefined' ? '' : (firebaseAuth.currentUser?.uid ?? '');
  protected readonly giving = signal(false);
  protected readonly editing = signal('');
  protected readonly chosen = signal('');

  private readonly all = computed(() => inOrder(this.store.team()?.tasks ?? []));
  protected readonly left = computed(() => this.all().filter((task) => task.left));
  protected readonly tasks = computed(() => this.all().filter((task) => !task.left && (!this.chosen() || task.assigneeUid === this.chosen())));
  protected readonly rows = computed(() => {
    const page = this.store.team();
    return page ? rowsOf(page) : [];
  });
  protected readonly chosenName = computed(() => this.rows().find((row) => row.uid === this.chosen())?.name ?? '');

  constructor() {
    if (typeof window === 'undefined') return;
    effect(() => {
      if (this.store.organizationId()) untracked(() => void this.store.loadTeam());
    });
  }

  protected choose(uid: string): void {
    this.chosen.update((chosen) => (chosen === uid ? '' : uid));
  }

  protected names(people: readonly { name: string }[]): string {
    return people.map((person) => person.name).join(', ');
  }
}
