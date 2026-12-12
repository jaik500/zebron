import { describe, expect, it } from 'vitest';

import {
  SEED_COMMUNITIES,
  communitySlug,
  memberDocId,
  readCommunityInput,
  validCommunityId,
} from '../../functions/src/communities-policy';
import {
  CommunityGroup,
  matchesCommunityGroup,
  readCommunityGroup,
  sortCommunityGroups,
} from '../../src/app/features/community/models/community-group.model';
import { communityGroupIdFromUrl, communityOrganizationIdFromUrl } from '../../src/app/features/community/services/community-scope.util';

/** Joinable communities (network plan 1d). */
describe('communities policy (server)', () => {
  it('cleans a valid form', () => {
    expect(readCommunityInput({ name: '  Douala Devs ', country: 'CM', visibility: 'approval', city: 'Douala' })).toEqual({
      name: 'Douala Devs', description: '', country: 'CM', city: 'Douala', rules: '', visibility: 'approval', active: true,
    });
    expect(readCommunityInput({ name: 'Everywhere', country: '' })).toMatchObject({ country: '', visibility: 'public' });
  });

  it('says what to fix', () => {
    expect(readCommunityInput({ name: 'ab' })).toBe('Give the community a name (3 to 80 characters).');
    expect(readCommunityInput({ name: 'Fine name', country: 'Cameroon' })).toBe('Choose a country.');
    expect(readCommunityInput({ name: 'Fine name', visibility: 'secret' })).toBe('Choose who can join.');
    expect(readCommunityInput({ name: 'Fine name', description: 'x'.repeat(601) })).toBe('The description is too long.');
    expect(readCommunityInput({ name: 'Fine name', active: 'yes' })).toBe('Active must be true or false.');
  });

  it('makes ids from names', () => {
    expect(communitySlug('Women in Technology Cameroon')).toBe('women-in-technology-cameroon');
    expect(communitySlug('Développeurs à Yaoundé!')).toBe('developpeurs-a-yaounde');
    expect(communitySlug('!!!')).toBe('community');
    expect(communitySlug('a'.repeat(70)).length).toBe(60);
    expect(validCommunityId('cameroon-job-seekers')).toBe(true);
    expect(validCommunityId('../users')).toBe(false);
    expect(memberDocId('abc', 'uid1')).toBe('abc_uid1');
  });

  it('seeds the six communities of the plan, each valid', () => {
    expect(SEED_COMMUNITIES.map((seed) => communitySlug(seed.name))).toEqual([
      'cameroon-entrepreneurs',
      'cameroon-software-developers',
      'women-in-technology-cameroon',
      'douala-business-network',
      'cameroon-job-seekers',
      'african-freelancers',
    ]);
    for (const seed of SEED_COMMUNITIES) {
      expect(readCommunityInput(seed)).toEqual(seed);
    }
  });
});

describe('communities in the app', () => {
  const group = (id: string, country: string, name = id): CommunityGroup =>
    readCommunityGroup(id, { name, country, description: 'Founders share tips', city: 'Douala' });

  it('reads documents safely', () => {
    expect(readCommunityGroup('x', { memberCount: -3, visibility: 'odd', moderatorIds: ['a', 4] })).toMatchObject({
      name: 'x', memberCount: 0, visibility: 'public', moderatorIds: ['a'], active: true,
    });
  });

  it('lists the viewer country first, then every-country ones, then the rest', () => {
    const sorted = sortCommunityGroups([group('us', 'US', 'A'), group('all', '', 'B'), group('cm', 'CM', 'C')], 'CM');
    expect(sorted.map((g) => g.id)).toEqual(['cm', 'all', 'us']);
  });

  it('searches name, description and city', () => {
    expect(matchesCommunityGroup(group('g', 'CM', 'Entrepreneurs'), 'douala founders')).toBe(true);
    expect(matchesCommunityGroup(group('g', 'CM', 'Entrepreneurs'), 'yaounde')).toBe(false);
  });

  it('reads the community from the address', () => {
    expect(communityGroupIdFromUrl('/community/communities/cameroon-entrepreneurs')).toBe('cameroon-entrepreneurs');
    expect(communityGroupIdFromUrl('/community/communities/cameroon-entrepreneurs?tab=1')).toBe('cameroon-entrepreneurs');
    expect(communityGroupIdFromUrl('/community/communities')).toBeNull();
    expect(communityGroupIdFromUrl('/community')).toBeNull();
    expect(communityOrganizationIdFromUrl('/community/communities/x')).toBeNull();
  });
});

// ---------------------------------------------------------------
// Skill endorsements (network plan 1e)
// ---------------------------------------------------------------
import { readSkillEndorsement, skillKey, tallyEndorsements, toggleSkill } from '../../src/app/features/community/models/skill-endorsements';
import { newlyEndorsed } from '../../functions/src/skill-endorsements';

describe('skill endorsements', () => {
  const e = (id: string, skills: string[]) => readSkillEndorsement(id, { skills, displayName: id });

  it('counts one endorsement per person per skill, for skills on the profile', () => {
    const tally = tallyEndorsements(['Angular', 'Accounting'], [
      e('a', ['angular', 'Angular ', 'Cooking']),
      e('b', ['ANGULAR']),
      e('owner', ['Accounting']),
    ], 'owner');
    expect(tally.get('angular')?.count).toBe(2);
    expect(tally.get('angular')?.endorsers.map((x) => x.endorserId)).toEqual(['a', 'b']);
    expect(tally.get('accounting')?.count).toBe(0);
    expect(tally.has('cooking')).toBe(false);
  });

  it('endorses and takes back', () => {
    expect(toggleSkill([], 'Angular')).toEqual(['Angular']);
    expect(toggleSkill(['angular', 'SQL'], 'Angular ')).toEqual(['SQL']);
    expect(toggleSkill(Array.from({ length: 50 }, (_, i) => `s${i}`), 'new')).toHaveLength(50);
    expect(skillKey('  Project   Management ')).toBe('project management');
  });

  it('reads documents safely', () => {
    expect(readSkillEndorsement('x', { skills: ['a', 3], displayName: '' })).toEqual({ endorserId: 'x', skills: ['a'], displayName: 'Member', photoUrl: '' });
  });

  it('notifies only about newly endorsed skills', () => {
    expect(newlyEndorsed(['Angular'], ['angular', 'SQL', 'sql'])).toEqual(['SQL']);
    expect(newlyEndorsed(undefined, ['Go'])).toEqual(['Go']);
    expect(newlyEndorsed(['Go'], [])).toEqual([]);
  });
});
