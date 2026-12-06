/**
 * Where an organization's data lives (docs/DATA-TENANCY-PLAN.md).
 *
 * - organizations/{id}.dataRegion: "us" or "africa" (the region serving
 *   Cameroon; its application databases are in europe-west9, Paris). Set
 *   once, from the country, when the organization is created (or on the
 *   first POS sync for older organizations); never changed afterwards:
 *   moving data is a planned migration done by Zebron.
 * - organizations/{id}.dataHome: { [application]: databaseId }, only for a
 *   dedicated database (a paid plan, later). Without it, an application
 *   uses its shared database.
 *
 * Pure functions: tested in tests/unit/organization-data-home.test.ts.
 */

export type DataRegion = "us" | "africa";

export const DATA_REGIONS: readonly DataRegion[] = ["us", "africa"];

/** The shared database of each application. */
export const SHARED_DATABASES = {pos: "zebron-pos"} as const;

export type DataApplication = keyof typeof SHARED_DATABASES;

/** The region for a country code: Cameroon → africa; anything else → us. */
export function dataRegionFor(country: unknown): DataRegion {
  return country === "CM" ? "africa" : "us";
}

/** The saved region, or null when it is missing or not a known one. */
export function savedDataRegion(value: unknown): DataRegion | null {
  return DATA_REGIONS.includes(value as DataRegion) ?
    value as DataRegion : null;
}

/**
 * A database id an application may use: its shared database, or a database
 * of its own family ("zebron-pos-…", lower case, digits and dashes).
 *
 * @param {DataApplication} application The application.
 * @param {unknown} databaseId The id to check.
 * @return {boolean} Whether the id is allowed.
 */
export function isApplicationDatabase(
  application: DataApplication,
  databaseId: unknown,
): boolean {
  const shared = SHARED_DATABASES[application];
  if (databaseId === shared) return true;
  return typeof databaseId === "string" && databaseId.length <= 63 &&
    databaseId.startsWith(`${shared}-`) &&
    /^[a-z][a-z0-9-]*[a-z0-9]$/.test(databaseId);
}

/**
 * The database holding an organization's data for an application: its
 * dedicated database when one is set and valid, else the shared one.
 *
 * @param {DataApplication} application The application.
 * @param {Record<string, unknown> | undefined} organization The
 *   organization document.
 * @return {string} The database id.
 */
export function applicationDatabaseFor(
  application: DataApplication,
  organization: Record<string, unknown> | undefined,
): string {
  const home = organization?.["dataHome"];
  const dedicated = home && typeof home === "object" ?
    (home as Record<string, unknown>)[application] : undefined;
  return isApplicationDatabase(application, dedicated) ?
    dedicated as string : SHARED_DATABASES[application];
}
