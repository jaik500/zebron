import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { CARD_WORDS, CardLanguage, ReportCard, TwoNames, bandOf, cardPoints } from '../educore-model';
import { ABSENT, Mark } from '../educore-results';
import { EducoreService } from '../educore.service';

/** One report card as it is printed: one A4 page, black on white, in the language of the paper. */
@Component({
  selector: 'app-report-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="sheet" [class.dense]="card().subjects.length > 14" [class.tight]="card().subjects.length > 20" [lang]="language()" translate="no" data-testid="report-card">
      @if (preview()) { <p class="stamp">{{ w('preview') }}</p> }
      <header>
        <p class="school">{{ card().school.name }}</p>
        <p>{{ card().school.town }}</p>
        <h1>{{ w('title') }} · {{ n(card().term) }}</h1>
        <p>{{ w('year') }} {{ card().yearName }}</p>
      </header>
      <dl class="pupil">
        <div class="wide"><dt>{{ w('name') }}</dt><dd class="name" data-testid="card-name">{{ card().pupil.name }}</dd></div>
        <div><dt>{{ w('className') }}</dt><dd>{{ card().className }}</dd></div>
        <div><dt>{{ w('number') }}</dt><dd>{{ card().pupil.number }}</dd></div>
        <div><dt>{{ w('born') }}</dt><dd>{{ day(card().pupil.birthDate) || '–' }}</dd></div>
        <div><dt>{{ w('sex') }}</dt><dd>{{ sex() }}</dd></div>
      </dl>
      <div class="scroll">
        <table>
          <thead><tr>
            <th class="left">{{ w('subject') }}</th>
            @for (part of card().parts; track part.id) { <th>{{ n(part) }}</th> }
            <th>{{ w('average') }} /{{ card().scale.max }}</th><th>{{ w('coefficient') }}</th><th>{{ w('points') }}</th>@if (ranks()) { <th>{{ w('rank') }}</th> }@if (averages()) { <th>{{ w('classAverage') }}</th> }<th class="left">{{ w('remark') }}</th>
          </tr></thead>
          <tbody>
            @for (item of card().subjects; track item.id; let index = $index) {
              <tr>
                <th scope="row" class="left">{{ n(item) }}</th>
                @for (mark of item.marks; track $index) { <td>{{ shown(mark) }}</td> }
                <td class="strong">{{ average(item.average) }}</td><td>{{ educore.mark(item.coefficient, language()) }}</td><td>{{ average(points().points[index]) }}</td>
                @if (ranks()) { <td>{{ item.rank || '–' }}</td> }@if (averages()) { <td>{{ average(item.classAverage) }}</td> }<td class="left remark">{{ item.remark || word(item.average) }}</td>
              </tr>
            }
          </tbody>
          <tfoot><tr><th scope="row" class="left" [attr.colspan]="card().parts.length + 2">{{ w('total') }}</th><td>{{ educore.mark(points().coefficients, language()) }}</td><td>{{ average(points().total) }}</td><td [attr.colspan]="1 + (ranks() ? 1 : 0) + (averages() ? 1 : 0)"></td></tr></tfoot>
        </table>
      </div>
      <dl class="result">
        <div class="main"><dt>{{ w('general') }}</dt><dd data-testid="card-average">{{ average(card().average) }} / {{ card().scale.max }}</dd><dd class="word">{{ word(card().average) }}</dd></div>
        @if (ranks()) { <div class="main"><dt>{{ w('rank') }}</dt><dd>{{ card().rank ? card().rank + ' ' + w('of') + ' ' + card().ranked : '–' }}</dd></div> }
        @if (averages()) { <div><dt>{{ w('classAverage') }}</dt><dd>{{ average(card().classAverage) }}</dd></div> }
        @if (!family() || card().highest !== null) {
          <div><dt>{{ w('highest') }}</dt><dd>{{ average(card().highest) }}</dd></div>
          <div><dt>{{ w('lowest') }}</dt><dd>{{ average(card().lowest) }}</dd></div>
        }
      </dl>
      <section class="comment"><h2>{{ w('comment') }}</h2><p data-testid="card-comment">{{ card().comment }}</p></section>
      <div class="signatures"><p>{{ w('teacher') }}</p><p>{{ w('parent') }}</p><p>{{ w('head') }}</p></div>
      <footer>
        @if (hints(); as text) { <p>{{ text }}</p> }
        <p data-testid="card-version">{{ foot() }}</p>
      </footer>
    </article>
  `,
  styles: [`
    /* On a phone the table scrolls, not the page. */
    :host { display: block; min-width: 0; }
    /* A paper: the same colours in the dark theme. */
    .sheet { box-sizing: border-box; max-width: 210mm; margin: 0 auto; padding: 5mm; background: #fff; color: #111; border: 1px solid #cbd5e1; font-size: 9.5pt; line-height: 1.3; }
    p, h1, h2, dl, dd { margin: 0; color: inherit; }
    header { text-align: center; border-bottom: 2px solid #111; padding-bottom: 2.5mm; }
    .school { font-size: 14pt; font-weight: 700; }
    h1 { margin: 1.5mm 0 .5mm; font-size: 13pt; font-weight: 700; }
    h2 { font-size: 9.5pt; font-weight: 700; }
    .stamp { margin-bottom: 2mm; border: 2px dashed #b91c1c; color: #b91c1c; text-align: center; font-weight: 700; }
    dt { font-size: 8pt; color: #444; }
    dd { font-weight: 600; }
    .pupil { display: grid; grid-template-columns: repeat(4, 1fr); gap: 2mm 4mm; margin: 3mm 0; }
    .wide { grid-column: span 3; }
    .name { font-size: 12pt; font-weight: 700; }
    .scroll { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #555; padding: .8mm 1.5mm; text-align: right; color: inherit; }
    thead th { background: #eef2f7; font-size: 8pt; vertical-align: bottom; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .left { text-align: left; }
    .strong { font-weight: 700; }
    .remark { min-width: 28mm; font-size: 8.5pt; overflow-wrap: anywhere; }
    tfoot { font-weight: 700; }
    .result { display: grid; grid-template-columns: repeat(5, 1fr); gap: 2mm; margin: 3mm 0; border: 2px solid #111; padding: 2mm 3mm; }
    .main dd { font-size: 12pt; font-weight: 700; }
    .result .word { font-size: 9pt; font-weight: 600; }
    .comment { min-height: 16mm; border: 1px solid #555; padding: 1.5mm 2mm; overflow-wrap: anywhere; }
    .signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm; min-height: 22mm; margin-top: 3mm; font-size: 8.5pt; }
    /* Many subjects still fit on one page. */
    .dense { font-size: 8.5pt; line-height: 1.2; }
    .dense th, .dense td { padding-block: .45mm; }
    .dense .remark { font-size: 7.5pt; }
    .dense .signatures { min-height: 18mm; }
    .tight { font-size: 7.5pt; line-height: 1.12; }
    .tight th, .tight td { padding-block: .2mm; }
    .tight .remark { font-size: 6.5pt; }
    .tight .pupil, .tight .result { margin: 1.5mm 0; }
    footer { border-top: 1px solid #999; padding-top: 1mm; font-size: 7.5pt; color: #444; }
    @media (max-width: 640px) {
      .pupil, .result { grid-template-columns: repeat(2, 1fr); }
      .wide { grid-column: span 2; }
    }
    @media print {
      .sheet { max-width: none; border: 0; padding: 0; }
      .scroll { overflow: visible; }
      .pupil { grid-template-columns: repeat(4, 1fr); }
      .wide { grid-column: span 3; }
      .result { grid-template-columns: repeat(5, 1fr); }
    }
  `],
})
export class ReportCardComponent {
  protected readonly educore = inject(EducoreService);
  readonly card = input.required<ReportCard>();
  readonly language = input.required<CardLanguage>();
  readonly preview = input(false);
  /** In a portal: what the school does not show to families has no column at all. */
  readonly family = input(false);
  protected readonly ranks = computed(() => !this.family() || this.card().ranked > 0);
  protected readonly averages = computed(() => !this.family() || this.card().classAverage !== null);

  protected readonly points = computed(() => cardPoints(this.card().subjects));
  protected readonly sex = computed(() => {
    const sex = this.card().pupil.sex;
    return sex === 'F' || sex === 'M' ? this.w(sex) : '–';
  });
  /** What Abs. and – mean, when they are on this card. */
  protected readonly hints = computed(() => {
    const marks = this.card().subjects.flatMap((item) => item.marks);
    return [marks.includes(ABSENT) ? this.w('absentHint') : '', marks.includes(null) ? this.w('missingHint') : ''].filter(Boolean).join(' ');
  });
  protected readonly foot = computed(() => {
    if (this.preview()) return this.w('preview');
    const { version, publishedOn, replaces } = this.card();
    const before = replaces ? `, ${this.w('replaces')} ${replaces.version} ${this.w('ofDay')} ${this.day(replaces.on)}` : '';
    return `${this.w('published')} ${this.day(publishedOn)}. ${this.w('version')} ${version}${before}.`;
  });

  protected w(word: keyof typeof CARD_WORDS): string {
    return CARD_WORDS[word][this.language()];
  }
  protected n(names: TwoNames): string {
    return names[this.language()];
  }
  protected day(date: string): string {
    return this.educore.day(date, this.language());
  }
  protected average(value: number | null): string {
    return value === null ? '–' : this.educore.average(value, this.language());
  }
  protected shown(mark: Mark | null): string {
    return mark === null ? '–' : mark === ABSENT ? this.w('absent') : this.educore.mark(mark, this.language());
  }
  /** The letter and the word of the school's scale. */
  protected word(average: number | null): string {
    const band = average === null ? null : bandOf(this.card().scale, average);
    return band ? [this.card().scale.kind === 'letters' ? band.letter : '', this.n(band)].filter(Boolean).join(' · ') : '';
  }
}
