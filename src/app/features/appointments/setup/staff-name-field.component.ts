import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { MatAutocompleteModule, type MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { alreadyListed, matching, type StaffPerson } from './staff-people';

/**
 * Online booking settings, Staff: the name of a person. A click opens the
 * list of the organization's staff; choosing somebody also gives their
 * sign-in email. A name can be typed for somebody without a Zebron account.
 */
@Component({
  selector: 'zb-staff-name-field',
  imports: [MatAutocompleteModule, MatFormFieldModule, MatIconModule, MatInputModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <mat-form-field appearance="outline" class="w-full">
      <mat-label>{{ 'Name' | t }}</mat-label>
      <input #field matInput required maxlength="80" autocomplete="off" data-testid="staff-name" [value]="name()" [matAutocomplete]="list"
        (focus)="open()" (click)="open()" (input)="type(field.value)" />
      <mat-icon matSuffix class="pointer-events-none" aria-hidden="true">arrow_drop_down</mat-icon>
      <mat-autocomplete #list="matAutocomplete" (optionSelected)="choose($event)">
        @if (state() === 'error') {
          <mat-option disabled>{{ 'The list could not be loaded. You can type the name.' | t }}</mat-option>
        } @else if (state() !== 'ready') {
          <mat-option disabled>{{ 'Loading…' | t }}</mat-option>
        } @else {
          @for (person of shown(); track person.email) {
            <mat-option [value]="person.name" [id]="'staff-' + person.email" [disabled]="listed(person)">
              <span class="block truncate leading-tight" translate="no">{{ person.name }}</span>
              <span class="block truncate text-xs leading-tight text-gray-500">{{ listed(person) ? ('Already in the list' | t) : person.email }}</span>
            </mat-option>
          } @empty {
            <mat-option disabled>{{ (typed() ? 'Nobody in your organization has this name.' : 'Nobody in your organization has the Staff role yet.') | t }}</mat-option>
          }
        }
      </mat-autocomplete>
    </mat-form-field>
  `,
})
export class StaffNameFieldComponent {
  readonly name = input.required<string>();
  readonly people = input.required<readonly StaffPerson[]>();
  readonly state = input.required<'idle' | 'loading' | 'ready' | 'error'>();
  /** The emails of the other lines of the Staff tab. */
  readonly otherEmails = input<readonly string[]>([]);

  readonly nameChange = output<string>();
  readonly chosen = output<StaffPerson>();
  /** The list is needed: it is read once, on the first click. */
  readonly needed = output<void>();

  /** What was typed since the click; the saved name does not filter the list. */
  protected readonly typed = signal('');
  protected readonly shown = computed(() => matching(this.people(), this.typed()));

  protected open(): void {
    this.typed.set('');
    if (this.state() === 'idle' || this.state() === 'error') this.needed.emit();
  }

  protected type(value: string): void {
    this.typed.set(value);
    this.nameChange.emit(value);
  }

  protected listed(person: StaffPerson): boolean {
    return alreadyListed(person, this.otherEmails());
  }

  protected choose(event: MatAutocompleteSelectedEvent): void {
    // Two people can have the same name: the option carries the email.
    const person = this.people().find((item) => 'staff-' + item.email === event.option.id);
    if (person) this.chosen.emit(person);
  }
}
