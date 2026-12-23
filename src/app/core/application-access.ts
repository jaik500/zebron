/**
 * Access to an application by role (ZEB-PLT-ARC-005 section 4.1), as the
 * screens read it. The server's copy is functions/src/application-access-core.ts;
 * tests/unit/application-access.test.ts checks that the two agree.
 * Ranks: 1 member, 2 staff, 3 manager, 4 administrator, 5 owner.
 */
export const ACCESS_LEVELS = ['see', 'open', 'edit', 'delete'] as const;
export type AccessLevel = (typeof ACCESS_LEVELS)[number];
export type ApplicationAccess = Record<AccessLevel, number>;

/** The applications whose server enforces the levels, with Zebron's own role rules. */
export const APPLICATION_ACCESS_DEFAULTS: Readonly<Record<string, ApplicationAccess>> = {
  pos: { see: 1, open: 2, edit: 3, delete: 3 },
  'assets-inventory': { see: 1, open: 2, edit: 3, delete: 4 },
};

/** The levels in force: never wider than Zebron's role rules, and each at least the one before. */
export function accessOf(applicationId: string, saved: unknown): ApplicationAccess {
  const defaults = APPLICATION_ACCESS_DEFAULTS[applicationId] ?? { see: 1, open: 1, edit: 1, delete: 1 };
  const input = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
  const access = {} as ApplicationAccess;
  let previous = 0;
  for (const level of ACCESS_LEVELS) {
    const rank = input[level];
    const chosen = typeof rank === 'number' && Number.isInteger(rank) ? Math.min(rank, 5) : 0;
    access[level] = previous = Math.max(defaults[level], chosen, previous);
  }
  return access;
}

/** Changes one level and lifts the levels after it that would now be lower. */
export function withLevel(access: ApplicationAccess, level: AccessLevel, rank: number): ApplicationAccess {
  const next = { ...access, [level]: rank };
  let previous = 0;
  for (const each of ACCESS_LEVELS) next[each] = previous = Math.max(next[each], previous);
  return next;
}

/** The rank a person acts with: without "open" a member's, without "edit" what staff have. */
export function effectiveRank(rank: number, access: ApplicationAccess): number {
  if (rank < access.open) return Math.min(rank, 1);
  if (rank < access.edit) return Math.min(rank, 2);
  return rank;
}

/** The rank for deleting and retiring: also lowered to a manager's without "delete". */
export function deletingRank(rank: number, access: ApplicationAccess): number {
  const effective = effectiveRank(rank, access);
  return rank < access.delete ? Math.min(effective, 3) : effective;
}
