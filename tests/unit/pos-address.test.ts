import { describe, expect, it } from 'vitest';

import { posAddress } from '../../src/app/features/pos/pos-address';

describe('posAddress', () => {
  it('adds the organization to the POS address', () => {
    expect(posAddress('org_1', 'https://pos.example')).toBe('https://pos.example/?org=org_1');
  });

  it('is null while the POS has no website in this environment', () => {
    expect(posAddress('org_1', null)).toBeNull();
  });
});
