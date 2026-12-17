/* eslint-disable max-len */
/**
 * Pure rules for translating Messages (chat-translation.ts), kept apart so
 * they can be unit tested without Firebase.
 */

export const TRANSLATION_LANGUAGES = ["en", "fr"] as const;
export type TranslationLanguage = (typeof TRANSLATION_LANGUAGES)[number];

/**
 * Google gives 500,000 characters a month free, counted per billing
 * account: production and staging share it. Together these stay below it,
 * so translation never costs money.
 */
export const PRODUCTION_MONTHLY_CHARACTERS = 460_000;
export const OTHER_MONTHLY_CHARACTERS = 20_000;

/** What one person may have translated in a day, so nobody uses up the month. */
export const DAILY_CHARACTERS_PER_PERSON = 10_000;

export const QUOTA_MONTH_MESSAGE = "Translation has reached its limit for this month. It is back next month.";
export const QUOTA_DAY_MESSAGE = "You have reached today's translation limit. Try again tomorrow.";
export const UNAVAILABLE_MESSAGE = "Translation is not available right now. Please try again later.";

/** A language we translate into, or null. */
export function targetLanguage(value: unknown): TranslationLanguage | null {
  return TRANSLATION_LANGUAGES.find((language) => language === value) ?? null;
}

/** "fr-CA" and "FR" are both "fr". */
export function baseLanguage(value: unknown): string {
  return typeof value === "string" ? value.trim().split(/[-_]/)[0].toLowerCase() : "";
}

/** Characters as Google counts them (an emoji is one), spaces included. */
export function countCharacters(text: string): number {
  return Array.from(text).length;
}

/** Whether anything is left to translate once links and email addresses are removed. */
export function hasWords(text: string): boolean {
  return /\p{L}{2,}/u.test(text.replace(/\S+@\S+|https?:\/\/\S+|www\.\S+/gi, " "));
}

/** Google's free allowance starts again at midnight Pacific time on the 1st: "2026-12-16". */
export function quotaDay(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit"}).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** The message to show when this text would go over a limit, or null when it fits. */
export function overLimit(characters: number, usedThisMonth: number, usedToday: number, monthlyLimit: number): string | null {
  if (usedThisMonth + characters > monthlyLimit) return QUOTA_MONTH_MESSAGE;
  if (usedToday + characters > DAILY_CHARACTERS_PER_PERSON) return QUOTA_DAY_MESSAGE;
  return null;
}
