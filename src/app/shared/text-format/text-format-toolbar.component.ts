import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TextEdit, toggleList, toggleMark } from './text-format';

/**
 * Bold, Italic, Underline, Crossed out and List buttons for a text box.
 * They put the marks of text-format.ts around the selected words.
 *
 *   <app-text-format-toolbar #tools [field]="box" />
 *   <textarea #box (keydown)="tools.shortcut($event)"></textarea>
 */
@Component({
  selector: 'app-text-format-toolbar',
  standalone: true,
  imports: [MatIconModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center gap-1" role="group" [attr.aria-label]="'Text formatting' | t" data-testid="format-toolbar">
      @for (tool of tools; track tool.label) {
        <!-- mousedown is stopped so the text box keeps its selection (and the phone its keyboard). -->
        <button
          type="button"
          class="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-[#E5F4F4] hover:text-[#087F80] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#087F80]"
          [attr.aria-label]="tool.label | t"
          [attr.title]="(tool.label | t) + (tool.key ? ' (Ctrl+' + tool.key.toUpperCase() + ')' : '')"
          (mousedown)="$event.preventDefault()"
          (click)="apply(tool.mark)"
        >
          <mat-icon class="!h-5 !w-5 !text-[20px] !leading-none" aria-hidden="true">{{ tool.icon }}</mat-icon>
        </button>
      }
    </div>
  `,
})
export class TextFormatToolbarComponent {
  readonly field = input.required<HTMLTextAreaElement>();

  /** `mark` null makes a list. */
  protected readonly tools: readonly { label: string; icon: string; mark: string | null; key?: string }[] = [
    { label: 'Bold', icon: 'format_bold', mark: '*', key: 'b' },
    { label: 'Italic', icon: 'format_italic', mark: '_', key: 'i' },
    { label: 'Underline', icon: 'format_underlined', mark: '++', key: 'u' },
    { label: 'Crossed out', icon: 'strikethrough_s', mark: '~' },
    { label: 'List', icon: 'format_list_bulleted', mark: null },
  ];

  /** Ctrl (or Cmd) with B, I or U. */
  shortcut(event: KeyboardEvent): void {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
    const tool = this.tools.find((item) => item.key === event.key.toLowerCase());
    if (!tool) return;
    event.preventDefault();
    this.apply(tool.mark);
  }

  protected apply(mark: string | null): void {
    const field = this.field();
    const { value, selectionStart: start, selectionEnd: end } = field;
    const edit: TextEdit = mark ? toggleMark(value, start, end, mark) : toggleList(value, start, end);
    if (field.maxLength >= 0 && edit.text.length > field.maxLength) return;
    const scroll = field.scrollTop;
    field.value = edit.text;
    field.dispatchEvent(new Event('input', { bubbles: true })); // updates ngModel
    field.focus();
    field.setSelectionRange(edit.start, edit.end);
    field.scrollTop = scroll;
  }
}
