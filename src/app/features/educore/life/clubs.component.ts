import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

import { firebaseAuth } from '../../../core/services/firebase-config';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import type { StaffPerson } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { requestId } from '../educore.service';
import { LifePage } from './life-page';
import { CLUB_KINDS, CLUB_LOOKS, Club, ClubKind, ClubMember, LIFE_LIMITS, freePlaces } from './life-model';

const empty = () => ({ en: '', fr: '', kind: 'sport' as ClubKind, about: { en: '', fr: '' }, when: '', place: '', places: null as number | null, active: true });

/** The clubs: when, where, who leads them, and their pupils. */
@Component({
  selector: 'app-school-clubs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, TranslatePipe],
  template: `
    @if (error()) { <p class="error mb-3" role="alert" data-testid="club-error">{{ error() }}</p> }
    @if (done()) { <p class="m-0 mb-3 text-sm font-semibold text-emerald-700" role="status">{{ done() }}</p> }
    @if (educore.may('news')) {
      @if (!editing()) {
        <button type="button" class="btn btn-main mb-4" (click)="edit()" data-testid="club-add"><mat-icon>add</mat-icon>{{ 'New club' | t }}</button>
      } @else {
        <form class="card mb-4 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5" (ngSubmit)="save()" data-testid="club-form">
          <h2 class="text-navy sm:col-span-2">{{ (clubId() ? 'Change the club' : 'New club') | t }}</h2>
          <label class="field">{{ 'Name in French' | t }}<input name="fr" [(ngModel)]="form.fr" [maxlength]="limits.name" lang="fr" data-testid="club-fr" /></label>
          <label class="field">{{ 'Name in English' | t }}<input name="en" [(ngModel)]="form.en" [maxlength]="limits.name" lang="en" data-testid="club-en" /></label>
          <label class="field">{{ 'Kind' | t }}<select name="kind" [(ngModel)]="form.kind">@for (kind of kinds; track kind) { <option [value]="kind">{{ looks[kind].label | t }}</option> }</select></label>
          <label class="field">{{ 'Person in charge' | t }}
            <select name="leader" [(ngModel)]="leaderUid"><option value="">{{ 'Nobody yet' | t }}</option>@for (person of people(); track person.uid) { <option [value]="person.uid">{{ person.name }}</option> }</select>
          </label>
          <label class="field">{{ 'When' | t }}<input name="when" [(ngModel)]="form.when" [maxlength]="limits.when" [placeholder]="'Wednesday, 14:00 to 16:00' | t" /></label>
          <label class="field">{{ 'Place' | t }}<input name="place" [(ngModel)]="form.place" [maxlength]="limits.place" /></label>
          <label class="field">{{ 'Places' | t }}<input name="places" type="number" min="1" max="300" step="1" inputmode="numeric" [(ngModel)]="form.places" /><span class="hint">{{ 'Left empty: no limit.' | t }}</span></label>
          <label class="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" name="active" [(ngModel)]="form.active" />{{ 'The club meets this year' | t }}</label>
          <label class="field">{{ 'About the club, in French' | t }}<textarea name="aboutFr" rows="3" [(ngModel)]="form.about.fr" [maxlength]="limits.about" lang="fr"></textarea></label>
          <label class="field">{{ 'About the club, in English' | t }}<textarea name="aboutEn" rows="3" [(ngModel)]="form.about.en" [maxlength]="limits.about" lang="en"></textarea></label>
          <div class="flex gap-2 sm:col-span-2">
            <button type="submit" class="btn btn-main" [disabled]="busy()" data-testid="club-save">{{ (busy() ? 'Saving…' : 'Save') | t }}</button>
            <button type="button" class="btn" (click)="editing.set(false)">{{ 'Cancel' | t }}</button>
          </div>
        </form>
      }
    }
    @if (loading()) { <div class="h-32 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div> } @else {
      <ul class="m-0 grid list-none grid-cols-1 gap-3 p-0 md:grid-cols-2" data-testid="clubs">
        @for (club of shown(); track club.id) {
          <li class="card p-4" [class.opacity-60]="!club.active">
            <div class="flex items-start gap-3">
              <mat-icon class="shrink-0 text-brand" aria-hidden="true">{{ looks[club.kind].icon }}</mat-icon>
              <div class="min-w-0 flex-1 text-sm">
                <h3 class="m-0 text-base font-bold" translate="no">{{ either(club) }}</h3>
                @if (!club.active) { <p class="m-0 text-xs text-slate-600">{{ 'Does not meet this year' | t }}</p> }
                @if (either(club.about); as about) { <p class="m-0 mt-1 whitespace-pre-line" translate="no">{{ about }}</p> }
                <p class="m-0 mt-1 text-xs text-slate-600" translate="no">{{ [club.when, club.place].filter(filled).join(' · ') }}</p>
                @if (club.leaderName) { <p class="m-0 text-xs text-slate-600">{{ 'In charge: {name}' | t: { name: club.leaderName } }}</p> }
                <p class="m-0 mt-1 text-xs font-semibold" data-testid="club-places">{{ club.places === null ? ('Pupils: {count}' | t: { count: club.memberCount }) : ('{count} of {places} places taken' | t: { count: club.memberCount, places: club.places }) }}</p>
                @if (leads(club)) { <button type="button" class="btn btn-small mt-2" (click)="openMembers(club)" [attr.aria-expanded]="open() === club.id" data-testid="club-members">{{ 'Pupils of the club' | t }}</button> }
              </div>
              @if (educore.may('news')) { <button type="button" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" (click)="edit(club)" [attr.aria-label]="'Change {name}' | t: { name: either(club) }"><mat-icon>edit</mat-icon></button> }
            </div>
            @if (open() === club.id) {
              <div class="mt-3 border-t border-slate-200 pt-3">
                @if (full(club)) { <p class="m-0 mb-2 text-sm">{{ 'Every place is taken.' | t }}</p> } @else {
                  <form class="mb-2 flex items-end gap-2" (ngSubmit)="join(club)">
                    <label class="field min-w-0 flex-1">{{ 'Pupil number' | t }}<input name="number" [(ngModel)]="number" maxlength="24" autocomplete="off" autocapitalize="characters" data-testid="member-number" /></label>
                    <button type="submit" class="btn" [disabled]="busy() || !number.trim()" data-testid="member-add">{{ 'Add' | t }}</button>
                  </form>
                }
                <ul class="lines text-sm" data-testid="members">
                  @for (member of members(); track member.id) {
                    <li class="flex items-center gap-2 py-1"><span class="min-w-0 flex-1" translate="no">{{ member.name }} <span class="text-xs text-slate-600">{{ member.number }} · {{ member.className }}</span></span>
                      <button type="button" class="rounded-md p-1 text-slate-500 hover:bg-slate-100" (click)="leave(club, member)" [disabled]="busy()" [attr.aria-label]="'Take {name} out of the club' | t: { name: member.name }"><mat-icon>person_remove</mat-icon></button></li>
                  } @empty { <li class="py-1 text-slate-600">{{ (busy() ? 'Loading…' : 'No pupil yet.') | t }}</li> }
                </ul>
              </div>
            }
          </li>
        } @empty { <li class="card p-5 text-sm text-slate-600" data-testid="clubs-none">{{ 'No club yet.' | t }}</li> }
      </ul>
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class ClubsComponent extends LifePage {
  protected readonly limits = LIFE_LIMITS;
  protected readonly kinds = CLUB_KINDS;
  protected readonly looks = CLUB_LOOKS;
  protected readonly filled = Boolean;
  private readonly clubs = signal<Club[]>([]);
  protected readonly people = signal<StaffPerson[]>([]);
  protected readonly members = signal<ClubMember[]>([]);
  protected readonly editing = signal(false);
  protected readonly clubId = signal('');
  protected readonly open = signal('');
  protected form = empty();
  protected leaderUid = '';
  protected number = '';
  private request = requestId();
  protected readonly shown = computed(() => this.clubs().filter((club) => club.active || this.educore.may('news')).sort((a, b) => Number(b.active) - Number(a.active)));

  constructor() {
    super();
    void this.load(async () => this.clubs.set(await this.educore.clubs()));
  }
  protected leads(club: Club): boolean {
    return this.educore.may('news') || club.leaderUid === firebaseAuth.currentUser?.uid;
  }
  protected full(club: Club): boolean {
    return freePlaces(club) === 0;
  }
  private async again(): Promise<void> {
    this.educore.forgetLife();
    this.clubs.set(await this.educore.clubs());
  }

  protected edit(club?: Club): void {
    this.clubId.set(club?.id ?? '');
    this.form = club ? { en: club.en, fr: club.fr, kind: club.kind, about: { ...club.about }, when: club.when, place: club.place, places: club.places, active: club.active } : empty();
    this.leaderUid = club?.leaderUid ?? '';
    // The registrar may not read the list of people: the one in charge stays choosable by the head.
    this.people.set(club?.leaderUid ? [{ uid: club.leaderUid, name: club.leaderName, roles: [], teaching: [] }] : []);
    if (this.educore.may('people')) void this.educore.staff().then((people) => this.people.set(people), () => undefined);
    this.editing.set(true);
    this.top();
  }
  protected async save(): Promise<void> {
    const id = this.clubId();
    if (await this.run(async () => {
      await this.educore.call('saveClub', { ...(id ? { clubId: id } : { requestId: this.request }), club: this.form, leaderUid: this.leaderUid });
      this.request = requestId();
      await this.again();
      return 'Saved.';
    })) this.editing.set(false);
  }

  private async change(club: Club, data: Record<string, unknown>): Promise<void> {
    await this.run(async () => {
      const { members } = await this.educore.call<{ members: ClubMember[] }>(Object.keys(data).length ? 'changeMember' : 'clubMembers', { clubId: club.id, ...data });
      if (this.open() !== club.id) return;
      this.members.set(members);
      if (Object.keys(data).length) {
        this.number = '';
        await this.again();
      }
    });
  }
  protected async openMembers(club: Club): Promise<void> {
    this.members.set([]);
    this.number = '';
    if (this.open() === club.id) return this.open.set('');
    this.open.set(club.id);
    await this.change(club, {});
  }
  protected join(club: Club): Promise<void> {
    return this.change(club, { number: this.number });
  }
  protected async leave(club: Club, member: ClubMember): Promise<void> {
    if (this.sure('Take {name} out of the club?', { name: member.name })) await this.change(club, { removeId: member.id });
  }
}
