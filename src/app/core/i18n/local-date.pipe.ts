import { formatDate, registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { Pipe, PipeTransform, inject } from '@angular/core';

import { I18nService } from './i18n.service';

registerLocaleData(localeFr);

/** A date in the reader's language: "Dec 24, 2026" or "24 déc. 2026". Nothing for an empty or wrong date. */
export function localDate(value: Date | string | number | null | undefined, format: string, language: string): string | null {
  if (value === null || value === undefined || value === '' || value !== value) return null;
  return formatDate(value, format, language === 'fr' ? 'fr' : 'en-US');
}

/**
 * {{ item.at | date: 'medium' }}, used in place of Angular's DatePipe, which
 * always writes dates in English. Impure like the t pipe, so dates follow the
 * language at once; the last answer is kept.
 */
@Pipe({ name: 'date', standalone: true, pure: false })
export class LocalDatePipe implements PipeTransform {
  private readonly i18n = inject(I18nService);
  private last: { value: unknown; format: string; language: string; text: string | null } | null = null;

  transform(value: Date | string | number | null | undefined, format = 'mediumDate'): string | null {
    const language = this.i18n.language();
    if (!this.last || this.last.value !== value || this.last.format !== format || this.last.language !== language) {
      this.last = { value, format, language, text: localDate(value, format, language) };
    }
    return this.last.text;
  }
}
