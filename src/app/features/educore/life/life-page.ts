import { Directive, inject, signal } from '@angular/core';

import { I18nService } from '../../../core/i18n/i18n.service';
import type { TwoNames } from '../educore-model';
import { EducoreService } from '../educore.service';

/** What the pages with lists and forms share: loading, saving one thing at a time, and their messages. */
@Directive()
export abstract class LifePage {
  protected readonly educore = inject(EducoreService);
  protected readonly i18n = inject(I18nService);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly done = signal('');

  protected async load(read: () => Promise<void>): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      await read();
    } catch (error) {
      this.error.set(this.educore.explain(error));
    } finally {
      this.loading.set(false);
    }
  }
  /** Saves, then reads what changed again. */
  protected async run(work: () => Promise<string | void>): Promise<boolean> {
    if (this.busy()) return false;
    this.busy.set(true);
    this.error.set('');
    this.done.set('');
    try {
      const text = await work();
      if (text) this.done.set(this.i18n.t(text));
      return true;
    } catch (error) {
      this.error.set(this.educore.explain(error));
      return false;
    } finally {
      this.busy.set(false);
    }
  }
  protected sure(question: string, params?: Record<string, string | number>): boolean {
    return confirm(this.i18n.t(question, params));
  }
  /** The person's language, else the other one. */
  protected either(text: TwoNames | null | undefined): string {
    return text ? this.educore.name(text) || text.en || text.fr : '';
  }
  protected days(item: { from: string; to: string }): string {
    const day = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString(this.i18n.language() === 'fr' ? 'fr-FR' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return item.to && item.to !== item.from ? this.i18n.t('{from} to {to}', { from: day(item.from), to: day(item.to) }) : day(item.from);
  }
  protected toggle(list: string[], value: string, on: boolean): string[] {
    return on ? [...new Set([...list, value])] : list.filter((item) => item !== value);
  }
  protected top(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
