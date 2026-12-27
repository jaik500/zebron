import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { FIELD_STYLES } from '../inventory/inventory-ui';
import { AboutPhotosFieldComponent } from './about-photos-field.component';
import { LIMITS, Language, Person, Photo, inLanguage, initials, noNames } from './about-model';

/** The team: one person after the other, each opened to be changed. */
@Component({
  selector: 'app-about-people-field',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AboutPhotosFieldComponent, MatIconModule, TranslatePipe],
  template: `
    <ul class="m-0 mb-3 grid list-none gap-2 p-0">
      @for (person of people(); track person.id; let index = $index) {
        <li class="rounded-xl border border-slate-200" data-testid="person-item">
          <div class="flex items-center gap-1 p-2">
            <button type="button" class="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left" (click)="open.set(open() === person.id ? '' : person.id)" [attr.aria-expanded]="open() === person.id" data-testid="person-open">
              <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-sm font-bold text-brand" aria-hidden="true">{{ letters(person.name) || '?' }}</span>
              <span class="min-w-0 flex-1 text-sm">
                <span class="block truncate font-semibold" translate="no">{{ person.name || ('New person' | t) }}</span>
                <span class="block truncate text-slate-500">{{ say(person) }}</span>
              </span>
              <mat-icon class="shrink-0 text-slate-400" aria-hidden="true">{{ open() === person.id ? 'expand_less' : 'expand_more' }}</mat-icon>
            </button>
            <button type="button" class="tool" [disabled]="index === 0" (click)="move(index, -1)" [attr.aria-label]="'Move up' | t" [title]="'Move up' | t"><mat-icon aria-hidden="true">arrow_upward</mat-icon></button>
            <button type="button" class="tool" [disabled]="index === people().length - 1" (click)="move(index, 1)" [attr.aria-label]="'Move down' | t" [title]="'Move down' | t"><mat-icon aria-hidden="true">arrow_downward</mat-icon></button>
          </div>
          @if (open() === person.id) {
            <div class="grid gap-3 border-t border-slate-100 p-3 sm:grid-cols-2">
              <label class="field">{{ 'Name' | t }}<input type="text" [value]="person.name" [attr.maxlength]="limits.title" (input)="set(index, { name: value($event) })" data-testid="person-name" /></label>
              <label class="field">{{ 'Job title' | t }}<input type="text" [attr.lang]="language()" [value]="person.job[language()]" [attr.maxlength]="limits.line" (input)="write(index, 'job', $event)" data-testid="person-job" /></label>
              <label class="field">{{ 'Department (optional)' | t }}<input type="text" [attr.lang]="language()" [value]="person.department[language()]" [attr.maxlength]="limits.title" (input)="write(index, 'department', $event)" /></label>
              <label class="field">{{ 'Subjects (optional)' | t }}<input type="text" [attr.lang]="language()" [value]="person.subjects[language()]" [attr.maxlength]="limits.line" (input)="write(index, 'subjects', $event)" /></label>
              <label class="field sm:col-span-2">{{ 'Responsibilities (optional)' | t }}<textarea rows="3" [attr.lang]="language()" [value]="person.duties[language()]" [attr.maxlength]="limits.duties" (input)="write(index, 'duties', $event)" data-testid="person-duties"></textarea></label>
              <div class="sm:col-span-2">
                <p class="m-0 mb-1 text-[13px] font-semibold">{{ 'Photo (optional)' | t }}</p>
                <app-about-photos-field [organizationId]="organizationId()" [sectionId]="sectionId()" [single]="true" [label]="person.name" [language]="language()"
                  [photos]="person.photo ? [person.photo] : []" (photosChange)="photo(index, $event)" (sending)="sending.emit($event)" />
              </div>
              <button type="button" class="btn btn-small btn-risk justify-self-start" (click)="remove(index)" data-testid="person-remove">{{ 'Take this person off' | t }}</button>
            </div>
          }
        </li>
      }
    </ul>
    @if (people().length < limits.people) {
      <button type="button" class="btn btn-line btn-small" (click)="add()" data-testid="person-add"><mat-icon aria-hidden="true">person_add</mat-icon>{{ 'Add a person' | t }}</button>
    }
  `,
  styles: [FIELD_STYLES, `
    :host { display: block; }
    .tool { display: inline-flex; height: 2.25rem; width: 2rem; align-items: center; justify-content: center; border-radius: 0.5rem; color: var(--text-color-slate-600); }
    .tool:disabled { opacity: 0.35; }
    .tool mat-icon { width: 1.25rem; height: 1.25rem; font-size: 20px; line-height: 1; }
  `],
})
export class AboutPeopleFieldComponent {
  readonly organizationId = input.required<string>();
  readonly sectionId = input.required<string>();
  readonly people = input.required<Person[]>();
  readonly language = input.required<Language>();
  readonly peopleChange = output<Person[]>();
  readonly sending = output<boolean>();

  protected readonly limits = LIMITS;
  protected readonly letters = initials;
  protected readonly open = signal('');

  protected say(person: Person): string {
    return inLanguage(person.job, this.language());
  }
  protected value(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
  protected set(index: number, change: Partial<Person>): void {
    this.peopleChange.emit(this.people().map((person, at) => (at === index ? { ...person, ...change } : person)));
  }
  protected write(index: number, field: 'job' | 'department' | 'subjects' | 'duties', event: Event): void {
    this.set(index, { [field]: { ...this.people()[index][field], [this.language()]: this.value(event) } });
  }
  protected photo(index: number, photos: Photo[]): void {
    this.set(index, { photo: photos[0] ?? null });
  }
  protected move(index: number, by: number): void {
    const list = [...this.people()];
    [list[index], list[index + by]] = [list[index + by], list[index]];
    this.peopleChange.emit(list);
  }
  protected remove(index: number): void {
    this.peopleChange.emit(this.people().filter((_, at) => at !== index));
  }
  protected add(): void {
    const id = crypto.randomUUID().replace(/-/g, '').slice(0, 20);
    this.peopleChange.emit([...this.people(), { id, name: '', department: noNames(), job: noNames(), duties: noNames(), subjects: noNames(), photo: null }]);
    this.open.set(id);
  }
}
