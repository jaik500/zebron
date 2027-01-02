import { describe, expect, it } from 'vitest';

import { DEMO_POS_URL, POS_URL, posAddress } from '../../src/app/features/pos/pos-address';

describe('posAddress', () => {
  it('adds the organization to the POS address', () => {
    expect(posAddress('org_1', 'https://pos.example')).toBe('https://pos.example/?org=org_1');
  });

  it('is null while the POS has no website in this environment', () => {
    expect(posAddress('org_1', null)).toBeNull();
  });

  it('sends a demo to its own till, never to the real one', () => {
    expect(DEMO_POS_URL).not.toBe(POS_URL);
    expect(Boolean(DEMO_POS_URL)).toBe(Boolean(POS_URL));
    expect(posAddress('demo_org_1')).toBe(DEMO_POS_URL && `${DEMO_POS_URL}/?org=demo_org_1`);
    expect(posAddress('org_1')).toBe(POS_URL && `${POS_URL}/?org=org_1`);
  });
});
