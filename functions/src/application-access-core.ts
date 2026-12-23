/* eslint-disable max-len */
/**
 * Access to an application by role (ZEB-PLT-ARC-005 section 4.1). For each
 * application an organization's administrators choose the lowest role that may
 * see its card, open it, add and edit, and delete. A choice can only be
 * stricter than Zebron's own role rules, never wider. Pure functions: no
 * Firestore, so they are tested on their own.
 */

export const ACCESS_LEVELS = ["see", "open", "edit", "delete"] as const;
export type AccessLevel = (typeof ACCESS_LEVELS)[number];

/** For each level, the lowest role rank that has it: 1 member, 2 staff, 3 manager, 4 administrator, 5 owner. */
export type ApplicationAccess = Record<AccessLevel, number>;

const OWNER = 5;

/**
 * The applications whose server enforces the levels, with today's rules as
 * their defaults. An application is added here only once its server does.
 */
export const APPLICATION_ACCESS_DEFAULTS: Readonly<Record<string, ApplicationAccess>> = {
  "pos": {see: 1, open: 2, edit: 3, delete: 3},
  "assets-inventory": {see: 1, open: 2, edit: 3, delete: 4},
};

/** Why a choice is refused. */
export type AccessRefusal = "unknown_application" | "invalid_role" | "wider_than_role" | "wrong_order";

/**
 * Checks what an administrator chose.
 *
 * @param {string} applicationId The application.
 * @param {unknown} value The four levels as sent.
 * @return {object} The levels to save, or why they are refused.
 */
export function checkAccess(applicationId: string, value: unknown): {access: ApplicationAccess} | {refusal: AccessRefusal} {
  const defaults = Object.prototype.hasOwnProperty.call(APPLICATION_ACCESS_DEFAULTS, applicationId) ?
    APPLICATION_ACCESS_DEFAULTS[applicationId] : null;
  if (!defaults) return {refusal: "unknown_application"};
  const input = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const access = {} as ApplicationAccess;
  let previous = 0;
  for (const level of ACCESS_LEVELS) {
    const rank = input[level];
    if (typeof rank !== "number" || !Number.isInteger(rank) || rank < 1 || rank > OWNER) return {refusal: "invalid_role"};
    if (rank < defaults[level]) return {refusal: "wider_than_role"};
    if (rank < previous) return {refusal: "wrong_order"};
    access[level] = previous = rank;
  }
  return {access};
}

/**
 * The levels in force. Anything missing or damaged falls back to today's
 * rules, and a saved level is never wider than they are.
 *
 * @param {string} applicationId The application.
 * @param {unknown} saved The `access` field of organizations/{id}/applications/{applicationId}.
 * @return {ApplicationAccess} The levels.
 */
export function accessOf(applicationId: string, saved: unknown): ApplicationAccess {
  const defaults = APPLICATION_ACCESS_DEFAULTS[applicationId] ?? {see: 1, open: 1, edit: 1, delete: 1};
  const input = (saved && typeof saved === "object" ? saved : {}) as Record<string, unknown>;
  const access = {} as ApplicationAccess;
  let previous = 0;
  for (const level of ACCESS_LEVELS) {
    const rank = input[level];
    const chosen = typeof rank === "number" && Number.isInteger(rank) ? Math.min(rank, OWNER) : 0;
    access[level] = previous = Math.max(defaults[level], chosen, previous);
  }
  return access;
}

/**
 * The rank a person acts with inside an application: their own, lowered to
 * what the levels leave them. Without "open" they keep only what every member
 * has (their own equipment and requests), and without "edit" what staff have.
 * The owner is never lowered.
 *
 * @param {number} rank The person's role rank in the organization (0: none).
 * @param {ApplicationAccess} access The levels in force.
 * @return {number} The rank to check actions with.
 */
export function effectiveRank(rank: number, access: ApplicationAccess): number {
  if (rank < access.open) return Math.min(rank, 1);
  if (rank < access.edit) return Math.min(rank, 2);
  return rank;
}

/**
 * The rank for deleting and retiring: also lowered to a manager's without "delete".
 *
 * @param {number} rank The person's role rank in the organization (0: none).
 * @param {ApplicationAccess} access The levels in force.
 * @return {number} The rank to check deletions with.
 */
export function deletingRank(rank: number, access: ApplicationAccess): number {
  const effective = effectiveRank(rank, access);
  return rank < access.delete ? Math.min(effective, 3) : effective;
}
