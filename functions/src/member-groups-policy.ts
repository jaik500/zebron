/* eslint-disable max-len */
/**
 * Member-made Groups in RondConnect: the rules the callables in
 * member-groups.ts and communities.ts apply, kept free of Firebase so unit
 * tests cover them (tests/unit/member-groups-policy.test.ts).
 *
 * Groups live with the official communities in communities/{id} with
 * kind "group" (a missing kind means "community"), so posts, comments,
 * reactions, members, moderators, join requests and reports work the same.
 *
 * Owner's decisions (14 December 2026):
 * - visibility "public" (anyone sees posts, anyone joins) or "private"
 *   (anyone finds the group; only members see posts and the member list;
 *   people ask to join, or join at once with an invite);
 * - creators need a complete profile and must be 16 or older;
 * - 3 groups per member, 10 for verified members, and a platform
 *   administrator can set any member's own limit (groupLimits/{uid});
 * - groups go live at once; reports hide a group until Zebron reviews it.
 */

export const GROUP_KIND = "group";
export const GROUP_VISIBILITIES = ["public", "private"] as const;
export type GroupVisibility = typeof GROUP_VISIBILITIES[number];

export const DEFAULT_GROUP_LIMIT = 3;
export const VERIFIED_GROUP_LIMIT = 10;
/** The highest limit an administrator can set. */
export const MAX_CUSTOM_GROUP_LIMIT = 200;
export const MIN_GROUP_CREATOR_AGE = 16;
/** Connections invited in one call. */
export const MAX_INVITES_PER_CALL = 20;

export const GROUP_TEXT_LIMITS = {name: 80, description: 600, city: 60, rules: 3000};

/** Largest group photo the browser may send, after it shrinks it. */
export const MAX_GROUP_PHOTO_BYTES = 200 * 1024;

export interface GroupInput {
  name: string;
  description: string;
  country: string;
  city: string;
  rules: string;
}

const text = (value: unknown, max: number): string | null => {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length <= max ? trimmed : null;
};

/**
 * The group a form sent, cleaned; a message when something is wrong.
 * @param {unknown} raw What the browser sent.
 * @return {GroupInput | string} The fields, or what to fix.
 */
export function readGroupInput(raw: unknown): GroupInput | string {
  const data = (raw ?? {}) as Record<string, unknown>;
  const name = text(data.name, GROUP_TEXT_LIMITS.name);
  if (!name || name.length < 3) return "Give the group a name (3 to 80 characters).";
  const description = text(data.description, GROUP_TEXT_LIMITS.description);
  if (description === null) return "The description is too long.";
  const city = text(data.city, GROUP_TEXT_LIMITS.city);
  if (city === null) return "The city is too long.";
  const rules = text(data.rules, GROUP_TEXT_LIMITS.rules);
  if (rules === null) return "The rules are too long.";
  const country = text(data.country, 2);
  if (!country || !/^[A-Z]{2}$/.test(country)) return "Choose the group's country.";
  return {name, description, country, city, rules};
}

/**
 * The visibility a new group asks for.
 * @param {unknown} value From the form.
 * @return {GroupVisibility | null} null when it is neither.
 */
export function readGroupVisibility(value: unknown): GroupVisibility | null {
  return GROUP_VISIBILITIES.includes(value as GroupVisibility) ? value as GroupVisibility : null;
}

/**
 * The post scope (communityPosts.organizationId) of a private group's posts.
 * Rules and functions read it to let only the group's members see them.
 * @param {string} groupId The group.
 * @return {string} "group:<groupId>".
 */
export function groupScope(groupId: string): string {
  return `group:${groupId}`;
}

/**
 * The group a post scope names, or null for other scopes.
 * @param {unknown} scope A post's organizationId.
 * @return {string | null} The group id.
 */
export function groupIdFromScope(scope: unknown): string | null {
  const match = typeof scope === "string" ? /^group:([a-z0-9-]{1,64})$/.exec(scope) : null;
  return match ? match[1] : null;
}

/** What a creator's profile must have; the keys match the app's messages. */
export interface CreatorProfile {
  displayName?: unknown;
  photoUrl?: unknown;
  headline?: unknown;
  city?: unknown;
  country?: unknown;
}

const filled = (value: unknown): boolean => typeof value === "string" && value.trim().length > 0;

/**
 * The profile steps a member still has to do before creating a group:
 * name, photo, headline, city and country.
 * @param {CreatorProfile} profile From users/{uid} and communityProfiles/{uid}.
 * @return {string[]} Missing steps ("name", "photo", "headline", "location").
 */
export function missingProfileSteps(profile: CreatorProfile): string[] {
  const missing: string[] = [];
  if (!filled(profile.displayName)) missing.push("name");
  if (!filled(profile.photoUrl)) missing.push("photo");
  if (!filled(profile.headline)) missing.push("headline");
  if (!filled(profile.city) || !filled(profile.country)) missing.push("location");
  return missing;
}

/**
 * How many groups a member may create.
 * @param {{limit?: unknown, verified?: unknown}} settings groupLimits/{uid}.
 * @return {number} The custom limit, else 10 when verified, else 3.
 */
export function groupLimitFor(settings: {limit?: unknown; verified?: unknown} | undefined): number {
  const custom = settings?.limit;
  if (typeof custom === "number" && Number.isInteger(custom) && custom >= 0) {
    return Math.min(custom, MAX_CUSTOM_GROUP_LIMIT);
  }
  return settings?.verified === true ? VERIFIED_GROUP_LIMIT : DEFAULT_GROUP_LIMIT;
}

/**
 * A custom limit an administrator typed: a whole number from 0 to 200, or
 * null to go back to the default.
 * @param {unknown} value From Admin → Groups.
 * @return {number | null | undefined} undefined when it is not valid.
 */
export function readCustomLimit(value: unknown): number | null | undefined {
  if (value === null || value === "") return null;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > MAX_CUSTOM_GROUP_LIMIT) return undefined;
  return value;
}

/**
 * Whole years between a birth date and now.
 * @param {number} birthMs Birth date (UTC midnight) in ms.
 * @param {number} nowMs Now in ms.
 * @return {number} Age in years.
 */
export function ageInYears(birthMs: number, nowMs: number): number {
  const birth = new Date(birthMs);
  const now = new Date(nowMs);
  let age = now.getUTCFullYear() - birth.getUTCFullYear();
  if (now.getUTCMonth() < birth.getUTCMonth() ||
    (now.getUTCMonth() === birth.getUTCMonth() && now.getUTCDate() < birth.getUTCDate())) age--;
  return age;
}

/**
 * A date of birth typed once in the Create group form (YYYY-MM-DD).
 * @param {unknown} value From the form.
 * @param {number} nowMs Now in ms.
 * @return {number | string} The date in ms, or what to fix.
 */
export function readBirthDate(value: unknown, nowMs: number): number | string {
  const match = typeof value === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim()) : null;
  const birthMs = match ? Date.UTC(+match[1], +match[2] - 1, +match[3]) : NaN;
  if (!match || new Date(birthMs).getUTCDate() !== +match[3] || birthMs >= nowMs || ageInYears(birthMs, nowMs) > 110) {
    return "Enter your date of birth.";
  }
  return birthMs;
}

export type CreatorCheck =
  | {ok: true}
  | {ok: false; reason: "profile" | "birth-date" | "age" | "limit"; message: string};

/**
 * Whether a member may create a group now.
 * @param {object} input What the server knows about the member.
 * @return {CreatorCheck} ok, or why not.
 */
export function checkGroupCreator(input: {
  missing: string[];
  birthMs: number | null;
  nowMs: number;
  created: number;
  limit: number;
}): CreatorCheck {
  if (input.missing.length) {
    return {ok: false, reason: "profile", message: "Complete your profile first: your name, a photo, a headline, your city and country."};
  }
  if (input.birthMs === null) {
    return {ok: false, reason: "birth-date", message: "Enter your date of birth."};
  }
  if (ageInYears(input.birthMs, input.nowMs) < MIN_GROUP_CREATOR_AGE) {
    return {ok: false, reason: "age", message: `You must be at least ${MIN_GROUP_CREATOR_AGE} to create a group.`};
  }
  if (input.created >= input.limit) {
    return {ok: false, reason: "limit", message: `You have reached your limit of ${input.limit} groups.`};
  }
  return {ok: true};
}

export const GROUP_REPORT_REASONS = ["scam", "hate", "inappropriate", "minor-safety", "spam", "other"] as const;
export type GroupReportReason = typeof GROUP_REPORT_REASONS[number];

/** Open reports from different members that hide a group until review. */
export const AUTO_HIDE_GROUP_REPORTS = 3;

/**
 * Whether a new report hides the group until a platform administrator
 * reviews it: the third open report, or at once for a young person's safety.
 * @param {GroupReportReason} reason The new report's reason.
 * @param {number} openReports Open reports, this one included.
 * @return {boolean} True to hide it.
 */
export function hidesGroup(reason: GroupReportReason, openReports: number): boolean {
  return reason === "minor-safety" || openReports >= AUTO_HIDE_GROUP_REPORTS;
}

/**
 * Whether a group shows in lists and search (Suggested, search): open and
 * not hidden after reports.
 * @param {{active?: unknown, hidden?: unknown}} group The group document.
 * @return {boolean} True when listed.
 */
export function isListed(group: {active?: unknown; hidden?: unknown}): boolean {
  return group.active !== false && group.hidden !== true;
}

/** An invite code (letters and digits, 16 to 40). */
export function validInviteCode(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9]{16,40}$/.test(value);
}

/**
 * A group photo the browser sent as a data URL (already shrunk).
 * @param {unknown} value "data:image/jpeg;base64,...".
 * @return {{contentType: string, bytes: Buffer} | string} The photo, or what is wrong.
 */
export function readGroupPhoto(value: unknown): {contentType: string; bytes: Buffer} | string {
  const match = typeof value === "string" ? /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(value) : null;
  if (!match) return "Choose a JPEG, PNG or WebP photo.";
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length) return "Choose a JPEG, PNG or WebP photo.";
  if (bytes.length > MAX_GROUP_PHOTO_BYTES) return "The photo is too large.";
  return {contentType: match[1], bytes};
}

/**
 * Whether the last moderator is about to leave a group that still has
 * other members (someone else must be made a moderator first).
 * @param {unknown} moderatorIds The group's moderators.
 * @param {string} userId Who leaves or stops moderating.
 * @param {number} memberCount Members now, that person included.
 * @return {boolean} True to refuse.
 */
export function leavesGroupWithoutModerator(moderatorIds: unknown, userId: string, memberCount: number): boolean {
  const ids = Array.isArray(moderatorIds) ? moderatorIds : [];
  return ids.length === 1 && ids[0] === userId && memberCount > 1;
}
