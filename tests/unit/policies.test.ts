import { describe, expect, it } from 'vitest';

import {
  compareVersions,
  missingPolicies,
  nextVersion,
  policiesFor,
  POLICY_DEFINITIONS,
  POLICY_IDS,
  PolicyState,
  safeReturnUrl,
} from '../../src/app/core/policies/policies';
import {
  compareVersions as serverCompare,
  isSitePath,
  isVersion,
  POLICY_IDS as SERVER_POLICY_IDS,
  PUBLISHED_POLICY_IDS,
} from '../../functions/src/policies-policy';

const states = (overrides: Partial<Record<string, Partial<PolicyState>>> = {}): PolicyState[] =>
  POLICY_IDS.map((id) => ({ id, currentVersion: null, requiredVersion: null, ...overrides[id] }));

/** Which policies a person must accept (ZEB-GOV-POL-001 section 5). */
describe('Policies', () => {
  it('compares and raises versions', () => {
    expect(compareVersions('1.10', '1.9')).toBeGreaterThan(0);
    expect(compareVersions('2.0', '10.0')).toBeLessThan(0);
    expect(compareVersions('1.0', '1.0')).toBe(0);
    expect(nextVersion(null, true)).toBe('1.0');
    expect(nextVersion('1.3', false)).toBe('1.4');
    expect(nextVersion('1.3', true)).toBe('2.0');
  });

  it('gives RondConnect the platform policies plus its own', () => {
    expect(policiesFor('platform').map((p) => p.id)).toEqual(['terms', 'privacy']);
    expect(policiesFor('rondconnect').map((p) => p.id)).toEqual(['terms', 'privacy', 'rondconnect-standards']);
  });

  it('asks for nothing until a policy is required', () => {
    expect(missingPolicies('rondconnect', states({ terms: { currentVersion: '1.0' } }), [])).toEqual([]);
  });

  it('asks for the current version of a required policy not yet accepted', () => {
    const missing = missingPolicies('platform', states({ terms: { currentVersion: '1.1', requiredVersion: '1.0' } }), []);
    expect(missing.map((m) => [m.policy.id, m.version, m.renewal])).toEqual([['terms', '1.1', false]]);
  });

  it('does not ask again after a minor change', () => {
    const missing = missingPolicies('platform', states({ terms: { currentVersion: '1.1', requiredVersion: '1.0' } }), [
      { policyId: 'terms', version: '1.0' },
    ]);
    expect(missing).toEqual([]);
  });

  it('asks again after a material change, as a renewal', () => {
    const missing = missingPolicies('platform', states({ terms: { currentVersion: '2.0', requiredVersion: '2.0' } }), [
      { policyId: 'terms', version: '1.1' },
    ]);
    expect(missing.map((m) => [m.version, m.renewal])).toEqual([['2.0', true]]);
  });

  it('only asks for an application’s policy inside that application', () => {
    const s = states({ 'rondconnect-standards': { currentVersion: '1.0', requiredVersion: '1.0' } });
    expect(missingPolicies('platform', s, [])).toEqual([]);
    expect(missingPolicies('rondconnect', s, []).map((m) => m.policy.id)).toEqual(['rondconnect-standards']);
  });

  it('returns only to pages on this site', () => {
    expect(safeReturnUrl('/community?x=1')).toBe('/community?x=1');
    expect(safeReturnUrl('//evil.example')).toBe('/');
    expect(safeReturnUrl('https://evil.example')).toBe('/');
    expect(safeReturnUrl(undefined)).toBe('/');
  });

  it('uses the same policy ids as the server', () => {
    expect(SERVER_POLICY_IDS).toEqual([...POLICY_IDS]);
    expect(PUBLISHED_POLICY_IDS).toEqual(POLICY_DEFINITIONS.filter((p) => p.published).map((p) => p.id));
  });

  it('lets the server accept only versions and pages on Zebron', () => {
    expect(isVersion('2.10')).toBe(true);
    expect(isVersion('v2')).toBe(false);
    expect(serverCompare('1.10', '1.9')).toBeGreaterThan(0);
    expect(isSitePath('/terms')).toBe(true);
    expect(isSitePath('//evil.example')).toBe(false);
    expect(isSitePath('/\\evil.example')).toBe(false);
    expect(isSitePath('https://evil.example')).toBe(false);
  });
});
