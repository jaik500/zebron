import { describe, expect, it, vi } from 'vitest';
import { matchingEmployer } from '../../src/app/core/organizations/employer-match';
import { refuseBadAddress } from '../../src/server/bad-address';

const employer = (id: string, more = {}) => ({ id, name: 'MTN Cameroon', active: true, ...more }) as never;

describe('matchingEmployer', () => {
  it('reuses the employer record of the same name', () => {
    expect(matchingEmployer([employer('a')])?.id).toBe('a');
    expect(matchingEmployer([])).toBeNull();
  });
  it('skips archived and switched-off records', () => {
    expect(matchingEmployer([employer('a', { active: false, status: 'archived' }), employer('b', { active: false }), employer('c')])?.id).toBe('c');
  });
  it('never picks a customer organization', () => {
    expect(matchingEmployer([employer('org_1', { ownerUserId: 'u1', status: 'active' }), employer('org_2', { approvedAt: {} })])).toBeNull();
  });
});

describe('refuseBadAddress', () => {
  const run = (path: string) => {
    const res = { status: vi.fn(), type: vi.fn(), send: vi.fn() };
    res.status.mockReturnValue(res);
    res.type.mockReturnValue(res);
    const next = vi.fn();
    refuseBadAddress({ path }, res as never, next);
    return { res, next };
  };
  it('answers 400 to an address that cannot be decoded', () => {
    const { res, next } = run('/%C0');
    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).not.toHaveBeenCalled();
  });
  it('lets every other address through, French letters included', () => {
    for (const path of ['/', '/jobs/abc', '/resources/%C3%A9cole', '/blog/100%25']) expect(run(path).next).toHaveBeenCalledOnce();
  });
});
