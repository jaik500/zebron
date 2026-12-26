import { describe, expect, it } from 'vitest';

import { inviteEmailErrors } from '../../src/app/features/partner/invitations/invite-email-errors';

const red = (control: { invalid: boolean; touched: boolean; value: string }, submitted: boolean) =>
  inviteEmailErrors.isErrorState(control as never, { submitted } as never);

describe('invitation email field', () => {
  it('stays normal when empty: just opened, only left, or emptied after sending', () => {
    expect(red({ invalid: true, touched: false, value: '' }, false)).toBe(false);
    expect(red({ invalid: true, touched: true, value: '' }, false)).toBe(false);
  });

  it('turns red when Send is pressed on an empty or wrong address', () => {
    expect(red({ invalid: true, touched: true, value: '' }, true)).toBe(true);
    expect(red({ invalid: true, touched: false, value: 'marie' }, true)).toBe(true);
  });

  it('turns red when a wrong address was typed and left', () => {
    expect(red({ invalid: true, touched: true, value: 'marie@' }, false)).toBe(true);
  });

  it('never turns red for a good address', () => {
    expect(red({ invalid: false, touched: true, value: 'marie@example.test' }, true)).toBe(false);
  });
});
