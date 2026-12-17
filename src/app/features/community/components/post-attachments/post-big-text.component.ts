import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { FormattedTextComponent } from '../../../../shared/text-format/formatted-text.component';
import { bigTextBackground } from './big-text-art';
import { bigTextFontSize, bigTextStyle } from './big-text-styles';

/**
 * Big text: a short post shown as large white text on a coloured card or an
 * occasion card (Christmas, Birthday...), like "Thanks!" or
 * "Congratulations, team!". The text stays plain text on the post
 * (searchable, read by screen readers, editable); only the look changes.
 * Stored as communityPosts.textStyle (a key of big-text-styles.ts). A key this
 * version does not know shows as normal text.
 *
 *   <app-post-big-text [text]="post.content" [styleKey]="post.textStyle" />
 */

@Component({
  selector: 'app-post-big-text',
  standalone: true,
  imports: [FormattedTextComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (style(); as chosen) {
      <!-- Occasion cards: 48 px above and below the text, clear of the drawings (40 px). -->
      <div
        class="flex min-h-[200px] items-center justify-center rounded-2xl px-6 text-center sm:min-h-[240px]"
        [class]="chosen.occasion ? 'py-12' : 'py-8'"
        [style.background]="background()"
        [attr.data-style]="chosen.key"
        style="container-type: inline-size"
      >
        <div class="max-w-full break-words font-bold leading-tight text-white" [style.font-size]="fontSize()">
          @if (formatted()) {
            <app-formatted-text [text]="text().trim()" [underline]="true" [onColour]="true" />
          } @else {
            <p class="whitespace-pre-line">{{ text().trim() }}</p>
          }
        </div>
      </div>
    }
  `,
})
export class PostBigTextComponent {
  readonly text = input.required<string>();
  readonly styleKey = input<string | null | undefined>(null);
  /** The post's text uses formatting marks (communityPosts.formatted). */
  readonly formatted = input<boolean | undefined>(false);

  protected readonly style = computed(() => bigTextStyle(this.styleKey(), this.text()));
  protected readonly background = computed(() => {
    const style = this.style();
    return style && bigTextBackground(style.key, style.background);
  });
  protected readonly fontSize = computed(() => bigTextFontSize(this.text()));
}
