/* eslint-disable max-len */
/**
 * Rules of the demo space (ZEB-PLT-ARC-011): an organization's own demo
 * organization with invented data. Pure functions, no database.
 *
 * A demo's id is "demo_" and the id of the real organization. Real ids start
 * with "org_" (organization-provisioning.ts), so the id alone says whether
 * something belongs to a demo, without a read.
 */
export const DEMO_PREFIX = "demo_";
/** Switched off after this many days without a visit, after a notice. */
export const DEMO_UNUSED_DAYS = 60;
/** The notice comes this many days before. */
export const DEMO_NOTICE_DAYS = 7;
/** Deleted this many days after it was switched off. */
export const DEMO_KEEP_DAYS = 30;
/** A filling that did not finish in this time stopped: it may start again. */
export const DEMO_FILL_MINUTES = 10;

const DAY = 86_400_000;

export const isDemoOrganization = (organizationId: unknown): boolean =>
  typeof organizationId === "string" && organizationId.startsWith(DEMO_PREFIX);

/** What a person reads when a demo would send something or ask Zebron for something (ZPLT-DEM-001). */
export const DEMO_NOTHING_SENT = "This is the demo: nothing is sent from here. Open your own organization to do this.";
export const DEMO_NOT_SENT = DEMO_NOTHING_SENT.replace(/\.$/, " (ZPLT-DEM-001).");

export const demoIdOf = (organizationId: string): string => `${DEMO_PREFIX}${organizationId}`;

/** The real organization of a demo, or "" when it is not one. */
export const realIdOf = (organizationId: string): string =>
  isDemoOrganization(organizationId) ? organizationId.slice(DEMO_PREFIX.length) : "";

/** Whether a link opens a page of a demo. */
export const isDemoLink = (link: unknown): boolean =>
  typeof link === "string" && link.includes(`/org/${DEMO_PREFIX}`);

export type DemoStatus = "none" | "filling" | "on" | "off" | "deleting";

/** The part of demoSpaces/{organizationId} these rules read; times in milliseconds since 1970. */
export interface DemoRecord {
  status?: unknown;
  busySince?: number;
  lastUsedAt?: number;
  offAt?: number;
  noticedAt?: number;
}

export const statusOf = (record: DemoRecord | undefined): DemoStatus =>
  (["filling", "on", "off", "deleting"] as const).find((status) => status === record?.status) ?? "none";

/** Somebody else is filling or deleting it right now. */
export function isBusy(record: DemoRecord | undefined, now: number): boolean {
  const status = statusOf(record);
  return (status === "filling" || status === "deleting") && now - (record?.busySince ?? 0) < DEMO_FILL_MINUTES * 60_000;
}

/** What the daily job does with a demo. `realActive`: the real organization is still active. */
export function dailyStep(record: DemoRecord, realActive: boolean, now: number): "delete" | "off" | "notice" | "" {
  const status = statusOf(record);
  if (status === "off") return now - (record.offAt ?? now) >= DEMO_KEEP_DAYS * DAY ? "delete" : "";
  if (status === "none" || isBusy(record, now)) return "";
  if (status === "deleting") return "delete";
  // A filling that stopped half way, or a real organization that is no longer active.
  if (status === "filling" || !realActive) return "off";
  const unused = (now - (record.lastUsedAt ?? now)) / DAY;
  if (unused >= DEMO_UNUSED_DAYS) return "off";
  return unused >= DEMO_UNUSED_DAYS - DEMO_NOTICE_DAYS && (record.noticedAt ?? 0) < (record.lastUsedAt ?? 0) ? "notice" : "";
}

const RANK: Record<string, number> = {org_member: 1, org_staff: 2, org_manager: 3, org_admin: 4, org_owner: 5};

/** Who may enter the demo: managers and above, and staff when the owner allows it. */
export const mayEnter = (role: unknown, active: unknown, allowStaff: boolean): boolean =>
  active === true && (RANK[String(role)] ?? 0) >= (allowStaff ? 2 : 3);
