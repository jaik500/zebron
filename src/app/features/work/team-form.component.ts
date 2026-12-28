import { ChangeDetectionStrategy, Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { FIELD_STYLES } from '../inventory/inventory-ui';
import { Person, Team } from './work-model';
import { WorkStore } from './work.store';

/** Managers: a team, who leads it and who is in it. */
@Component({
  selector: 'app-team-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, TranslatePipe],
  template: `
    <form (ngSubmit)="save()" class="grid gap-3" data-testid="team-form">
      <label class="field">{{ 'Name of the team' | t }}<input name="name" [(ngModel)]="name" required maxlength="60" autocomplete="off" data-testid="team-name" /></label>
      <label class="field">{{ 'Who leads it?' | t }}
        <select name="lead" [(ngModel)]="leadUid" required data-testid="team-lead">
          <option value="">{{ 'Choose a person' | t }}</option>
          @for (person of people(); track person.uid) { <option [value]="person.uid" translate="no">{{ person.name }}</option> }
        </select>
        <span class="hint">{{ 'The lead gives tasks to these people and sees the tasks they were given.' | t }}</span>
      </label>
      <fieldset class="m-0 border-0 p-0">
        <legend class="mb-1 text-[0.8125rem] font-semibold">{{ 'Who is in it?' | t }}</legend>
        <div class="max-h-60 overflow-y-auto rounded-lg border border-slate-200">
          @for (person of people(); track person.uid) {
            @if (person.uid !== leadUid) {
              <label class="flex min-h-10 items-center gap-2 border-b border-slate-100 px-3 text-sm"><input type="checkbox" class="h-5 w-5 accent-[var(--color-brand)]" [checked]="members().has(person.uid)" (change)="toggle(person.uid)" /><span translate="no">{{ person.name }}</span></label>
            }
          }
        </div>
      </fieldset>
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      <div class="flex flex-wrap gap-2">
        <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="team-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
        <button type="button" class="btn" [disabled]="busy()" (click)="closed.emit()">{{ 'Cancel' | t }}</button>
        @if (team()) { <button type="button" class="btn btn-risk ml-auto" [disabled]="busy()" (click)="asked() ? remove() : asked.set(true)" data-testid="team-delete">{{ (asked() ? 'Yes, delete the team' : 'Delete the team') | t }}</button> }
      </div>
      @if (asked()) { <p class="hint m-0" role="status">{{ 'Its people keep their tasks.' | t }}</p> }
    </form>
  `,
  styles: [FIELD_STYLES],
})
export class TeamFormComponent implements OnInit {
  readonly people = input.required<readonly Person[]>();
  readonly team = input<Team | null>(null);
  readonly closed = output<void>();

  private readonly store = inject(WorkStore);
  protected readonly busy = signal(false);
  protected readonly asked = signal(false);
  protected readonly error = signal('');
  protected readonly members = signal<ReadonlySet<string>>(new Set());
  protected name = '';
  protected leadUid = '';

  ngOnInit(): void {
    const team = this.team();
    if (!team) return;
    const known = new Set(this.people().map((person) => person.uid));
    this.name = team.name;
    this.leadUid = known.has(team.leadUid) ? team.leadUid : '';
    // Somebody who left is taken out with the next save.
    this.members.set(new Set(team.members.map((member) => member.uid).filter((uid) => known.has(uid))));
  }

  protected toggle(uid: string): void {
    const members = new Set(this.members());
    if (!members.delete(uid)) members.add(uid);
    this.members.set(members);
  }

  protected save = (): Promise<void> => this.send('saveTeam', { team: { name: this.name, leadUid: this.leadUid, memberUids: [...this.members()] } });
  protected remove = (): Promise<void> => this.send('deleteTeam', {});

  private async send(op: string, data: Record<string, unknown>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await this.store.call(op, { teamId: this.team()?.id ?? '', ...data });
      // The tab My team and the teams on My profile follow.
      await Promise.all([this.store.loadTeam(), this.store.load()]);
      this.closed.emit();
    } catch (error) {
      this.error.set(this.store.explain(error));
    } finally {
      this.busy.set(false);
    }
  }
}
