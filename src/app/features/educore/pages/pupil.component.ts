import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LEFT_LABELS, LEFT_REASONS, Pupil, PupilForm, ReportCard, emptyPupil, fullName } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService, requestId } from '../educore.service';
import { FamilyLinksComponent } from '../portal/family-links.component';

const localDay = (): string => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

/** One pupil: the few fields the school keeps, their classes over the years, moving and leaving. `new` adds one. */
@Component({
  selector: 'app-educore-pupil',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, RouterLink, TranslatePipe, FamilyLinksComponent],
  template: `
    <a [routerLink]="[educore.base(), 'pupils']" [queryParams]="backQuery()" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'Pupils' | t }}</a>
    @if (error()) { <p class="error mt-3" role="alert">{{ error() }}</p> }
    @if (done()) { <p class="m-0 mt-3 text-sm font-semibold text-emerald-700" role="status" data-testid="pupil-done">{{ done() }}</p> }
    @if (loading()) {
      <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
    } @else if (isNew() && !mayChange()) {
      <p class="card m-0 mt-3 p-5 text-sm">{{ 'Your role in this school does not allow this.' | t }} <span translate="no">(ZEDU-ACC-002)</span></p>
    } @else if (missing()) {
      <p class="card m-0 mt-3 p-5 text-sm">{{ 'This pupil was not found, or is not in one of your classes.' | t }}</p>
    } @else {
      <div class="mt-3 grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <section class="card p-4 sm:p-5 lg:col-span-2">
          <h2 class="text-navy" data-testid="pupil-title">@if (pupil(); as item) { <span translate="no">{{ fullName(item) }}</span> } @else { {{ 'New pupil' | t }} }</h2>
          @if (pupil(); as item) {
            <p class="m-0 mt-1 text-sm text-slate-600"><span translate="no">{{ item.number }}</span> ·
              @if (item.status === 'left') { {{ 'Left on {date}:' | t: { date: day(item.leftOn) } }} {{ leftLabel(item) | t }} } @else { <span translate="no">{{ educore.className(item) }}</span> }</p>
          }
          @if (mayChange()) {
            <form class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2" (ngSubmit)="save()" data-testid="pupil-form">
              <label class="field">{{ 'Name' | t }}<input name="lastName" [(ngModel)]="form.lastName" maxlength="80" required autocomplete="off" data-testid="pupil-last" /></label>
              <label class="field">{{ 'First name' | t }}<input name="firstName" [(ngModel)]="form.firstName" maxlength="80" autocomplete="off" data-testid="pupil-first" /></label>
              @if (isNew()) {
                <label class="field">{{ 'Class' | t }}
                  <select name="classId" [(ngModel)]="classId" data-testid="pupil-class">@for (item of educore.classes(); track item.id) { <option [value]="item.id">{{ item.name }}</option> }</select>
                </label>
              }
              <label class="field">{{ 'Pupil number' | t }}<input name="number" [(ngModel)]="form.number" maxlength="24" autocomplete="off" autocapitalize="characters" />
                @if (isNew()) { <span class="hint">{{ 'Left empty, the school gives the next one.' | t }}</span> }
              </label>
              <label class="field">{{ 'Date of birth' | t }}<input name="birthDate" type="date" [(ngModel)]="form.birthDate" [max]="today" min="1950-01-01" /></label>
              <label class="field">{{ 'Sex' | t }}
                <select name="sex" [(ngModel)]="form.sex">
                  <option value="">{{ 'Not given' | t }}</option><option value="F">{{ 'Girl' | t }}</option><option value="M">{{ 'Boy' | t }}</option>
                </select>
              </label>
              <label class="field">{{ 'Parent or guardian' | t }}<input name="guardianName" [(ngModel)]="form.guardianName" maxlength="120" autocomplete="off" /></label>
              <label class="field">{{ 'Their telephone' | t }}<input name="guardianPhone" type="tel" [(ngModel)]="form.guardianPhone" maxlength="24" autocomplete="off" /></label>
              <p class="hint m-0 sm:col-span-2">{{ 'Teachers do not see the date of birth, the sex or the parent. Write nothing here about health or discipline.' | t }}</p>
              <button type="submit" class="btn btn-main justify-self-start" [disabled]="busy()" data-testid="pupil-save">{{ (busy() ? 'Saving…' : isNew() ? 'Add the pupil' : 'Save') | t }}</button>
            </form>
          } @else if (educore.office()) {
            <dl class="m-0 mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div><dt class="text-xs text-slate-500">{{ 'Date of birth' | t }}</dt><dd class="m-0">{{ form.birthDate ? day(form.birthDate) : '–' }}</dd></div>
              <div><dt class="text-xs text-slate-500">{{ 'Sex' | t }}</dt><dd class="m-0">{{ (form.sex === 'F' ? 'Girl' : form.sex === 'M' ? 'Boy' : 'Not given') | t }}</dd></div>
              <div><dt class="text-xs text-slate-500">{{ 'Parent or guardian' | t }}</dt><dd class="m-0" translate="no">{{ form.guardianName || '–' }}</dd></div>
              <div><dt class="text-xs text-slate-500">{{ 'Their telephone' | t }}</dt><dd class="m-0" translate="no">{{ form.guardianPhone || '–' }}</dd></div>
            </dl>
          }
        </section>
        @if (pupil(); as item) {
          <div class="grid gap-4">
            @if (educore.may('seeFees')) { <a class="btn btn-line" [routerLink]="[educore.base(), 'fees', 'pupil', item.id]" data-testid="pupil-fees"><mat-icon>payments</mat-icon>{{ 'Fees and payments' | t }}</a> }
            <section class="card p-4 sm:p-5">
              <h2 class="text-navy">{{ 'Classes' | t }}</h2>
              <ul class="lines mt-2 text-sm">
                @for (entry of history(); track $index) {
                  <li class="py-2"><span class="font-semibold" translate="no">{{ entry.className }}</span> <span class="ml-1 text-slate-600">{{ yearName(entry.yearId) }}</span>
                    <span class="block text-xs text-slate-500">{{ (entry.to ? 'From {from} to {to}' : 'Since {from}') | t: { from: day(entry.from), to: day(entry.to) } }}</span></li>
                }
              </ul>
            </section>
            @if (mayChange()) { <app-family-links [pupil]="item" [guardian]="{ name: form.guardianName, phone: form.guardianPhone }" /> }
            @if (cards().length) {
              <section class="card p-4 sm:p-5" data-testid="pupil-cards">
                <h2 class="text-navy">{{ 'Report cards' | t }}</h2>
                <ul class="lines mt-2 text-sm">
                  @for (entry of cards(); track entry.id) {
                    <li><a class="block py-2 hover:text-brand" [routerLink]="[educore.base(), 'marks', 'cards', 'print']" [queryParams]="{ card: entry.id }"><span class="font-semibold">{{ educore.name(entry.card.term) }}</span> <span class="ml-1 text-slate-600" translate="no">{{ entry.card.className }} · {{ entry.card.yearName }}</span>
                      <span class="block text-xs text-slate-500">{{ 'Version {version}, published on {date}' | t: { version: entry.card.version, date: day(entry.card.publishedOn) } }}</span></a></li>
                  }
                </ul>
              </section>
            }
            @if (mayChange()) {
              <section class="card grid gap-3 p-4 sm:p-5" data-testid="pupil-move">
                <h2 class="text-navy">{{ (item.status === 'left' ? 'Bring back' : 'Move to another class') | t }}</h2>
                <label class="field">{{ 'Class' | t }}
                  <select [(ngModel)]="moveTo" data-testid="move-class">
                    <option value="">{{ 'Choose…' | t }}</option>
                    @for (other of educore.classes(); track other.id) { @if (other.id !== item.classId) { <option [value]="other.id">{{ other.name }}</option> } }
                  </select>
                </label>
                <button type="button" class="btn justify-self-start" (click)="move()" [disabled]="busy()" data-testid="move-save">{{ (item.status === 'left' ? 'Bring back' : 'Move') | t }}</button>
              </section>
              @if (item.status === 'active') {
                <section class="card grid gap-3 p-4 sm:p-5" data-testid="pupil-leave">
                  <h2 class="text-navy">{{ 'The pupil leaves the school' | t }}</h2>
                  <label class="field">{{ 'Last day' | t }}<input type="date" [(ngModel)]="leftOn" [max]="today" /></label>
                  <label class="field">{{ 'Why' | t }}
                    <select [(ngModel)]="leftReason" data-testid="leave-reason">
                      <option value="">{{ 'Choose…' | t }}</option>
                      @for (reason of reasons; track reason) { <option [value]="reason">{{ reasonLabels[reason] | t }}</option> }
                    </select>
                  </label>
                  <p class="hint m-0">{{ 'Nothing is erased: the pupil moves to “Pupils who left” and can be brought back.' | t }}</p>
                  <button type="button" class="btn btn-risk justify-self-start" (click)="leave()" [disabled]="busy()" data-testid="leave-save">{{ 'Mark as left' | t }}</button>
                </section>
              }
            }
          </div>
        }
      </div>
    }
  `,
  styles: [EDUCORE_STYLES],
})
export class PupilComponent {
  protected readonly educore = inject(EducoreService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(this.route.paramMap);

  protected readonly fullName = fullName;
  protected readonly reasons = LEFT_REASONS;
  protected readonly reasonLabels = LEFT_LABELS;
  protected readonly today = localDay();
  protected readonly pupil = signal<Pupil | null>(null);
  protected readonly loading = signal(true);
  protected readonly missing = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly done = signal('');
  protected form: PupilForm = emptyPupil();
  protected classId = '';
  protected moveTo = '';
  protected leftOn = this.today;
  protected leftReason = '';
  /** Kept until the pupil is added, so a second press adds nobody twice. */
  private request = requestId();
  private readonly pupilId = computed(() => this.params()?.get('pupilId') ?? '');

  protected readonly isNew = computed(() => this.pupilId() === 'new');
  protected readonly mayChange = computed(() => this.educore.may('pupils'));
  protected readonly history = computed(() => [...(this.pupil()?.enrolments ?? [])].reverse());
  protected readonly backQuery = computed(() => (this.pupil()?.classId ? { class: this.pupil()?.classId } : {}));

  protected readonly cards = signal<{ id: string; card: ReportCard }[]>([]);

  constructor() {
    effect(() => {
      const id = this.pupilId();
      untracked(() => void this.load(id));
    });
  }

  private async load(id: string): Promise<void> {
    this.error.set('');
    if (id === 'new') {
      const asked = this.route.snapshot.queryParamMap.get('class');
      this.classId = this.educore.classes().find((item) => item.id === asked)?.id ?? this.educore.classes()[0]?.id ?? '';
      this.pupil.set(null);
      this.cards.set([]);
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    try {
      const [pupil, details, cards] = await Promise.all([this.educore.pupil(id), this.educore.office() ? this.educore.details(id) : null, this.educore.may('results') ? this.educore.cardsOfPupil(id) : []]);
      if (id !== this.pupilId()) return;
      this.missing.set(!pupil);
      this.pupil.set(pupil);
      this.cards.set(cards);
      if (pupil) this.form = { ...emptyPupil(), ...details, number: pupil.number, lastName: pupil.lastName, firstName: pupil.firstName };
      this.moveTo = '';
      this.leftReason = '';
    } catch (error) {
      // The rules refuse a pupil of another class in the same way as one who does not exist.
      if ((error as { code?: string })?.code === 'permission-denied') this.missing.set(true);
      else this.error.set(this.educore.explain(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected day(date: string): string {
    return date ? new Date(`${date}T12:00:00`).toLocaleDateString(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-GB') : '';
  }
  protected yearName(id: string): string {
    return this.educore.years().find((year) => year.id === id)?.name ?? '';
  }
  protected leftLabel(pupil: Pupil): string {
    return LEFT_LABELS[pupil.leftReason as keyof typeof LEFT_LABELS] ?? 'Another reason';
  }

  private async run(work: () => Promise<string>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.done.set('');
    try {
      const text = await work();
      await this.educore.loadClasses();
      if (!this.isNew()) await this.load(this.pupilId());
      this.done.set(text);
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected save(): Promise<void> {
    return this.run(async () => {
      if (!this.isNew()) {
        await this.educore.call('savePupil', { pupilId: this.pupilId(), pupil: this.form });
        return this.i18n.t('Saved.');
      }
      const { number } = await this.educore.call<{ number: string }>('savePupil', { requestId: this.request, classId: this.classId, pupil: this.form });
      const text = this.i18n.t('{name} was added with the number {number}. You can add the next one.', { name: fullName(this.form), number });
      this.request = requestId();
      this.form = emptyPupil();
      return text;
    });
  }

  protected move(): Promise<void> {
    if (!this.moveTo) {
      this.error.set(this.i18n.t('Choose the class.'));
      return Promise.resolve();
    }
    return this.run(async () => {
      await this.educore.call('movePupil', { pupilId: this.pupilId(), classId: this.moveTo });
      return this.i18n.t('The pupil is now in {name}.', { name: this.educore.classes().find((item) => item.id === this.moveTo)?.name ?? '' });
    });
  }

  protected leave(): Promise<void> {
    return this.run(async () => {
      await this.educore.call('leavePupil', { pupilId: this.pupilId(), leftOn: this.leftOn, reason: this.leftReason });
      return this.i18n.t('The pupil is marked as left.');
    });
  }
}
