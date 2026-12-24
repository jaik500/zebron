import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

type Value = { en: string; fr: string } | { en: string[]; fr: string[] };

/** One text, or one list of lines, typed in English and in French side by side. */
@Component({
  selector: 'app-local-text-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset class="min-w-0">
      <legend class="text-sm font-semibold text-gray-800">{{ label() }}</legend>
      @if (hint()) {
        <p class="text-xs text-gray-500">{{ hint() }}</p>
      }
      <div class="mt-1 grid gap-2 sm:grid-cols-2">
        @for (language of languages; track language.key) {
          <label class="block min-w-0 text-xs text-gray-600">
            {{ language.name }}
            @if (rows() > 1) {
              <textarea class="mt-0.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900" [rows]="rows()" [attr.lang]="language.key" [value]="text()[language.key]" (input)="edit(language.key, $event)"></textarea>
            } @else {
              <input class="mt-0.5 h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900" [attr.lang]="language.key" [value]="text()[language.key]" (input)="edit(language.key, $event)" />
            }
          </label>
        }
      </div>
    </fieldset>
  `,
})
export class LocalTextFieldComponent {
  readonly label = input.required<string>();
  readonly hint = input('');
  readonly value = input.required<Value>();
  readonly rows = input(1);
  readonly changed = output<{ language: 'en' | 'fr'; text: string }>();

  protected readonly languages = [
    { key: 'en', name: 'English' },
    { key: 'fr', name: 'French' },
  ] as const;

  protected readonly text = computed(() => {
    const { en, fr } = this.value();
    const plain = (part: string | string[]) => (Array.isArray(part) ? part.join('\n') : part);
    return { en: plain(en), fr: plain(fr) };
  });

  protected edit(language: 'en' | 'fr', event: Event): void {
    this.changed.emit({ language, text: (event.target as HTMLInputElement | HTMLTextAreaElement).value });
  }
}
