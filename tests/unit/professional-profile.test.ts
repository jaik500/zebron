import { describe, expect, it } from 'vitest';

import {
  PROFILE_LIMITS,
  cleanCertificateCode,
  cleanMonth,
  cleanProfessionalProfile,
  emptyProfessionalProfile,
  profileCompleteness,
  safeLink,
  sortExperience,
  splitTags,
} from '../../src/app/features/community/models/professional-profile';

/**
 * The professional profile (docs/PROFESSIONAL-NETWORK-PLAN.md, 1a). The
 * rules can't check inside list items, so cleaning is the real guard.
 */
describe('professional profile', () => {
  it('turns anything into an empty profile', () => {
    expect(cleanProfessionalProfile(null)).toEqual(emptyProfessionalProfile());
    expect(cleanProfessionalProfile('x')).toEqual(emptyProfessionalProfile());
    expect(cleanProfessionalProfile({ skills: 'Angular', experience: {}, headline: 4 })).toEqual(emptyProfessionalProfile());
  });

  it('trims and cuts text to the limits', () => {
    const profile = cleanProfessionalProfile({
      headline: `  Angular   developer ${'x'.repeat(200)}`,
      experience: [{ title: '  Dev ', organization: 'MTN', description: 'a\n\n\n\nb' }],
    });
    expect(profile.headline.length).toBe(PROFILE_LIMITS.headline);
    expect(profile.headline.startsWith('Angular developer')).toBe(true);
    expect(profile.experience[0].title).toBe('Dev');
    expect(profile.experience[0].description).toBe('a\n\nb');
  });

  it('drops empty items and keeps the list limits', () => {
    const profile = cleanProfessionalProfile({
      experience: [{ title: '' }, ...Array.from({ length: 30 }, (_, i) => ({ title: `Job ${i}` }))],
      education: [{ school: '', degree: '' }, { school: 'Université de Douala' }],
      skills: Array.from({ length: 80 }, (_, i) => `skill ${i}`),
    });
    expect(profile.experience).toHaveLength(PROFILE_LIMITS.experience);
    expect(profile.experience[0].title).toBe('Job 0');
    expect(profile.education).toHaveLength(1);
    expect(profile.skills).toHaveLength(PROFILE_LIMITS.skills);
  });

  it('keeps skills, interests and languages distinct, ignoring case', () => {
    const profile = cleanProfessionalProfile({
      skills: ['Angular', 'angular', ' ANGULAR ', 'Python'],
      languages: [{ name: 'Français', level: 'native' }, { name: 'français', level: 'basic' }, { name: 'English', level: 'wizard' }],
    });
    expect(profile.skills).toEqual(['Angular', 'Python']);
    expect(profile.languages).toEqual([
      { name: 'Français', level: 'native' },
      { name: 'English', level: 'conversational' },
    ]);
  });

  it('accepts only known "open to" values', () => {
    expect(cleanProfessionalProfile({ openTo: ['mentoring', 'hacking', 'jobs'] }).openTo).toEqual(['jobs', 'mentoring']);
  });

  it('checks dates and drops an end before the start', () => {
    expect(cleanMonth('2024-03')).toBe('2024-03');
    expect(cleanMonth('2024-13')).toBe('');
    expect(cleanMonth('March 2024')).toBe('');
    const profile = cleanProfessionalProfile({
      experience: [{ title: 'Dev', start: '2024-05', end: '2023-01' }],
      education: [{ school: 'X', startYear: '2020', endYear: '2018' }],
    });
    expect(profile.experience[0].end).toBe('');
    expect(profile.education[0].endYear).toBe('');
  });

  it('keeps only http and https portfolio links', () => {
    expect(safeLink('example.com/work')).toBe('https://example.com/work');
    expect(safeLink('http://example.com')).toBe('http://example.com/');
    expect(safeLink('javascript:alert(1)')).toBe('');
    expect(safeLink('data:text/html,hi')).toBe('');
    const profile = cleanProfessionalProfile({
      portfolio: [{ title: 'Bad', url: 'javascript:alert(1)' }, { title: 'Good', url: 'zebron.org' }, { title: '', url: 'https://a.b' }],
    });
    expect(profile.portfolio).toEqual([{ title: 'Good', url: 'https://zebron.org/', description: '' }]);
  });

  it('keeps certificate codes in Zebron form', () => {
    expect(cleanCertificateCode(' zb-7q4k-m2xp ')).toBe('ZB-7Q4K-M2XP');
    expect(cleanCertificateCode('../users/x')).toBe('');
    expect(cleanProfessionalProfile({ credentials: ['zb-7q4k-m2xp', 'ZB-7Q4K-M2XP', 'a/b'] }).credentials).toEqual(['ZB-7Q4K-M2XP']);
  });

  it('splits typed skills on commas and new lines', () => {
    expect(splitTags('Angular, Python\nAccounting;  Excel ,,')).toEqual(['Angular', 'Python', 'Accounting', 'Excel']);
  });

  it('measures completeness', () => {
    expect(profileCompleteness(emptyProfessionalProfile(), {}).percent).toBe(0);
    const full = cleanProfessionalProfile({
      headline: 'Dev',
      experience: [{ title: 'Dev' }],
      education: [{ school: 'X' }],
      skills: ['a', 'b', 'c'],
      languages: [{ name: 'Français', level: 'native' }],
    });
    const result = profileCompleteness(full, { photoUrl: 'p', bio: 'I build websites for shops in Douala.', city: 'Douala', currentCountry: 'Cameroon' });
    expect(result.percent).toBe(100);
    expect(result.steps.every((step) => step.done)).toBe(true);
  });

  it('keeps hidden entries and the hidden place as true or false', () => {
    const profile = cleanProfessionalProfile({
      experience: [{ title: 'Cashier', hidden: true }, { title: 'Manager', hidden: 'yes' }],
      education: [{ school: 'Lycée de Deido', hidden: true }],
      hideLocation: true,
    });
    expect(profile.experience.map((item) => item.hidden)).toEqual([true, false]);
    expect(profile.education[0].hidden).toBe(true);
    expect(profile.hideLocation).toBe(true);
    expect(cleanProfessionalProfile({}).hideLocation).toBe(false);
  });

  it('says why a short About does not count yet, and where to change it', () => {
    const about = (bio: string) => profileCompleteness(emptyProfessionalProfile(), { bio }).steps.find((step) => step.key === 'about')!;
    expect(about('')).toMatchObject({ done: false, label: 'Say who you are (About)', link: '/profile' });
    expect(about('I’m a businessman')).toMatchObject({ done: false, label: 'Write a little more in About (at least 30 characters)' });
    expect(about('I run a hardware shop in Akwa, Douala.').done).toBe(true);
    const steps = profileCompleteness(emptyProfessionalProfile(), {}).steps;
    expect(steps.find((step) => step.key === 'skills')!.link).toBe('/community/profile/edit');
  });

  it('lists current jobs first, then the most recent', () => {
    const sorted = sortExperience([
      { title: 'Old', organization: '', place: '', start: '2015-01', end: '2018-01', description: '' },
      { title: 'Current', organization: '', place: '', start: '2022-01', end: '', description: '' },
      { title: 'Recent', organization: '', place: '', start: '2018-02', end: '2021-12', description: '' },
    ]);
    expect(sorted.map((item) => item.title)).toEqual(['Current', 'Recent', 'Old']);
  });
});
