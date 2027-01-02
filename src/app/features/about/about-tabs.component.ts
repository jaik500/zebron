import { ChangeDetectionStrategy, Component, Injector, afterNextRender, computed, effect, inject, input, signal, untracked } from '@angular/core';

import { I18nService } from '../../core/i18n/i18n.service';
import { LocalDatePipe } from '../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AboutContentComponent } from './about-content.component';
import { Language, Names, ViewTab, inLanguage } from './about-model';

/** The page as people read it: tabs, a list of sections when there are many, and the sections. */
@Component({
  selector: 'app-about-tabs',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AboutContentComponent, LocalDatePipe, TranslatePipe],
  template: `
    @if (tabs().length > 1) {
      <div class="mb-3 flex gap-1 overflow-x-auto border-b border-slate-200 [scrollbar-width:none] print:hidden" role="tablist" [attr.aria-label]="heading()">
        @for (tab of tabs(); track tab.id) {
          <button type="button" role="tab" [id]="'about-tab-' + tab.id" aria-controls="about-panel" [attr.aria-selected]="tab.id === open()?.id" (click)="chosen.set(tab.id)" [attr.data-testid]="'about-tab-' + tab.id"
            class="shrink-0 border-b-2 px-2 py-2.5 text-sm sm:px-3 font-semibold hover:text-brand" [class]="tab.id === open()?.id ? 'border-brand text-brand' : 'border-transparent text-slate-600'">{{ say(tab.title) }}</button>
        }
      </div>
    }
    @if (open(); as tab) {
      <div id="about-panel" role="tabpanel" [attr.aria-labelledby]="tabs().length > 1 ? 'about-tab-' + tab.id : null" class="about-print">
        <header class="mb-4 hidden print:block">
          <p class="m-0 text-xl font-bold" translate="no">{{ organization() }}</p>
          <p class="m-0 text-base">{{ say(tab.title) }}</p>
        </header>
        @if (tab.sections.length > 3) {
          <nav class="mb-3 flex flex-wrap gap-1.5 print:hidden" [attr.aria-label]="'On this page' | t">
            @for (section of tab.sections; track section.id) {
              <button type="button" class="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand hover:text-brand" (click)="go(section.id)">{{ say(section.content.title) }}</button>
            }
          </nav>
        }
        <div class="grid gap-3">
          @for (section of tab.sections; track section.id) {
            <section class="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 print:border-0 print:p-0 print:pb-4" [id]="'about-' + section.id" [attr.data-testid]="'about-section-' + section.id">
              <h3 class="m-0 mb-2 text-lg font-bold text-navy">{{ say(section.content.title) }}</h3>
              <app-about-content [organizationId]="organizationId()" [kind]="section.kind" [rules]="section.rules" [content]="section.content" />
              @if (section.publishedAt) {
                <p class="m-0 mt-3 text-xs text-slate-500">{{ (section.rules ? 'In force since {date}' : 'Last changed on {date}') | t: { date: (section.publishedAt | date: 'longDate') ?? '' } }}</p>
              }
            </section>
          }
        </div>
      </div>
    }
  `,
})
export class AboutTabsComponent {
  readonly organizationId = input.required<string>();
  readonly organization = input('');
  readonly heading = input('');
  readonly tabs = input.required<ViewTab[]>();
  /** The section to open first, when a link leads to it. */
  readonly start = input('');

  private readonly i18n = inject(I18nService);
  protected readonly chosen = signal('');
  private readonly injector = inject(Injector);
  private readonly wanted = computed(() => this.tabs().find((tab) => tab.sections.some((section) => section.id === this.start())));
  protected readonly open = computed(() => this.tabs().find((tab) => tab.id === this.chosen()) ?? this.wanted() ?? this.tabs()[0] ?? null);

  constructor() {
    effect(() => {
      const start = this.start();
      if (start && this.wanted()) untracked(() => afterNextRender(() => this.go(start), { injector: this.injector }));
    });
  }

  protected say(names: Names): string {
    return inLanguage(names, this.i18n.language() as Language);
  }
  protected go(id: string): void {
    document.getElementById(`about-${id}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
}
