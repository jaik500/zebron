import { describe, expect, it } from 'vitest';

import {
  ACCESS_LEVELS,
  APPLICATION_ACCESS_DEFAULTS,
  accessOf,
  checkAccess,
  effectiveRank,
} from '../../functions/src/application-access-core';

const POS = APPLICATION_ACCESS_DEFAULTS['pos'];
const INVENTORY = APPLICATION_ACCESS_DEFAULTS['assets-inventory'];

describe('application access by role', () => {
  it('changes nobody’s rank until an administrator chooses something', () => {
    for (const app of ['pos', 'assets-inventory']) {
      const access = accessOf(app, undefined);
      expect(access).toEqual(APPLICATION_ACCESS_DEFAULTS[app]);
    }
    for (const rank of [0, 1, 2, 3, 4, 5]) {
      expect(effectiveRank(rank, INVENTORY)).toBe(rank);
      expect(effectiveRank(rank, POS)).toBe(rank);
    }
  });

  it('has defaults an administrator can save as they are', () => {
    for (const [app, access] of Object.entries(APPLICATION_ACCESS_DEFAULTS)) expect(checkAccess(app, access)).toEqual({ access });
  });

  it('lowers people to what is left of their role', () => {
    const strict = { see: 2, open: 3, edit: 4, delete: 5 };
    expect([1, 2, 3, 4, 5].map((rank) => effectiveRank(rank, strict))).toEqual([1, 1, 2, 3, 5]);
  });

  it('never raises a rank, and never lowers the owner', () => {
    for (let open = 1; open <= 5; open++) {
      for (let edit = open; edit <= 5; edit++) {
        for (let del = edit; del <= 5; del++) {
          const access = { see: 1, open, edit, delete: del };
          for (const rank of [0, 1, 2, 3, 4, 5]) expect(effectiveRank(rank, access)).toBeLessThanOrEqual(rank);
          expect(effectiveRank(5, access)).toBe(5);
        }
      }
    }
  });

  it('refuses choices that are wider, out of order or not a role', () => {
    expect(checkAccess('assets-inventory', { ...INVENTORY, edit: 2 })).toEqual({ refusal: 'wider_than_role' });
    expect(checkAccess('assets-inventory', { see: 5, open: 4, edit: 5, delete: 5 })).toEqual({ refusal: 'wrong_order' });
    for (const bad of [0, 6, 2.5, '3', null, undefined, NaN]) {
      expect(checkAccess('pos', { ...POS, delete: bad })).toEqual({ refusal: 'invalid_role' });
    }
    expect(checkAccess('pos', null)).toEqual({ refusal: 'invalid_role' });
    expect(checkAccess('courses', POS)).toEqual({ refusal: 'unknown_application' });
    expect(checkAccess('constructor', POS)).toEqual({ refusal: 'unknown_application' });
  });

  it('saves only the four levels', () => {
    expect(checkAccess('pos', { ...POS, extra: 1 })).toEqual({ access: POS });
  });

  it('reads damaged or too wide saved levels as today’s rules, in order', () => {
    expect(accessOf('pos', { see: 'x', open: 1, edit: -3, delete: null })).toEqual(POS);
    const access = accessOf('assets-inventory', { open: 4, edit: 3, delete: 99 });
    expect(access).toEqual({ see: 1, open: 4, edit: 4, delete: 5 });
    ACCESS_LEVELS.reduce((previous, level) => {
      expect(access[level]).toBeGreaterThanOrEqual(previous);
      return access[level];
    }, 0);
  });
});
