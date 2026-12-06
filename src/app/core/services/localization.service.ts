import {
  DOCUMENT,
} from '@angular/common';

import {
  computed,
  inject,
  Injectable,
  signal,
} from '@angular/core';

import { SUPPORTED_LANGUAGES } from '../config/supported-languages';
import { SupportedLanguage } from '../models/supported-language.model';

const DEFAULT_LANGUAGE = 'en-US';

/** Set when the person picks a language in a language menu (not by detection). */
const LANGUAGE_CHOSEN_KEY = 'zebron.languageChosen';

@Injectable({
  providedIn: 'root',
})
export class LocalizationService {
  private readonly document = inject(DOCUMENT);

  private readonly languageState = signal<string>(
    DEFAULT_LANGUAGE,
  );

  /**
   * Currently selected language.
   */
  readonly language = this.languageState.asReadonly();

  /**
   * Complete language catalog.
   */
  readonly languages = computed(() =>
    SUPPORTED_LANGUAGES,
  );

  /**
   * Languages currently enabled by Zebron.
   */
  readonly enabledLanguages = computed(() =>
    SUPPORTED_LANGUAGES.filter(
      (language) => language.enabled,
    ),
  );

  /**
   * Currently selected language definition.
   */
  readonly currentLanguage = computed(() =>
    SUPPORTED_LANGUAGES.find(
      (language) =>
        language.code === this.languageState(),
    ) ?? SUPPORTED_LANGUAGES[0],
  );

  /**
   * Initialize the user's language.
   *
   * Priority:
   * 1. Saved Zebron preference
   * 2. Browser language
   * 3. Zebron default language
   */
  initialize(): void {
    const savedLanguage =
      this.getSavedLanguage();

    if (
      savedLanguage &&
      this.isLanguageEnabled(savedLanguage)
    ) {
      this.setLanguage(savedLanguage);
      return;
    }

    const browserLanguage =
      this.getBrowserLanguage();

    if (
      browserLanguage &&
      this.isLanguageEnabled(browserLanguage)
    ) {
      this.setLanguage(browserLanguage);
      return;
    }

    this.setLanguage(DEFAULT_LANGUAGE);
  }

  /**
   * Change the current language.
   */
  setLanguage(languageCode: string): void {
    const language =
      SUPPORTED_LANGUAGES.find(
        (item) => item.code === languageCode,
      );

    if (!language || !language.enabled) {
      return;
    }

    this.languageState.set(language.code);

    this.saveLanguage(language.code);

    this.applyDocumentLanguage(language);
  }

  /**
   * The person picked a language themselves (language menus): used now and
   * remembered as their choice, so pages that start in another language
   * (the Cameroon home page starts in French) leave it alone.
   */
  chooseLanguage(languageCode: string): void {
    if (!this.isLanguageEnabled(languageCode)) return;
    this.setLanguage(languageCode);
    try {
      localStorage.setItem(LANGUAGE_CHOSEN_KEY, '1');
    } catch {
      // Ignore storage failures.
    }
  }

  /** true when the person picked a language in a language menu on this device. */
  isLanguageChosen(): boolean {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(LANGUAGE_CHOSEN_KEY) === '1';
    } catch {
      return false;
    }
  }

  /**
   * A page that has its own language (the Cameroon home page: French) uses
   * it for this visit, unless the person chose a language themselves.
   * Nothing is saved: the next visit starts as usual.
   */
  useLanguageForVisit(languageCode: string): void {
    if (this.isLanguageChosen()) return;
    const language = SUPPORTED_LANGUAGES.find((item) => item.code === languageCode);
    if (!language || !language.enabled || this.languageState() === language.code) return;
    this.languageState.set(language.code);
    this.applyDocumentLanguage(language);
  }

  /**
   * Check whether a language is enabled.
   */
  isLanguageEnabled(languageCode: string): boolean {
    return SUPPORTED_LANGUAGES.some(
      (language) =>
        language.code === languageCode &&
        language.enabled,
    );
  }

  /**
   * Get a language by code.
   */
  getLanguage(
    languageCode: string,
  ): SupportedLanguage | undefined {
    return SUPPORTED_LANGUAGES.find(
      (language) =>
        language.code === languageCode,
    );
  }

  private getSavedLanguage(): string | null {
    try {
      return localStorage.getItem(
        'zebron.language',
      );
    } catch {
      return null;
    }
  }

  private saveLanguage(
    languageCode: string,
  ): void {
    try {
      localStorage.setItem(
        'zebron.language',
        languageCode,
      );
    } catch {
      // Ignore storage failures.
    }
  }

  private getBrowserLanguage(): string | null {
    if (
      typeof navigator === 'undefined'
    ) {
      return null;
    }

    const browserLanguage =
      navigator.language;

    if (
      this.isLanguageEnabled(browserLanguage)
    ) {
      return browserLanguage;
    }

    const baseLanguage =
      browserLanguage.split('-')[0];

    const match =
      SUPPORTED_LANGUAGES.find(
        (language) =>
          language.code.split('-')[0] ===
            baseLanguage &&
          language.enabled,
      );

    return match?.code ?? null;
  }

  private applyDocumentLanguage(
    language: SupportedLanguage,
  ): void {
    this.document.documentElement.lang =
      language.code;

    this.document.documentElement.dir =
      language.direction;
  }
}