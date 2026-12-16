import { describe, expect, it } from 'vitest';

import { DEFAULT_PROGRAM as SERVER_DEFAULT, REWARD_ACTIONS as SERVER_ACTIONS } from '../../functions/src/rewards-policy';
import {
  DEFAULT_PROGRAM,
  REWARD_ACTIONS,
  csvCell,
  inviteLink,
  nextTier,
  payoutRows,
  readMember,
  readProgram,
  suggestedPayout,
} from '../../src/app/features/rewards/rewards.model';

/** The app's side of RondConnect rewards (features/rewards/rewards.model.ts). */
describe('rewards model (app)', () => {
  it('keeps the default program in step with the server', () => {
    expect(DEFAULT_PROGRAM).toEqual(SERVER_DEFAULT);
    expect([...REWARD_ACTIONS]).toEqual([...SERVER_ACTIONS]);
  });

  it('reads a stored program, keeping defaults for what is missing', () => {
    const program = readProgram({ active: true, startDate: '2027-03-01', actions: { reach: { points: 2 } } });
    expect(program.active).toBe(true);
    expect(program.startDate).toBe('2027-03-01');
    expect(program.endDate).toBe(DEFAULT_PROGRAM.endDate);
    expect(program.actions.reach.points).toBe(2);
    expect(program.actions.reach.cap).toBe(30);
    expect(program.tiers).toEqual(DEFAULT_PROGRAM.tiers);
  });

  it('shows how far the next tier is', () => {
    expect(nextTier(150, DEFAULT_PROGRAM.tiers)).toEqual({ tier: DEFAULT_PROGRAM.tiers[0], missing: 150, percent: 50 });
    expect(nextTier(2500, DEFAULT_PROGRAM.tiers)).toBeNull();
  });

  it('suggests a top prize or the tier reward, and nothing when not payable', () => {
    const member = readMember('u1', { enrolled: true, status: 'active', qualified: true, points: 2600 })!;
    expect(suggestedPayout(1, member, DEFAULT_PROGRAM)).toBe(50000);
    expect(suggestedPayout(11, member, DEFAULT_PROGRAM)).toBe(7500);
    expect(suggestedPayout(1, { ...member, status: 'void' }, DEFAULT_PROGRAM)).toBe(0);
    expect(suggestedPayout(1, { ...member, qualified: false }, DEFAULT_PROGRAM)).toBe(0);
    expect(suggestedPayout(3, { ...member, points: 100 }, DEFAULT_PROGRAM)).toBe(0);
  });

  it('lists what is still due: nothing once paid, and nobody moves up into a paid prize', () => {
    const member = (uid: string, more = {}) => readMember(uid, { enrolled: true, status: 'active', qualified: true, points: 400, ...more })!;
    const rows = payoutRows([
      member('paid', { payout: { amountFcfa: 50000, method: 'MTN' } }),
      member('fraud', { status: 'void' }),
      member('second'),
    ], DEFAULT_PROGRAM);
    expect(rows.map((row) => row.due)).toEqual([0, 0, 30000]);
  });

  it('writes safe CSV cells and invitation links', () => {
    expect(csvCell('Ama, Douala')).toBe('"Ama, Douala"');
    expect(csvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
    expect(csvCell(237670000000)).toBe('237670000000');
    expect(inviteLink('https://zebron.org', 'ABCDEFGH')).toBe('https://zebron.org/rewards?ref=ABCDEFGH');
  });
});
