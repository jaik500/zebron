import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { CardLanguage, ReportCard } from '../educore-model';
import { EDUCORE_STYLES } from '../educore-ui';
import { EducoreService } from '../educore.service';
import { ReportCardComponent } from './report-card.component';

/** The cards of a class, or one card, ready to print: one page each. `preview` shows what publishing would make. */
@Component({
  selector: 'app-educore-cards-print',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, RouterLink, TranslatePipe, ReportCardComponent],
  template: `
    @if (!educore.may('results')) {
      <p class="card m-0 p-5 text-sm">{{ 'Your role in this school does not allow this.' | t }} <span translate="no">(ZEDU-ACC-002)</span></p>
    } @else {
      <a [routerLink]="[educore.base(), 'marks', 'cards']" [queryParams]="back()" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"><mat-icon class="!h-4 !w-4 !text-[16px]">arrow_back</mat-icon>{{ 'Report cards' | t }}</a>
      @if (error()) { <p class="error !mt-3" role="alert" data-testid="print-error">{{ error() }}</p> }
      @if (loading()) {
        <div class="mt-3 h-40 animate-pulse rounded-2xl bg-slate-100" aria-hidden="true"></div>
      } @else if (cards().length) {
        <div class="my-3 flex flex-wrap items-end gap-2">
          <label class="field">{{ 'Language of the paper' | t }}
            <select [value]="language()" (change)="chosen.set($any($event.target).value)" data-testid="card-language"><option value="fr" lang="fr">Français</option><option value="en" lang="en">English</option></select>
          </label>
          <button type="button" class="btn btn-main" (click)="print()" data-testid="cards-print"><mat-icon>print</mat-icon>{{ 'Print' | t }}</button>
          <span class="py-2 text-sm text-slate-600">{{ 'Report cards: {count}' | t: { count: cards().length } }}</span>
        </div>
        <div class="cards grid grid-cols-1 gap-4" data-testid="cards">
          @for (card of cards(); track card.pupilId) { <app-report-card [card]="card" [language]="language()" [preview]="preview()" /> }
        </div>
      } @else if (!error()) {
        <p class="card m-0 mt-3 p-5 text-sm">{{ 'No report card was found.' | t }}</p>
      }
    }
  `,
  styles: [EDUCORE_STYLES, `
    @media print {
      /* Only the cards, over as many pages as there are pupils. */
      ::ng-deep body:has(.cards) *:not(:has(.cards)):not(.cards):not(.cards *) { display: none !important; }
      ::ng-deep body:has(.cards), ::ng-deep body:has(.cards) *:has(.cards), .cards {
        display: block !important; position: static !important; width: auto !important; max-width: none !important; height: auto !important; min-height: 0 !important;
        margin: 0 !important; padding: 0 !important; border: 0 !important; overflow: visible !important; background: #fff !important; transform: none !important;
      }
      .cards > * { display: block; page: report-card; break-inside: avoid; }
      .cards > * + * { break-before: page; }
      @page report-card { size: A4 portrait; margin: 10mm; }
    }
  `],
})
export class CardsPrintComponent {
  protected readonly educore = inject(EducoreService);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly cards = signal<ReportCard[]>([]);
  protected readonly chosen = signal<CardLanguage | null>(null);
  protected readonly preview = computed(() => this.query()?.get('preview') === '1');
  /** The school's language, until another is chosen. */
  protected readonly language = computed<CardLanguage>(() => this.chosen() ?? (this.cards()[0]?.school.language === 'en' ? 'en' : 'fr'));
  protected readonly back = computed(() => {
    const card = this.cards()[0];
    return { class: card?.classId ?? this.query()?.get('class'), term: card?.termId ?? this.query()?.get('term') };
  });

  constructor() {
    if (typeof window === 'undefined') return;
    effect(() => {
      const query = this.query();
      untracked(() => void this.load(query?.get('card') ?? '', query?.get('class') ?? '', query?.get('term') ?? ''));
    });
  }

  private async load(cardId: string, classId: string, termId: string): Promise<void> {
    if (!this.educore.may('results')) return this.loading.set(false);
    this.loading.set(true);
    this.error.set('');
    this.cards.set([]);
    try {
      const cards = await this.find(cardId, classId, termId);
      // By name: easier to hand out than by rank.
      this.cards.set(cards.sort((a, b) => a.pupil.name.localeCompare(b.pupil.name, 'fr')));
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.loading.set(false);
    }
  }
  private async find(cardId: string, classId: string, termId: string): Promise<ReportCard[]> {
    if (cardId) {
      const card = await this.educore.card(cardId);
      return card ? [card] : [];
    }
    if (!classId || !termId) return [];
    if (this.preview()) return (await this.educore.call<{ cards: ReportCard[] }>('publishCards', { classId, termId, preview: true })).cards;
    const { version } = await this.educore.cardState(classId, termId);
    return version ? this.educore.cardsOfClass(classId, termId, version) : [];
  }

  protected print(): void {
    window.print();
  }
}
