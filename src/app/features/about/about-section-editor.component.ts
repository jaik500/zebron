import { ChangeDetectionStrategy, Component, HostListener, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../core/i18n/i18n.service';
import { LocalDatePipe } from '../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { MarkdownFieldComponent } from '../courses/builder/markdown-field.component';
import { FIELD_STYLES } from '../inventory/inventory-ui';
import { AboutContentComponent } from './about-content.component';
import { Content, EXAMPLE_RULES, EditorPage, KIND_LABELS, LIMITS, Language, Section, Version, hintOf, inLanguage, other, same } from './about-model';
import { AboutPeopleFieldComponent } from './about-people-field.component';
import { AboutPhotosFieldComponent } from './about-photos-field.component';
import { AboutService } from './about.service';

/** Writing one section, in French, English or both. */
@Component({
  selector: 'app-about-section-editor',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AboutContentComponent, AboutPeopleFieldComponent, AboutPhotosFieldComponent, LocalDatePipe, MarkdownFieldComponent, MatIconModule, TranslatePipe],
  template: `
    <section class="card p-3 sm:p-5" data-testid="section-editor">
      <div class="mb-3 flex flex-wrap items-center gap-2">
        <button type="button" class="btn btn-small" (click)="leave()" data-testid="section-back"><mat-icon aria-hidden="true">arrow_back</mat-icon>{{ 'All sections' | t }}</button>
        <span class="flex-1"></span>
        <div class="inline-flex rounded-full border border-slate-300 p-0.5" role="group" [attr.aria-label]="'Language you are writing in' | t">
          @for (item of languages; track item.key) {
            <button type="button" class="min-h-9 rounded-full px-3 text-sm font-semibold" [class]="language() === item.key ? 'bg-brand text-white' : 'text-slate-600'" [attr.aria-pressed]="language() === item.key" (click)="language.set(item.key)" [attr.data-testid]="'write-' + item.key"><span translate="no">{{ item.label }}</span></button>
          }
        </div>
      </div>
      <p class="mb-3 mt-0 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{{ hint() | t }}</p>

      <label class="field mb-3">{{ 'Name of the section' | t }}
        <input type="text" [attr.lang]="language()" [attr.maxlength]="limits.title" [value]="content().title[language()]" (input)="title($event)" data-testid="section-title" />
      </label>

      @if (section().kind === 'people') {
        <app-about-people-field class="mb-4" [organizationId]="organizationId()" [sectionId]="section().id" [language]="language()" [people]="content().people" (peopleChange)="change({ people: $event })" (sending)="sending($event)" />
      } @else if (section().kind === 'text') {
        <app-markdown-field class="mb-4" [attr.lang]="language()" [label]="textLabel" [rows]="9" [code]="false" help="Select words, then press a button to format them." [value]="content().text[language()]" (valueChange)="text($event)" data-testid="section-text" />
      } @else if (section().kind !== 'photos') {
        <label class="field mb-4">{{ (section().kind === 'list' ? 'One point on each line' : 'Lines and verses') | t }}
          <textarea rows="8" [attr.lang]="language()" [value]="content().text[language()]" (input)="text(value($event))" data-testid="section-lines"></textarea>
        </label>
        @if (section().id === 'schoolrules') {
          @if (!content().text.en && !content().text.fr) {
            <p class="-mt-2 mb-4 text-sm"><button type="button" class="btn btn-small" (click)="change({ text: example })" data-testid="section-example"><mat-icon aria-hidden="true">edit_note</mat-icon>{{ 'Start from an example' | t }}</button>
              <span class="mt-1 block text-xs text-slate-500">{{ 'Four short rules in English and French. Change them as you like: nobody sees them before you publish.' | t }}</span></p>
          }
          <p class="-mt-2 mb-4 text-xs text-slate-500">{{ 'If your school uses the school application, the first rules also show on its home page, in the order you write them.' | t }}</p>
        }
      }
      @if (missing(); as language) {
        <p class="-mt-2 mb-4 text-xs text-slate-500" data-testid="one-language">{{ (language === 'fr' ? 'No French text yet: people who read in French see the English text.' : 'No English text yet: people who read in English see the French text.') | t }}</p>
      }

      @if (section().kind !== 'people') {
        <h4 class="m-0 text-sm font-bold">{{ 'Photos' | t }}</h4>
        <p class="mb-2 mt-0.5 text-xs text-slate-500">{{ 'Only staff see them. Ask the people in the photo first, and add no photo in which a pupil can be recognized.' | t }}</p>
        <app-about-photos-field [organizationId]="organizationId()" [sectionId]="section().id" [language]="language()" [photos]="content().photos" (photosChange)="change({ photos: $event })" (sending)="sending($event)" />
      }

      @if (error()) { <p class="error mt-3" role="alert" data-testid="section-error">{{ error() }}</p> }
      <div class="sticky bottom-0 -mx-3 mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 bg-white px-3 py-3 sm:-mx-5 sm:px-5 max-sm:bottom-14">
        <button type="button" class="btn btn-main" [disabled]="busy() || onTheWay() || !canPublish()" (click)="save(true)" data-testid="section-publish">{{ 'Publish' | t }}</button>
        <button type="button" class="btn" [disabled]="busy() || onTheWay() || !changed()" (click)="save(false)" data-testid="section-save">{{ 'Save as draft' | t }}</button>
        <span class="text-xs text-slate-500" aria-live="polite">{{ (busy() ? 'Saving…' : onTheWay() ? 'Sending the photo…' : changed() ? 'Not saved yet' : saved() ? 'Saved' : '') | t }}</span>
      </div>
      <p class="mb-0 mt-1 text-xs text-slate-500">{{ (section().audience === 'editors' ? 'This section is for the editors only: publishing does not show it to staff.' : 'Staff see it when you publish. A draft is seen by the editors only.') | t }}</p>

      @if (section().rules && section().version > 0) {
        <div class="mt-5 border-t border-slate-100 pt-4">
          <button type="button" class="btn btn-small" (click)="showVersions()" [attr.aria-expanded]="versions() !== null" data-testid="section-versions"><mat-icon aria-hidden="true">history</mat-icon>{{ 'Published versions' | t }} ({{ section().version }})</button>
          @for (item of versions() ?? []; track item.version) {
            <details class="mt-2 rounded-xl border border-slate-200 p-3" data-testid="section-version">
              <summary class="cursor-pointer text-sm font-semibold">{{ 'Version {number}, in force since {date}' | t: { number: item.version, date: (item.publishedAt | date: 'longDate') ?? '' } }} <span class="font-normal text-slate-500" translate="no">· {{ item.publishedByName }}</span></summary>
              <app-about-content class="mt-3" [organizationId]="organizationId()" [kind]="section().kind" [rules]="true" [content]="item.content" />
            </details>
          }
        </div>
      }
    </section>
  `,
  styles: [FIELD_STYLES, ':host { display: block; }'],
})
export class AboutSectionEditorComponent {
  readonly organizationId = input.required<string>();
  readonly section = input.required<Section>();
  readonly pageChange = output<EditorPage>();
  readonly done = output<void>();

  private readonly about = inject(AboutService);
  private readonly i18n = inject(I18nService);
  protected readonly limits = LIMITS;
  protected readonly example = EXAMPLE_RULES;
  protected readonly textLabel = KIND_LABELS.text;
  protected readonly languages = [{ key: 'fr', label: 'Français' }, { key: 'en', label: 'English' }] as const;
  protected readonly language = signal<Language>(this.i18n.language() === 'fr' ? 'fr' : 'en');
  protected readonly content = signal<Content>({ title: { en: '', fr: '' }, text: { en: '', fr: '' }, photos: [], people: [] });
  protected readonly busy = signal(false);
  protected readonly saved = signal(false);
  protected readonly error = signal('');
  protected readonly versions = signal<Version[] | null>(null);
  private readonly photosSending = signal(0);
  protected readonly onTheWay = computed(() => this.photosSending() > 0);
  protected readonly hint = computed(() => hintOf(this.section()));
  protected readonly changed = computed(() => !same(this.content(), this.section().draft));
  protected readonly canPublish = computed(() => this.changed() || !this.section().published || !same(this.section().draft, this.section().published));
  /** The language without a text, when the other has one. */
  protected readonly missing = computed<Language | null>(() => {
    const { text } = this.content();
    return text.fr && !text.en ? 'en' : text.en && !text.fr ? 'fr' : null;
  });
  private shown = '';

  constructor() {
    effect(() => {
      const section = this.section();
      untracked(() => {
        if (section.id === this.shown) return;
        this.shown = section.id;
        this.content.set(section.draft);
        // Somebody wrote it in the other language only: open it there.
        const language = this.language();
        if (!section.draft.text[language] && section.draft.text[other(language)]) this.language.set(other(language));
      });
    });
  }

  protected value(event: Event): string {
    return (event.target as HTMLTextAreaElement).value;
  }
  protected change(change: Partial<Content>): void {
    this.content.update((content) => ({ ...content, ...change }));
  }
  protected title(event: Event): void {
    this.change({ title: { ...this.content().title, [this.language()]: this.value(event) } });
  }
  protected text(words: string): void {
    this.change({ text: { ...this.content().text, [this.language()]: words } });
  }
  protected sending(on: boolean): void {
    this.photosSending.set(on ? 1 : 0);
  }

  protected async save(publish: boolean): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    const sent = this.content();
    try {
      const page = await this.about.call<EditorPage>(this.organizationId(), 'saveSection', { sectionId: this.section().id, revision: this.section().revision, content: sent, publish });
      const section = page.sections.find((item) => item.id === this.section().id);
      // The server trims texts: show what it kept, unless the person typed on.
      if (section && this.content() === sent) this.content.set(section.draft);
      this.versions.set(null);
      this.saved.set(true);
      this.pageChange.emit(page);
    } catch (error) {
      this.error.set(this.about.explain(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected async showVersions(): Promise<void> {
    if (this.versions()) {
      this.versions.set(null);
      return;
    }
    try {
      this.versions.set((await this.about.call<{ versions: Version[] }>(this.organizationId(), 'versions', { sectionId: this.section().id })).versions);
    } catch (error) {
      this.error.set(this.about.explain(error));
    }
  }

  protected leave(): void {
    if (this.canLeave()) this.done.emit();
  }
  /** Used by the route's canDeactivate too. */
  canLeave(): boolean {
    return (!this.changed() && !this.onTheWay()) || confirm(this.i18n.t('“{name}” is not saved. Leave without saving it?', { name: inLanguage(this.section().draft.title, this.language()) }));
  }
  @HostListener('window:beforeunload', ['$event'])
  protected warn(event: BeforeUnloadEvent): void {
    if (this.changed() || this.onTheWay()) event.preventDefault();
  }
}
