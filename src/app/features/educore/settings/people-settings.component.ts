import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { HEAD_GIVES, ROLES, ROLE_HINTS, ROLE_LABELS, Role, StaffPerson } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';

interface TeachingLine { classId: string; name: string; taught: boolean; subjects: { id: string; name: string; chosen: boolean }[] }
interface PersonForm { uid: string; name: string; before: Role[]; roles: Record<Role, boolean>; teaching: TeachingLine[]; otherYears: StaffPerson['teaching'] }

/** Who works in the school: their roles, and the classes and subjects of a teacher. */
@Component({
  selector: 'app-people-settings',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, TranslatePipe],
  template: `
    @if (error()) { <p class="error mb-3" role="alert">{{ error() }}</p> }
    @if (form(); as person) {
      <form class="card grid gap-4 p-4 sm:p-5" (ngSubmit)="save()" data-testid="person-form">
        <h2 class="text-navy">@if (person.uid) { <span translate="no">{{ person.name }}</span> } @else { {{ 'Add a person' | t }} }</h2>
        @if (!known()) {
          <label class="field max-w-sm">{{ 'Person of your organization' | t }}
            <select name="uid" [ngModel]="person.uid" (ngModelChange)="choose($event)" data-testid="person-pick">
              <option value="">{{ 'Choose…' | t }}</option>
              @for (item of free(); track item.uid) { <option [value]="item.uid">{{ item.name }}</option> }
            </select>
            <span class="hint">{{ 'Somebody missing? Invite them first, under Organization Management.' | t }}</span>
          </label>
        }
        <fieldset class="m-0 grid gap-2 border-0 p-0">
          <legend class="mb-1 text-[13px] font-semibold">{{ 'Roles' | t }}</legend>
          @for (role of roles; track role) {
            <label class="flex items-start gap-2 text-sm"><input type="checkbox" class="mt-1" [name]="role" [(ngModel)]="person.roles[role]" [disabled]="!mayGive(role)" [attr.data-testid]="'role-' + role" />
              <span><span class="font-semibold">{{ labels[role] | t }}</span><span class="block text-xs text-slate-500">{{ hints[role] | t }}</span></span></label>
          }
          @if (!owner()) { <p class="hint m-0">{{ 'Only an owner gives or takes away the roles owner, head and bursar.' | t }}</p> }
        </fieldset>
        @if (person.roles.teacher) {
          <fieldset class="m-0 grid gap-2 border-0 p-0" data-testid="teaching">
            <legend class="mb-1 text-[13px] font-semibold">{{ 'Classes and subjects they teach' | t }}</legend>
            <p class="hint m-0">{{ 'A teacher sees only the pupils of these classes. No subject ticked means the whole class, as in primary school.' | t }}</p>
            @for (line of person.teaching; track line.classId) {
              <div class="rounded-xl border border-slate-200 p-3">
                <label class="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" [name]="'c' + line.classId" [(ngModel)]="line.taught" /><span translate="no">{{ line.name }}</span></label>
                @if (line.taught) {
                  <div class="mt-2 flex flex-wrap gap-x-4 gap-y-2 pl-6">
                    @for (subject of line.subjects; track subject.id) { <label class="flex items-center gap-1.5 text-sm"><input type="checkbox" [name]="'s' + line.classId + subject.id" [(ngModel)]="subject.chosen" />{{ subject.name }}</label> }
                  </div>
                }
              </div>
            } @empty { <p class="m-0 text-sm text-slate-600">{{ 'No class in this school year yet.' | t }}</p> }
          </fieldset>
        }
        <div class="flex flex-wrap gap-2">
          <button type="submit" class="btn btn-main" [disabled]="busy() || !person.uid" data-testid="person-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
          <button type="button" class="btn" (click)="form.set(null)">{{ 'Cancel' | t }}</button>
          @if (known()) { <button type="button" class="btn btn-risk" (click)="remove()" [disabled]="busy()">{{ (sure() ? 'Press again to take away every role' : 'Take away every role') | t }}</button> }
        </div>
      </form>
    } @else {
      <button type="button" class="btn btn-main mb-4" (click)="add()" [disabled]="busy()" data-testid="person-add"><mat-icon>person_add</mat-icon>{{ 'Add a person' | t }}</button>
      <ul class="card lines" data-testid="people">
        @for (person of staff(); track person.uid) {
          <li><button type="button" class="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left text-sm hover:bg-slate-50" (click)="edit(person)" data-testid="person-row">
            <span class="min-w-0 flex-1"><span class="block truncate font-semibold" translate="no">{{ person.name }}</span><span class="block text-xs text-slate-600">{{ describe(person) }}</span>
              @if (gone(person)) { <span class="block text-xs font-semibold text-amber-800" data-testid="person-gone">{{ 'No longer in the organization. Take away their roles.' | t }}</span> }</span>
            <mat-icon class="text-slate-400" aria-hidden="true">edit</mat-icon></button></li>
        } @empty { <li class="px-4 py-3 text-sm text-slate-600">{{ 'Nobody has a role yet. The owner of the organization always has every right.' | t }}</li> }
      </ul>
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class PeopleSettingsComponent {
  protected readonly educore = inject(EducoreService);
  private readonly i18n = inject(I18nService);
  protected readonly roles = ROLES;
  protected readonly labels = ROLE_LABELS;
  protected readonly hints = ROLE_HINTS;
  protected readonly staff = signal<StaffPerson[]>([]);
  /** The active members of the organization; null until known. */
  private readonly people = signal<{ uid: string; name: string }[] | null>(null);
  protected readonly form = signal<PersonForm | null>(null);
  protected readonly known = signal(false);
  protected readonly busy = signal(false);
  protected readonly sure = signal(false);
  protected readonly error = signal('');
  protected readonly owner = computed(() => this.educore.roles().includes('owner'));
  protected readonly free = computed(() => (this.people() ?? []).filter((person) => !this.staff().some((item) => item.uid === person.uid)));

  constructor() {
    void this.run(() => Promise.all([this.load(), this.educore.loadSubjects(), this.loadPeople()]));
  }

  private async load(): Promise<void> {
    this.staff.set(await this.educore.staff());
  }
  private async loadPeople(): Promise<void> {
    this.people.set((await this.educore.call<{ people: { uid: string; name: string }[] }>('people')).people);
  }
  protected gone(person: StaffPerson): boolean {
    return this.people()?.every((item) => item.uid !== person.uid) ?? false;
  }
  protected mayGive(role: Role): boolean {
    return this.owner() || HEAD_GIVES.includes(role);
  }
  protected describe(person: StaffPerson): string {
    const classes = this.educore.classes().filter((item) => person.teaching.some((line) => line.classId === item.id)).map((item) => item.name);
    return [person.roles.map((role) => this.i18n.t(ROLE_LABELS[role])).join(', '), ...(classes.length ? [classes.join(', ')] : [])].join(' · ');
  }

  private open(person: StaffPerson): void {
    const subjects = new Map(this.educore.subjects().map((subject) => [subject.id, this.educore.name(subject)]));
    const classes = this.educore.classes();
    this.sure.set(false);
    this.error.set('');
    this.form.set({
      uid: person.uid, name: person.name, before: person.roles,
      roles: Object.fromEntries(ROLES.map((role) => [role, person.roles.includes(role)])) as Record<Role, boolean>,
      teaching: classes.map((item) => {
        const line = person.teaching.find((entry) => entry.classId === item.id);
        return {
          classId: item.id, name: item.name, taught: !!line,
          subjects: item.subjects.map(({ subjectId }) => ({ id: subjectId, name: subjects.get(subjectId) ?? '', chosen: !!line?.subjectIds.includes(subjectId) })),
        };
      }),
      otherYears: person.teaching.filter((entry) => !classes.some((item) => item.id === entry.classId)),
    });
  }
  protected edit(person: StaffPerson): void {
    this.known.set(true);
    this.open(person);
  }
  protected add(): void {
    this.known.set(false);
    this.open({ uid: '', name: '', roles: [], teaching: [] });
  }
  protected choose(uid: string): void {
    this.form.update((form) => (form ? { ...form, uid, name: this.people()?.find((person) => person.uid === uid)?.name ?? '' } : form));
  }

  private async run(work: () => Promise<unknown>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await work();
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected save(): Promise<void> {
    const form = this.form();
    if (!form) return Promise.resolve();
    return this.run(async () => {
      const teaching = form.roles.teacher
        ? [...form.otherYears, ...form.teaching.filter((line) => line.taught).map((line) => ({ classId: line.classId, subjectIds: line.subjects.filter((subject) => subject.chosen).map((subject) => subject.id) }))]
        : [];
      await this.educore.call('saveStaff', { uid: form.uid, roles: ROLES.filter((role) => form.roles[role]), teaching });
      await this.load();
      this.form.set(null);
    });
  }

  protected remove(): Promise<void> | void {
    if (!this.sure()) return this.sure.set(true);
    return this.run(async () => {
      await this.educore.call('removeStaff', { uid: this.form()?.uid });
      await this.load();
      this.form.set(null);
    });
  }
}
