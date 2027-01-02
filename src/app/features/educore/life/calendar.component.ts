import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { schoolDay } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { requestId } from '../educore.service';
import { LifePage } from './life-page';
import { CalendarDate, EMPTY_CALENDAR, EVENT_KINDS, EVENT_LOOKS, EventKind, LIFE_LIMITS, SchoolCalendar, WEEKDAYS, clockInCameroon, datesFrom, eventWarning, publicHolidays, todayAt, usualWeek } from './life-model';

interface Form { off: boolean; en: string; fr: string; kind: EventKind; from: string; to: string; start: string; end: string; place: string; families: boolean }
const empty = (off = false): Form => ({ off, en: '', fr: '', kind: 'event', from: '', to: '', start: '', end: '', place: '', families: true });

/** The hours of the school, its days off and its events, in one school year. */
@Component({
  selector: 'app-school-calendar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, TranslatePipe],
  template: `
    @if (error()) { <p class="error mb-3" role="alert" data-testid="calendar-error">{{ error() }}</p> }
    @if (done()) { <p class="m-0 mb-3 text-sm font-semibold text-emerald-700" role="status" data-testid="calendar-done">{{ done() }}</p> }
    @if (!educore.year()) {
      <p class="card m-0 p-5 text-sm">{{ 'Add a school year first, under Settings.' | t }}</p>
    } @else {
      @if (changes() && form(); as item) {
        <form class="card mb-4 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5" (ngSubmit)="save()" data-testid="date-form">
          <h2 class="text-navy sm:col-span-2">{{ (itemId() ? 'Change' : item.off ? 'New day off' : 'New event') | t }}</h2>
          <label class="field">{{ 'Name in French' | t }}<input name="fr" [(ngModel)]="item.fr" [maxlength]="limits.name" lang="fr" data-testid="date-fr" /></label>
          <label class="field">{{ 'Name in English' | t }}<input name="en" [(ngModel)]="item.en" [maxlength]="limits.name" lang="en" data-testid="date-en" /></label>
          <label class="field">{{ 'First day' | t }}<input type="date" name="from" [ngModel]="item.from" (ngModelChange)="set({ from: $event })" [min]="educore.year()!.startsOn" [max]="educore.year()!.endsOn" required data-testid="date-from" /></label>
          <label class="field">{{ 'Last day, if it lasts longer' | t }}<input type="date" name="to" [(ngModel)]="item.to" [min]="item.from" [max]="educore.year()!.endsOn" /></label>
          @if (!item.off) {
            <label class="field">{{ 'Kind' | t }}<select name="kind" [(ngModel)]="item.kind">@for (kind of kinds; track kind) { <option [value]="kind">{{ looks[kind].label | t }}</option> }</select></label>
            <label class="field">{{ 'Place' | t }}<input name="place" [(ngModel)]="item.place" [maxlength]="limits.place" /></label>
            <label class="field">{{ 'Begins at' | t }}<input type="time" name="start" [(ngModel)]="item.start" /></label>
            <label class="field">{{ 'Ends at' | t }}<input type="time" name="end" [(ngModel)]="item.end" /></label>
            <label class="flex min-h-10 items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="families" [(ngModel)]="item.families" />{{ 'Parents and pupils see it too' | t }}</label>
            @if (warning(); as text) { <p class="m-0 text-sm text-amber-900 sm:col-span-2" data-testid="date-warning">{{ text | t }} {{ 'You can save it all the same.' | t }}</p> }
          }
          @if (item.from) { <p class="m-0 text-sm sm:col-span-2" data-testid="date-weekday">{{ days({ from: item.from, to: item.to }) }}</p> }
          <div class="flex gap-2 sm:col-span-2">
            <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="date-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
            <button type="button" class="btn" (click)="form.set(null)">{{ 'Cancel' | t }}</button>
          </div>
        </form>
      } @else if (changes()) {
        <div class="mb-4 flex flex-wrap gap-2">
          <button type="button" class="btn btn-main" (click)="add(false)" data-testid="event-add"><mat-icon>add</mat-icon>{{ 'New event' | t }}</button>
          <button type="button" class="btn" (click)="add(true)" data-testid="off-add"><mat-icon>event_busy</mat-icon>{{ 'New day off' | t }}</button>
          <button type="button" class="btn" (click)="holidays()" [disabled]="busy()" data-testid="holidays-add">{{ 'Add the public holidays' | t }}</button>
        </div>
      }
      <div class="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <section class="card p-4 sm:p-5 lg:col-span-2">
          <h2 class="text-navy">{{ 'Dates' | t }} <span class="font-normal text-slate-600" translate="no">{{ educore.year()!.name }}</span></h2>
          @if (loading()) { <div class="mt-3 h-32 animate-pulse rounded-xl bg-slate-100" aria-hidden="true"></div> } @else {
            <ul class="lines mt-2" data-testid="dates">
              @for (item of dates(); track item.id) {
                <li class="flex items-center gap-3 py-2 text-sm">
                  <mat-icon class="shrink-0" [class]="item.kind === 'off' ? 'text-slate-400' : 'text-brand'" aria-hidden="true">{{ looks[item.kind].icon }}</mat-icon>
                  <span class="min-w-0 flex-1"><strong class="block" translate="no">{{ either(item) }}</strong>
                    <span class="block text-xs text-slate-600">{{ days(item) }}{{ item.start ? ', ' + item.start + (item.end ? '–' + item.end : '') : '' }}@if (item.place) { · <span translate="no">{{ item.place }}</span> }</span>
                    <span class="block text-xs text-slate-500">{{ looks[item.kind].label | t }}@if (!item.families) { · {{ 'Staff only' | t }} }</span></span>
                  @if (changes() && item.kind !== 'term') {
                    <button type="button" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" (click)="edit(item)" [attr.aria-label]="'Change {name}' | t: { name: either(item) }"><mat-icon>edit</mat-icon></button>
                    <button type="button" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" (click)="remove(item)" [disabled]="busy()" [attr.aria-label]="'Delete {name}' | t: { name: either(item) }"><mat-icon>delete</mat-icon></button>
                  }
                </li>
              } @empty { <li class="py-2 text-sm text-slate-600">{{ 'No date is left in this school year.' | t }}</li> }
            </ul>
            @if (past()) { <button type="button" class="mt-2 text-sm font-semibold text-brand hover:underline" (click)="all.set(!all())">{{ (all() ? 'Hide the past dates' : 'Show the past dates') | t }}</button> }
          }
        </section>
        <section class="card p-4 sm:p-5">
          <h2 class="text-navy">{{ 'Hours' | t }}</h2>
          <p class="hint m-0 mt-1" data-testid="hours-state">{{ (now().state === 'open' ? 'School is open today' : now().state === 'soon' ? 'The school opens later today' : now().state === 'ended' ? 'The school day is over' : 'No school today') | t }}</p>
          @if (!loading()) {
            @if (!calendar().week && !changes()) { <p class="m-0 mt-2 text-sm text-slate-600">{{ 'The hours are not given yet.' | t }}</p> }
            <form class="mt-2 grid gap-1 text-sm" (ngSubmit)="saveHours()" data-testid="hours-form">
              @for (name of weekdays; track name; let index = $index) {
                <div class="flex min-h-10 flex-wrap items-center gap-x-2">
                  @if (changes()) {
                    <label class="flex w-28 items-center gap-2"><input type="checkbox" [name]="'on' + index" [ngModel]="!!week()[index]" (ngModelChange)="day(index, $event)" />{{ name | t }}</label>
                    @if (week()[index]; as hours) {
                      <span class="flex items-center gap-1">
                      <input class="h-9 rounded-lg border border-slate-300 bg-white px-1" type="time" [name]="'open' + index" [(ngModel)]="hours.open" [attr.aria-label]="('Opens' | t) + ', ' + (name | t)" required />–
                      <input class="h-9 rounded-lg border border-slate-300 bg-white px-1" type="time" [name]="'close' + index" [(ngModel)]="hours.close" [attr.aria-label]="('Closes' | t) + ', ' + (name | t)" required />
                      </span>
                    } @else { <span class="text-slate-500">{{ 'Closed' | t }}</span> }
                  } @else if (calendar().week) {
                    <span class="w-28">{{ name | t }}</span><span>@if (week()[index]; as hours) { {{ hours.open }}–{{ hours.close }} } @else { {{ 'Closed' | t }} }</span>
                  }
                </div>
              }
              @if (changes()) { <button type="submit" class="btn btn-main mt-2 justify-self-start" [disabled]="busy()" data-testid="hours-save">{{ 'Save the hours' | t }}</button> }
            </form>
          }
        </section>
      </div>
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class CalendarComponent extends LifePage {
  protected readonly limits = LIFE_LIMITS;
  protected readonly kinds = EVENT_KINDS;
  protected readonly looks = EVENT_LOOKS;
  protected readonly weekdays = WEEKDAYS;
  private readonly today = schoolDay();
  protected readonly calendar = signal<SchoolCalendar>(EMPTY_CALENDAR);
  protected readonly week = signal(usualWeek());
  protected readonly all = signal(false);
  protected readonly itemId = signal('');
  protected readonly form = signal<Form | null>(null);
  private request = requestId();

  protected readonly changes = computed(() => this.educore.may('news'));
  private readonly every = computed(() => datesFrom(this.educore.year(), this.calendar(), ''));
  protected readonly past = computed(() => this.every().some((item) => item.to < this.today));
  protected readonly dates = computed(() => (this.all() ? this.every() : this.every().filter((item) => item.to >= this.today)));
  protected readonly now = computed(() => todayAt(this.educore.year()?.terms ?? [], this.calendar(), this.today, clockInCameroon()));
  protected readonly warning = computed(() => (this.form() ? eventWarning(this.educore.year()?.terms ?? [], this.calendar(), this.form()!) : ''));

  constructor() {
    super();
    void this.load(() => this.read());
  }
  private async read(): Promise<void> {
    const calendar = await this.educore.calendar();
    this.calendar.set(calendar);
    this.week.set(structuredClone(calendar.week ?? usualWeek()));
  }
  private async call(op: string, data: Record<string, unknown>): Promise<Record<string, unknown>> {
    const answer = await this.educore.call(op, { yearId: this.educore.year()?.id, ...data });
    this.educore.forgetLife();
    await this.read();
    return answer;
  }

  protected day(index: number, open: boolean): void {
    this.week.update((week) => week.map((hours, at) => (at !== index ? hours : open ? { open: '07:30', close: '15:30' } : null)));
  }
  protected saveHours(): Promise<boolean> {
    return this.run(async () => {
      await this.call('saveHours', { week: this.week() });
      return 'Saved.';
    });
  }
  protected set(part: Partial<Form>): void {
    this.form.update((form) => (form ? { ...form, ...part } : form));
  }
  protected add(off: boolean): void {
    this.itemId.set('');
    this.form.set(empty(off));
  }
  protected edit(item: CalendarDate): void {
    this.itemId.set(item.id);
    this.form.set({ ...empty(item.kind === 'off'), ...item, kind: EVENT_KINDS.find((kind) => kind === item.kind) ?? 'event', to: item.to === item.from ? '' : item.to });
    this.top();
  }
  protected async save(): Promise<void> {
    const form = this.form();
    if (!form) return;
    if (await this.run(async () => {
      await this.call('saveDate', { list: form.off ? 'daysOff' : 'events', ...(this.itemId() ? { itemId: this.itemId() } : { requestId: this.request }), item: form });
      this.request = requestId();
      return 'Saved.';
    })) this.form.set(null);
  }
  protected async remove(item: CalendarDate): Promise<void> {
    if (!this.sure('Delete “{name}”? It cannot be brought back.', { name: this.either(item) })) return;
    await this.run(async () => {
      await this.call('saveDate', { list: item.kind === 'off' ? 'daysOff' : 'events', itemId: item.id, remove: true });
      return 'Deleted.';
    });
  }
  protected async holidays(): Promise<void> {
    const year = this.educore.year();
    if (!year) return;
    await this.run(async () => {
      const { added } = await this.call('addDaysOff', { items: publicHolidays(year) });
      return added ? 'The public holidays were added. Add the Muslim feasts yourself when their day is announced.' : 'The public holidays were there already.';
    });
  }
}
