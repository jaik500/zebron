/**
 * Pure checks for functions/src/policies.ts
 * (tested in tests/unit/policies.test.ts).
 */

/** The same ids as src/app/core/policies/policies.ts. */
export const POLICY_IDS = ["terms", "privacy", "rondconnect-standards"];

/** Policies whose page is published; others cannot be published yet. */
export const PUBLISHED_POLICY_IDS = [
  "terms", "privacy", "rondconnect-standards",
];

/** Accepting it for the first time confirms the minimum age. */
export const CONFIRMS_AGE = "terms";

const VERSION = /^\d{1,3}\.\d{1,3}$/;

/**
 * Whether a value is a version such as 1.0 or 2.3.
 * @param {unknown} value The value.
 * @return {boolean} True for a version.
 */
export function isVersion(value: unknown): value is string {
  return typeof value === "string" && VERSION.test(value);
}

/**
 * Compares two versions.
 * @param {string} a A version.
 * @param {string} b Another version.
 * @return {number} Negative if a is older, 0 if equal, positive if newer.
 */
export function compareVersions(a: string, b: string): number {
  const [aMajor, aMinor] = a.split(".").map(Number);
  const [bMajor, bMinor] = b.split(".").map(Number);
  return aMajor - bMajor || aMinor - bMinor;
}

/**
 * A link to a page on Zebron ("/terms"), never another site.
 * @param {unknown} value The link.
 * @return {boolean} True for a page on this site.
 */
export function isSitePath(value: unknown): value is string {
  return typeof value === "string" && /^\/[^/\\]/.test(value) &&
    value.length <= 200;
}
