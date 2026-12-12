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
