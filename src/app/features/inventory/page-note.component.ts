import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../core/i18n/translate.pipe';

/**
 * A heading with its explanation. On a phone the explanation is hidden until
 * the info button beside the heading is pressed; on wider screens it always shows.
 */
@Component({
  selector: 'app-page-note',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, TranslatePipe],
  template: `
    <div class="flex items-center gap-1">
      <h2 class="m-0 font-semibold text-navy" [class.text-lg]="!small()" [class.text-sm]="small()">{{ heading() | t }}</h2>
      <button type="button" class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-brand hover:bg-brand-faint sm:hidden" (click)="open.set(!open())" [attr.aria-expanded]="open()" [attr.aria-controls]="noteId()" [attr.aria-label]="(open() ? 'Show less' : 'Learn more') | t" data-testid="note-toggle"><mat-icon aria-hidden="true">info</mat-icon></button>
    </div>
    <p [id]="noteId()" class="m-0 mt-1 text-sm text-slate-600" [class.max-sm:hidden]="!open()" data-testid="note-text">{{ note() | t }}</p>
  `,
})
export class PageNoteComponent {
  /** English texts; translated here. */
  readonly heading = input.required<string>();
  readonly note = input.required<string>();
  /** Unique on the page: ties the button to its text. */
  readonly noteId = input.required<string>();
  /** A heading inside a card. */
  readonly small = input(false);
  protected readonly open = signal(false);
}
