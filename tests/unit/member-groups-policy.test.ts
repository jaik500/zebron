import { describe, expect, it } from 'vitest';

import {
  DEFAULT_GROUP_LIMIT,
  MAX_GROUP_PHOTO_BYTES,
  VERIFIED_GROUP_LIMIT,
  ageInYears,
  checkGroupCreator,
  groupIdFromScope,
  groupLimitFor,
  groupScope,
  hidesGroup,
  isListed,
  leavesGroupWithoutModerator,
  missingProfileSteps,
  readBirthDate,
  readCustomLimit,
  readGroupInput,
  readGroupPhoto,
  readGroupVisibility,
  validInviteCode,
} from '../../functions/src/member-groups-policy';
import {
  isPrivateGroup,
  postScopeFor,
  readCommunityGroup,
  sortSuggestedGroups,
  groupInviteLink,
} from '../../src/app/features/community/models/community-group.model';
import { communityGroupIdFromUrl } from '../../src/app/features/community/services/community-scope.util';

const NOW = Date.UTC(2026, 11, 14);

describe('member groups policy (server)', () => {
  it('cleans a valid form and needs a country', () => {
    expect(readGroupInput({ name: '  Lycée Joss 2010  ', country: 'CM', city: 'Douala', description: 'Classmates', rules: '' }))
      .toEqual({ name: 'Lycée Joss 2010', country: 'CM', city: 'Douala', description: 'Classmates', rules: '' });
    expect(readGroupInput({ name: 'ab', country: 'CM' })).toMatch(/name/);
    expect(readGroupInput({ name: 'Alumni', country: '' })).toMatch(/country/);
    expect(readGroupInput({ name: 'Alumni', country: 'cm' })).toMatch(/country/);
    expect(readGroupInput({ name: 'Alumni', country: 'CM', rules: 'x'.repeat(3001) })).toMatch(/rules/);
  });

  it('accepts only public or private', () => {
    expect(readGroupVisibility('public')).toBe('public');
    expect(readGroupVisibility('private')).toBe('private');
    expect(readGroupVisibility('hidden')).toBeNull();
    expect(readGroupVisibility('approval')).toBeNull();
  });

  it('names a private group\'s post scope and reads it back', () => {
    expect(groupScope('douala-alumni')).toBe('group:douala-alumni');
    expect(groupIdFromScope('group:douala-alumni')).toBe('douala-alumni');
    expect(groupIdFromScope('abcORG123')).toBeNull();
    expect(groupIdFromScope(null)).toBeNull();
    expect(groupIdFromScope('group:Bad_Id')).toBeNull();
  });

  it('lists what a creator\'s profile is missing', () => {
    expect(missingProfileSteps({ displayName: 'Ama', photoUrl: 'https://x', headline: 'Teacher', city: 'Douala', country: 'CM' })).toEqual([]);
    expect(missingProfileSteps({ displayName: ' ', city: 'Douala' })).toEqual(['name', 'photo', 'headline', 'location']);
  });

  it('gives 3 groups, 10 when verified, or the custom limit', () => {
    expect(groupLimitFor(undefined)).toBe(DEFAULT_GROUP_LIMIT);
    expect(groupLimitFor({ verified: true })).toBe(VERIFIED_GROUP_LIMIT);
    expect(groupLimitFor({ verified: true, limit: 40 })).toBe(40);
    expect(groupLimitFor({ limit: 0 })).toBe(0);
    expect(groupLimitFor({ limit: 1000 })).toBe(200);
    expect(groupLimitFor({ limit: 2.5 })).toBe(DEFAULT_GROUP_LIMIT);
  });

  it('reads an administrator\'s custom limit', () => {
    expect(readCustomLimit(25)).toBe(25);
    expect(readCustomLimit(null)).toBeNull();
    expect(readCustomLimit('')).toBeNull();
    expect(readCustomLimit(-1)).toBeUndefined();
    expect(readCustomLimit(201)).toBeUndefined();
    expect(readCustomLimit('5')).toBeUndefined();
  });

  it('reads a date of birth', () => {
    expect(readBirthDate('2008-12-14', NOW)).toBe(Date.UTC(2008, 11, 14));
    expect(readBirthDate('2008-02-30', NOW)).toMatch(/birth/);
    expect(readBirthDate('2030-01-01', NOW)).toMatch(/birth/);
    expect(readBirthDate('1890-01-01', NOW)).toMatch(/birth/);
    expect(ageInYears(Date.UTC(2010, 11, 15), NOW)).toBe(15);
    expect(ageInYears(Date.UTC(2010, 11, 14), NOW)).toBe(16);
  });

  it('lets a member create a group only with a complete profile, at 16 and under the limit', () => {
    const ok = { missing: [], birthMs: Date.UTC(2010, 11, 14), nowMs: NOW, created: 2, limit: 3 };
    expect(checkGroupCreator(ok)).toEqual({ ok: true });
    expect(checkGroupCreator({ ...ok, missing: ['photo'] })).toMatchObject({ ok: false, reason: 'profile' });
    expect(checkGroupCreator({ ...ok, birthMs: null })).toMatchObject({ ok: false, reason: 'birth-date' });
    expect(checkGroupCreator({ ...ok, birthMs: Date.UTC(2010, 11, 15) })).toMatchObject({ ok: false, reason: 'age' });
    expect(checkGroupCreator({ ...ok, created: 3 })).toMatchObject({ ok: false, reason: 'limit', message: expect.stringContaining('3 groups') });
  });

  it('hides a group at the third report, or at once for a young person\'s safety', () => {
    expect(hidesGroup('spam', 2)).toBe(false);
    expect(hidesGroup('spam', 3)).toBe(true);
    expect(hidesGroup('minor-safety', 1)).toBe(true);
    expect(isListed({ active: true, hidden: false })).toBe(true);
    expect(isListed({ active: false })).toBe(false);
    expect(isListed({ hidden: true })).toBe(false);
  });

  it('checks invite codes and photos', () => {
    expect(validInviteCode('abcDEF234567ghjkLMNP')).toBe(true);
    expect(validInviteCode('short')).toBe(false);
    expect(validInviteCode('has spaces in it here!')).toBe(false);
    const small = `data:image/jpeg;base64,${Buffer.from('photo').toString('base64')}`;
    expect(readGroupPhoto(small)).toMatchObject({ contentType: 'image/jpeg' });
    expect(readGroupPhoto('data:image/gif;base64,AAAA')).toMatch(/JPEG/);
    const big = `data:image/png;base64,${Buffer.alloc(MAX_GROUP_PHOTO_BYTES + 1).toString('base64')}`;
    expect(readGroupPhoto(big)).toMatch(/too large/);
  });

  it('keeps a moderator in a group with members', () => {
    expect(leavesGroupWithoutModerator(['a'], 'a', 5)).toBe(true);
    expect(leavesGroupWithoutModerator(['a'], 'a', 1)).toBe(false);
    expect(leavesGroupWithoutModerator(['a', 'b'], 'a', 5)).toBe(false);
    expect(leavesGroupWithoutModerator(['b'], 'a', 5)).toBe(false);
  });
});

describe('member groups (app)', () => {
  const group = (data: Record<string, unknown>) => readCommunityGroup(String(data['id'] ?? 'g'), data);

  it('reads a group: kind, private visibility, photo and review state', () => {
    const g = group({ id: 'g', kind: 'group', visibility: 'private', photoUrl: 'https://p', hidden: true, name: 'G' });
    expect(g.kind).toBe('group');
    expect(g.visibility).toBe('private');
    expect(g.photoUrl).toBe('https://p');
    expect(g.hidden).toBe(true);
    expect(isPrivateGroup(g)).toBe(true);
    const c = group({ id: 'c', visibility: 'approval', name: 'C' });
    expect(c.kind).toBe('community');
    expect(isPrivateGroup(c)).toBe(false);
  });

  it('gives a private group\'s posts their own scope', () => {
    expect(postScopeFor(group({ id: 'alumni', kind: 'group', visibility: 'private' }))).toBe('group:alumni');
    expect(postScopeFor(group({ id: 'runners', kind: 'group', visibility: 'public' }))).toBeNull();
    expect(postScopeFor(null)).toBeNull();
  });

  it('suggests groups in the member\'s city first, then by members', () => {
    const list = [
      group({ id: 'a', kind: 'group', city: 'Yaoundé', memberCount: 50, name: 'A' }),
      group({ id: 'b', kind: 'group', city: 'Douala', memberCount: 5, name: 'B' }),
      group({ id: 'c', kind: 'group', city: 'douala', memberCount: 9, name: 'C' }),
      group({ id: 'd', kind: 'group', city: '', memberCount: 70, name: 'D' }),
    ];
    expect(sortSuggestedGroups(list, 'Douala').map((g) => g.id)).toEqual(['c', 'b', 'd', 'a']);
  });

  it('builds the invite link', () => {
    expect(groupInviteLink('https://zebron.org', 'alumni', 'CODE1234567890ABCD')).toBe('https://zebron.org/community/groups/alumni?invite=CODE1234567890ABCD');
    expect(groupInviteLink('https://zebron.org', 'runners', '')).toBe('https://zebron.org/community/groups/runners');
  });

  it('reads a group page address', () => {
    expect(communityGroupIdFromUrl('/community/groups/douala-alumni')).toBe('douala-alumni');
    expect(communityGroupIdFromUrl('/community/groups/douala-alumni?invite=abc')).toBe('douala-alumni');
    expect(communityGroupIdFromUrl('/community/groups')).toBeNull();
    expect(communityGroupIdFromUrl('/community/communities/cameroon-entrepreneurs')).toBe('cameroon-entrepreneurs');
  });
});
