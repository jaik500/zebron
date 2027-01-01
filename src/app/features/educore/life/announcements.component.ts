import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { ROLES, ROLE_LABELS, Role, schoolDay } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { requestId } from '../educore.service';
import { LifePage } from './life-page';
import { Announcement, LIFE_LIMITS, NEWS_KINDS, NEWS_LOOKS, NewsKind, addDays } from './life-model';

type Form = Omit<Announcement, 'id' | 'byName'>;
const empty = (today: string): Form => ({
  title: { en: '', fr: '' }, body: { en: '', fr: '' }, kind: 'news' as NewsKind, important: false, from: today, until: addDays(today, 14), roles: [...ROLES], classIds: [], parents: false, pupils: false,
});

/** News of the school: who reads it, and from when until when. Nothing is sent. */
@Component({
  selector: 'app-school-announcements',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, TranslatePipe],
  template: `
    @if (error()) { <p class="error mb-3" role="alert" data-testid="news-error">{{ error() }}</p> }
    @if (done()) { <p class="m-0 mb-3 text-sm font-semibold text-emerald-700" role="status" data-testid="news-done">{{ done() }}</p> }
    @if (educore.may('news')) {
      @if (!editing()) {
        <button type="button" class="btn btn-main mb-4" (click)="write()" data-testid="news-add"><mat-icon>add</mat-icon>{{ 'New announcement' | t }}</button>
      } @else {
        <form class="card mb-4 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5" (ngSubmit)="save()" data-testid="news-form">
          <h2 class="text-navy sm:col-span-2">{{ (announcementId() ? 'Change the announcement' : 'New announcement') | t }}</h2>
          <label class="field">{{ 'Title in French' | t }}<input name="titleFr" [(ngModel)]="form.title.fr" [maxlength]="limits.name" lang="fr" data-testid="news-title-fr" /></label>
          <label class="field">{{ 'Title in English' | t }}<input name="titleEn" [(ngModel)]="form.title.en" [maxlength]="limits.name" lang="en" data-testid="news-title-en" /></label>
          <label class="field">{{ 'Text in French' | t }}<textarea name="bodyFr" rows="4" [(ngModel)]="form.body.fr" [maxlength]="limits.body" lang="fr"></textarea></label>
          <label class="field">{{ 'Text in English' | t }}<textarea name="bodyEn" rows="4" [(ngModel)]="form.body.en" [maxlength]="limits.body" lang="en"></textarea></label>
          <p class="hint m-0 sm:col-span-2">{{ 'One language is enough; readers of the other one see the same text. Never write the name of a pupil here.' | t }}</p>
          <label class="field">{{ 'Kind' | t }}<select name="kind" [(ngModel)]="form.kind">@for (kind of kinds; track kind) { <option [value]="kind">{{ looks[kind].label | t }}</option> }</select></label>
          <label class="flex min-h-10 items-center gap-2 self-end text-sm"><input type="checkbox" name="important" [(ngModel)]="form.important" />{{ 'Important: shown first' | t }}</label>
          <label class="field">{{ 'Shown from' | t }}<input type="date" name="from" [(ngModel)]="form.from" required /></label>
          <label class="field">{{ 'Until' | t }}<input type="date" name="until" [(ngModel)]="form.until" [min]="form.from" required data-testid="news-until" /></label>
          <fieldset class="m-0 border-0 p-0 sm:col-span-2">
            <legend class="p-0 text-[13px] font-semibold">{{ 'Who reads it' | t }}</legend>
            <div class="flex flex-wrap gap-x-4">
              @for (role of roles; track role) {
                <label class="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" [name]="'role-' + role" [disabled]="role === 'owner' || role === 'head'" [ngModel]="form.roles.includes(role)" (ngModelChange)="setRole(role, $event)" />{{ labels[role] | t }}</label>
              }
              <label class="flex min-h-10 items-center gap-2 text-sm font-semibold"><input type="checkbox" name="parents" [(ngModel)]="form.parents" data-testid="news-parents" />{{ 'Parents' | t }}</label>
              <label class="flex min-h-10 items-center gap-2 text-sm font-semibold"><input type="checkbox" name="pupils" [(ngModel)]="form.pupils" />{{ 'Pupils' | t }}</label>
            </div>
          </fieldset>
          <fieldset class="m-0 border-0 p-0 sm:col-span-2">
            <legend class="p-0 text-[13px] font-semibold">{{ 'Classes' | t }}</legend>
            <p class="hint m-0">{{ 'None chosen: the whole school. Otherwise only the teachers, parents and pupils of these classes.' | t }}</p>
            <div class="flex flex-wrap gap-x-4">
              @for (item of educore.classes(); track item.id) {
                <label class="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" [name]="'class-' + item.id" [ngModel]="form.classIds.includes(item.id)" (ngModelChange)="form.classIds = toggle(form.classIds, item.id, $event)" /><span translate="no">{{ item.name }}</span></label>
              }
            </div>
          </fieldset>
          @if ((form.parents && !educore.portals().parents) || (form.pupils && !educore.portals().pupils)) {
            <p class="m-0 text-sm text-amber-900 sm:col-span-2">{{ 'This portal is not switched on yet, so they do not see it now. See Settings, Portals.' | t }}</p>
          }
          <div class="flex gap-2 sm:col-span-2">
            <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="news-save">{{ (busy() ? 'Saving…' : announcementId() ? 'Save' : 'Publish') | t }}</button>
            <button type="button" class="btn" (click)="editing.set(false)">{{ 'Cancel' | t }}</button>
          </div>
        </form>
      }
    }
    @if (loading()) {
      <div class="h-32 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    } @else {
      @for (group of groups(); track group.label) {
        @if (group.items.length) {
          <h2 class="mb-2 mt-4 text-navy">{{ group.label | t }}</h2>
          <ul class="m-0 grid list-none gap-3 p-0" [attr.data-testid]="'news-' + group.id">
            @for (item of group.items; track item.id) {
              <li class="card p-4" [id]="item.id">
                <div class="flex items-start gap-3">
                  <mat-icon class="shrink-0" [class]="item.important ? 'text-red-700' : 'text-brand'" aria-hidden="true">{{ looks[item.kind].icon }}</mat-icon>
                  <div class="min-w-0 flex-1">
                    <h3 class="m-0 text-base font-bold" translate="no">{{ either(item.title) }}</h3>
                    <p class="m-0 mt-0.5 text-xs text-slate-600">{{ (item.important ? 'Important' : looks[item.kind].label) | t }} · {{ 'Shown from {from} to {to}' | t: { from: educore.day(item.from), to: educore.day(item.until) } }}</p>
                    @if (either(item.body); as body) { <p class="m-0 mt-2 whitespace-pre-line text-sm" translate="no">{{ body }}</p> }
                    <p class="m-0 mt-2 text-xs text-slate-500" data-testid="news-readers">{{ readers(item) }}</p>
                  </div>
                  @if (educore.may('news')) {
                    <button type="button" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" (click)="write(item)" [attr.aria-label]="'Change {name}' | t: { name: either(item.title) }"><mat-icon>edit</mat-icon></button>
                    <button type="button" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" (click)="remove(item)" [disabled]="busy()" [attr.aria-label]="'Delete {name}' | t: { name: either(item.title) }"><mat-icon>delete</mat-icon></button>
                  }
                </div>
              </li>
            }
          </ul>
        }
      }
      @if (!items().length && !error()) { <p class="card m-0 p-5 text-sm text-slate-600" data-testid="news-none">{{ 'No announcement yet.' | t }}</p> }
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class AnnouncementsComponent extends LifePage {
  protected readonly limits = LIFE_LIMITS;
  protected readonly kinds = NEWS_KINDS;
  protected readonly looks = NEWS_LOOKS;
  protected readonly roles = ROLES;
  protected readonly labels = ROLE_LABELS;
  private readonly today = schoolDay();
  protected readonly items = signal<Announcement[]>([]);
  protected readonly editing = signal(false);
  protected readonly announcementId = signal('');
  protected form = empty(this.today);
  private request = requestId();

  protected readonly groups = computed(() => {
    const items = this.items();
    const now = items.filter((item) => item.from <= this.today && this.today <= item.until);
    return [
      { id: 'now', label: 'Shown now', items: [...now.filter((item) => item.important), ...now.filter((item) => !item.important)] },
      { id: 'later', label: 'Shown later', items: items.filter((item) => item.from > this.today) },
      // Only the office needs the old ones.
      { id: 'over', label: 'No longer shown', items: this.educore.may('news') ? items.filter((item) => item.until < this.today) : [] },
    ];
  });

  constructor() {
    super();
    void this.load(async () => this.items.set(await this.educore.announcements()));
  }

  protected setRole(role: Role, on: boolean): void {
    this.form.roles = this.toggle(this.form.roles, role, on) as Role[];
  }
  protected readers(item: Announcement): string {
    const people = [...item.roles.map((role) => ROLE_LABELS[role]), ...(item.parents ? ['Parents'] : []), ...(item.pupils ? ['Pupils'] : [])].map((label) => this.i18n.t(label));
    const classes = item.classIds.map((id) => this.educore.classes().find((other) => other.id === id)?.name).filter(Boolean);
    return [people.join(', '), classes.join(', ')].filter(Boolean).join(' · ');
  }
  protected write(item?: Announcement): void {
    this.announcementId.set(item?.id ?? '');
    this.form = item ? structuredClone({ ...empty(this.today), ...item, id: undefined, byName: undefined }) as Form : empty(this.today);
    this.done.set('');
    this.editing.set(true);
    this.top();
  }
  private async again(): Promise<void> {
    this.educore.forgetLife();
    this.items.set(await this.educore.announcements());
  }
  protected async save(): Promise<void> {
    const id = this.announcementId();
    if (await this.run(async () => {
      await this.educore.call('saveAnnouncement', { ...(id ? { announcementId: id } : { requestId: this.request }), announcement: this.form });
      this.request = requestId();
      await this.again();
      return id ? 'Saved.' : 'Published.';
    })) this.editing.set(false);
  }
  protected async remove(item: Announcement): Promise<void> {
    if (!this.sure('Delete “{name}”? It cannot be brought back.', { name: this.either(item.title) })) return;
    await this.run(async () => {
      await this.educore.call('deleteAnnouncement', { announcementId: item.id });
      await this.again();
      return 'Deleted.';
    });
  }
}
