import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { I18nService } from '../../core/i18n/i18n.service';
import { renderKnowledgeContent } from '../partner/knowledge/knowledge-content.util';
import { AboutPhotoComponent } from './about-photo.component';
import { Content, Kind, Language, Names, byDepartment, inLanguage, initials, languageOf, pointsText } from './about-model';

/** What one section shows: its text, its people and its photos. */
@Component({
  selector: 'app-about-content',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AboutPhotoComponent],
  template: `
    @if (text(); as words) {
      @if (kind() === 'poem') {
        <p class="m-0 whitespace-pre-line text-center text-base italic leading-7 text-slate-800" [attr.lang]="language(content().text)">{{ words }}</p>
      } @else {
        <div class="about-text text-[15px] leading-7 text-slate-800" [attr.lang]="language(content().text)" [innerHTML]="html()"></div>
      }
    }
    @for (group of groups(); track group.name) {
      @if (group.name) { <h4 class="mb-2 mt-4 text-sm font-bold text-navy first:mt-0">{{ group.name }}</h4> }
      <ul class="m-0 grid list-none gap-2 p-0 sm:grid-cols-2 lg:grid-cols-3">
        @for (person of group.people; track person.id) {
          <li class="flex items-start gap-3 rounded-xl border border-slate-200 p-3 break-inside-avoid" data-testid="about-person">
            @if (person.photo; as photo) {
              <app-about-photo class="h-14 w-14 shrink-0 rounded-full" [organizationId]="organizationId()" [photo]="photo" [label]="person.name" />
            } @else {
              <span class="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-teal-50 text-base font-bold text-brand" aria-hidden="true">{{ letters(person.name) }}</span>
            }
            <div class="min-w-0 flex-1 text-sm">
              <p class="m-0 font-bold text-slate-900" translate="no">{{ person.name }}</p>
              @if (say(person.job); as job) { <p class="m-0 text-slate-700">{{ job }}</p> }
              @if (say(person.subjects); as subjects) { <p class="m-0 text-slate-500">{{ subjects }}</p> }
              @if (say(person.duties); as duties) { <p class="m-0 mt-1 whitespace-pre-line text-slate-600">{{ duties }}</p> }
            </div>
          </li>
        }
      </ul>
    }
    @if (content().photos.length) {
      <div class="grid gap-3" [class]="content().photos.length > 1 ? 'grid-cols-2 lg:grid-cols-3' : ''" [class.mt-3]="text() || groups().length">
        @for (photo of content().photos; track photo.file) {
          <figure class="m-0 break-inside-avoid" [class.max-w-xl]="content().photos.length === 1" data-testid="about-photo">
            <app-about-photo class="rounded-xl" [organizationId]="organizationId()" [photo]="photo"
              [style.aspect-ratio]="content().photos.length > 1 ? '4 / 3' : (photo.width || 4) + ' / ' + (photo.height || 3)" />
            @if (say(photo.caption); as caption) { <figcaption class="mt-1 text-xs text-slate-500">{{ caption }}</figcaption> }
          </figure>
        }
      </div>
    }
  `,
  styles: `
    :host { display: block; }
    .about-text ::ng-deep { overflow-wrap: anywhere; }
    .about-text ::ng-deep :is(h2, h3, h4) { font-size: 1rem; font-weight: 700; margin: 0.9rem 0 0.3rem; }
    .about-text ::ng-deep p { margin: 0 0 0.7rem; }
    .about-text ::ng-deep ul { list-style: disc; margin: 0 0 0.7rem 1.3rem; padding: 0; }
    .about-text ::ng-deep ol { list-style: decimal; margin: 0 0 0.7rem 1.6rem; padding: 0; }
    .about-text ::ng-deep a { color: var(--text-color-brand, #007979); text-decoration: underline; }
    .about-text ::ng-deep blockquote { border-left: 4px solid var(--border-color-brand, #007979); padding: 0.3rem 0.9rem; margin: 0.7rem 0; }
    .about-text ::ng-deep img { max-width: 100%; border-radius: 8px; }
    .about-text ::ng-deep > *:first-child { margin-top: 0; }
    .about-text ::ng-deep > *:last-child { margin-bottom: 0; }
  `,
})
export class AboutContentComponent {
  readonly organizationId = input.required<string>();
  readonly kind = input.required<Kind>();
  readonly rules = input(false);
  readonly content = input.required<Content>();

  private readonly i18n = inject(I18nService);
  private readonly reader = computed(() => this.i18n.language() as Language);
  protected readonly letters = initials;
  protected readonly text = computed(() => inLanguage(this.content().text, this.reader()));
  protected readonly html = computed(() => renderKnowledgeContent(this.kind() === 'list' ? pointsText(this.text(), this.rules()) : this.text()));
  protected readonly groups = computed(() => byDepartment(this.content().people, this.reader()));

  protected say(names: Names): string {
    return inLanguage(names, this.reader());
  }
  protected language(names: Names): string {
    return languageOf(names, this.reader());
  }
}
