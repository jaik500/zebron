import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { FormattedTextComponent } from '../../../../shared/text-format/formatted-text.component';
import { usesPostFormatting } from '../../post-text';
import { BIG_TEXT_MAX_LENGTH, BIG_TEXT_STYLES, fitsBigText } from './big-text-styles';
import { PostBigTextComponent } from './post-big-text.component';

/**
 * How a post will look, in Create a post and Edit post: the Big text
 * switch, its colours and occasions (only while it is on), and a preview
 * when the text is big or uses formatting.
 */
@Component({
  selector: 'app-post-look',
  standalone: true,
  imports: [MatIconModule, TranslatePipe, FormattedTextComponent, PostBigTextComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-2">
      <div class="flex flex-wrap items-center gap-2">
        <span class="mr-1 text-xs font-semibold text-slate-600">{{ 'Big text' | t }}</span>

        <button
          type="button"
          role="switch"
          [attr.aria-label]="'Big text' | t"
          data-testid="big-text-switch"
          class="flex h-7 min-w-14 items-center justify-center gap-1 rounded-full border px-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60"
          [class]="on() ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white text-slate-600'"
          [attr.aria-checked]="on()"
          [disabled]="!styleKey() && !fits()"
          (click)="toggle()"
        >
          @if (on()) {
            <mat-icon class="!h-4 !w-4 !text-[16px] !leading-none" aria-hidden="true">check</mat-icon>
          }
          {{ (on() ? 'On' : 'Off') | t }}
        </button>

        @if (!fits()) {
          <span class="text-xs text-slate-500">
            {{ 'For short posts: up to {0} characters, no photos.' | t: [max] }}
          </span>
        }
      </div>

      @if (on()) {
        <!-- Only while Big text is on, so the form stays short. -->
        <div class="flex flex-wrap items-center gap-2" role="group" [attr.aria-label]="'Colours' | t">
          <span class="w-20 shrink-0 text-xs text-slate-600">{{ 'Colours' | t }}</span>
          @for (style of colours; track style.key) {
            <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-full text-white ring-offset-2 transition"
              [class.ring-2]="styleKey() === style.key"
              [class.ring-brand]="styleKey() === style.key"
              [style.background]="style.background"
              [attr.aria-label]="'Big text, {0}' | t: [(style.label | t)]"
              [attr.aria-pressed]="styleKey() === style.key"
              [attr.title]="style.label"
              (click)="styleKey.set(style.key)"
            >
              @if (styleKey() === style.key) {
                <mat-icon class="!h-4 !w-4 !text-[16px] !leading-none" aria-hidden="true">check</mat-icon>
              }
            </button>
          }
        </div>

        <div class="flex flex-wrap items-center gap-2" role="group" [attr.aria-label]="'Occasions' | t" data-testid="big-text-occasions">
          <span class="w-20 shrink-0 text-xs text-slate-600">{{ 'Occasions' | t }}</span>
          @for (style of occasions; track style.key) {
            <button
              type="button"
              class="flex h-7 items-center gap-1 rounded-full px-3 text-xs font-semibold text-white ring-offset-2 transition"
              [class.ring-2]="styleKey() === style.key"
              [class.ring-brand]="styleKey() === style.key"
              [style.background]="style.background"
              [attr.aria-pressed]="styleKey() === style.key"
              (click)="styleKey.set(style.key)"
            >
              @if (styleKey() === style.key) {
                <mat-icon class="!h-4 !w-4 !text-[16px] !leading-none" aria-hidden="true">check</mat-icon>
              }
              {{ style.label | t }}
            </button>
          }
        </div>

        <app-post-big-text [text]="text()" [styleKey]="styleKey()" [formatted]="formatted()" />
      } @else {
        @if (styleKey()) {
          <p class="text-xs text-amber-800" role="status">
            {{ 'This post is too long for big text{0}, so it will show as normal text.' | t: [((hasPhotos() ? ' or has photos' : '') | t)] }}
          </p>
        }
        @if (formatted()) {
          <div class="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2" data-testid="format-preview">
            <p class="mb-1 text-xs font-semibold text-slate-600">{{ 'Preview' | t }}</p>
            <div class="max-h-40 overflow-y-auto text-sm leading-6 text-slate-600">
              <app-formatted-text [text]="text()" [underline]="true" />
            </div>
          </div>
        }
      }
    </div>
  `,
})
export class PostLookComponent {
  readonly text = input.required<string>();
  readonly hasPhotos = input(false);
  /** Big text style key (BIG_TEXT_STYLES), or null for normal text. */
  readonly styleKey = model<string | null>(null);

  protected readonly colours = BIG_TEXT_STYLES.filter((style) => !style.occasion);
  protected readonly occasions = BIG_TEXT_STYLES.filter((style) => style.occasion);
  protected readonly max = BIG_TEXT_MAX_LENGTH;

  protected readonly fits = computed(() => fitsBigText(this.text(), this.hasPhotos()));
  /** The post will show as big text: a look is chosen and the text fits. */
  protected readonly on = computed(() => !!this.styleKey() && this.fits());
  protected readonly formatted = computed(() => usesPostFormatting(this.text()));

  /** On starts with the first colour. */
  protected toggle(): void {
    this.styleKey.set(this.styleKey() ? null : this.colours[0].key);
  }
}
