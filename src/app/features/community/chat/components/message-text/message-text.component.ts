import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { FormattedTextComponent } from '../../../../../shared/text-format/formatted-text.component';

/** A chat message's text, with links and simple formatting (shared/text-format). */
@Component({
  selector: 'app-message-text',
  standalone: true,
  imports: [FormattedTextComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block !text-[14px] !leading-5', 'data-testid': 'message-text' },
  template: `<app-formatted-text [text]="text()" [onColour]="mine()" />`,
})
export class MessageTextComponent {
  readonly text = input.required<string>();
  /** In the sender's own (teal) bubble. */
  readonly mine = input(false);
}
