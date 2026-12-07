/**
 * Policies people accept (ZEB-GOV-POL-001 section 5): which policies exist,
 * where each applies, and which ones a person still has to accept.
 *
 * Firestore:
 * - policies/{policyId}: currentVersion (the text people accept now) and
 *   requiredVersion (the last material version; null = not required yet).
 * - policies/{policyId}/versions/{version}: one per published version,
 *   never changed (material or minor, change summary, link to the text).
 * - policyAcceptances/{uid}_{policyId}_{version}: one per acceptance, never
 *   changed or deleted; acceptedAt is the server's time.
 *
 * Only the server writes them (functions/src/policies.ts, with the same
 * ids); firestore.rules lets people read policies and their own acceptances.
 */

/** Where a policy applies: the whole platform, or one application. */
export type PolicyScope = 'platform' | 'rondconnect';

export type PolicyId = 'terms' | 'privacy' | 'rondconnect-standards';

export interface PolicyDefinition {
  id: PolicyId;
  title: string;
  scope: PolicyScope;
  /** Where the text is published (each version may give its own link). */
  url: string;
  /** The text is published on Zebron; until then it cannot be required. */
  published: boolean;
  /** Accepting it includes confirming the minimum age. */
  confirmsAge: boolean;
}

/** Minimum age to hold an account (to be confirmed by the lawyer; 13 is the floor in the United States). */
export const MINIMUM_AGE = 13;

export const POLICY_DEFINITIONS: readonly PolicyDefinition[] = [
  { id: 'terms', title: 'Terms of Use', scope: 'platform', url: '/terms', published: true, confirmsAge: true },
  { id: 'privacy', title: 'Privacy Policy', scope: 'platform', url: '/privacy', published: true, confirmsAge: false },
  {
    id: 'rondconnect-standards',
    title: 'RondConnect Community Standards',
    scope: 'rondconnect',
    url: '/community/standards',
    published: false,
    confirmsAge: false,
  },
];

export const POLICY_IDS: readonly PolicyId[] = POLICY_DEFINITIONS.map((policy) => policy.id);

export function policyDefinition(id: string): PolicyDefinition | undefined {
  return POLICY_DEFINITIONS.find((policy) => policy.id === id);
}

/** The policies a scope needs: the platform's, plus the application's own. */
export function policiesFor(scope: PolicyScope): PolicyDefinition[] {
  return POLICY_DEFINITIONS.filter((policy) => policy.scope === 'platform' || policy.scope === scope);
}

/** A version is "major.minor", for example 1.0 or 2.3. */
export const VERSION_PATTERN = /^\d{1,3}\.\d{1,3}$/;

export function isVersion(value: unknown): value is string {
  return typeof value === 'string' && VERSION_PATTERN.test(value);
}

/** Negative if a is older than b, 0 if equal, positive if newer. */
export function compareVersions(a: string, b: string): number {
  const [aMajor, aMinor] = a.split('.').map(Number);
  const [bMajor, bMinor] = b.split('.').map(Number);
  return aMajor - bMajor || aMinor - bMinor;
}

/** The next version: a material change raises the first number, a minor one the second. */
export function nextVersion(current: string | null, material: boolean): string {
  if (!current || !isVersion(current)) return '1.0';
  const [major, minor] = current.split('.').map(Number);
  return material ? `${major + 1}.0` : `${major}.${minor + 1}`;
}

/** A policy's state in Firestore. */
export interface PolicyState {
  id: PolicyId;
  currentVersion: string | null;
  requiredVersion: string | null;
}

export interface PolicyAcceptance {
  policyId: string;
  version: string;
}

export interface MissingPolicy {
  policy: PolicyDefinition;
  /** The version to accept now. */
  version: string;
  /** They accepted an older version: this is a renewal after a material change. */
  renewal: boolean;
}

/**
 * The policies a person must accept before using a scope: every policy of
 * the scope that is required (requiredVersion set) and that they have not
 * accepted at that version or a later one. They accept the current version.
 */
export function missingPolicies(
  scope: PolicyScope,
  states: readonly PolicyState[],
  acceptances: readonly PolicyAcceptance[],
): MissingPolicy[] {
  const missing: MissingPolicy[] = [];
  for (const policy of policiesFor(scope)) {
    const state = states.find((candidate) => candidate.id === policy.id);
    if (!state?.requiredVersion || !isVersion(state.requiredVersion)) continue;
    const required = state.requiredVersion;
    const mine = acceptances.filter((acceptance) => acceptance.policyId === policy.id && isVersion(acceptance.version));
    if (mine.some((acceptance) => compareVersions(acceptance.version, required) >= 0)) continue;
    const current = state.currentVersion && isVersion(state.currentVersion) ? state.currentVersion : required;
    missing.push({ policy, version: compareVersions(current, required) >= 0 ? current : required, renewal: mine.length > 0 });
  }
  return missing;
}

/** Only a path on this site may be the page to return to. */
export function safeReturnUrl(value: unknown): string {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') ? value : '/';
}
