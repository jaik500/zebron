import { describe, expect, it } from 'vitest';

import {
  MAX_DIRECTORY_WORDS,
  directoryCountry,
  directoryEntry,
  normaliseText as serverNormalise,
  sameEntry,
  searchWords as serverWords,
  wordStarts,
} from '../../functions/src/people-directory-policy';
import {
  matchesWords,
  normaliseText,
  readDirectoryEntry,
  searchPlan,
  searchWords,
  suggestionSkills,
  hiddenFromViewer,
} from '../../src/app/features/community/models/people-directory';

/** The people directory (network plan step 1c): the server's index and the app's search. */
describe('People directory', () => {
  const profile = {
    displayName: 'Marie-Claire Ngo Éboa',
    firstName: 'Marie-Claire',
    lastName: 'Ngo Éboa',
    city: 'Douala',
    currentCountry: 'Cameroun',
    headline: 'Développeuse Angular · Fintech',
    skills: ['Angular', 'C++', 'Node.js', 'Comptabilité'],
    openTo: ['freelance'],
  };

  it('reads text the same way in the app and on the server', () => {
    for (const text of ['  Éric  N\'Diaye ', 'C++ / C#', 'Node.js, React.', 'Yaoundé', 'ÉTATS-UNIS', '']) {
      expect(normaliseText(text)).toBe(serverNormalise(text));
      expect(searchWords(text)).toEqual(serverWords(text));
    }
    expect(searchWords('C++ / C# Node.js.')).toEqual(['c++', 'c#', 'node.js']);
    expect(normaliseText('  Éric  ')).toBe('eric');
  });

  it('indexes names from 2 letters and the rest from 3', () => {
    expect(wordStarts('marie', 2)).toEqual(['ma', 'mar', 'mari', 'marie']);
    expect(wordStarts('ab', 3)).toEqual(['ab']);
    const entry = directoryEntry(profile);
    for (const word of ['ma', 'marie', 'claire', 'ngo', 'eboa', 'dou', 'douala', 'cameroun', 'cameroon', 'cm', 'ang', 'angular', 'c++', 'node.js', 'comptabilite', 'compta', 'developpeuse', 'fintech']) {
      expect(entry.words, word).toContain(word);
    }
    expect(entry.words).not.toContain('do');
  });

  it('fills the filters', () => {
    const entry = directoryEntry(profile);
    expect(entry).toMatchObject({ listed: true, country: 'CM', city: 'douala', freelance: true, jobs: false });
    expect(entry.skills).toEqual(['angular', 'c++', 'node.js', 'comptabilite']);
    expect(directoryCountry('United States')).toBe('US');
    expect(directoryCountry('Republique du Cameroun')).toBe('CM');
    expect(directoryCountry('France')).toBe('FR');
  });

  it('leaves out members with no name or who hid themselves', () => {
    expect(directoryEntry({ ...profile, hiddenFromPeople: true }).listed).toBe(false);
    expect(directoryEntry({ ...profile, displayName: '  ' }).listed).toBe(false);
    expect(directoryEntry({}).listed).toBe(false);
  });

  it('does not let members find someone by a place they hid', () => {
    const entry = directoryEntry({ ...profile, hideLocation: true });
    expect(entry).toMatchObject({ country: '', city: '' });
    for (const word of ['douala', 'cameroun', 'cm']) expect(entry.words).not.toContain(word);
    expect(entry.words).toContain('angular');
  });

  it('keeps the word list within bounds', () => {
    const many = directoryEntry({ ...profile, skills: Array.from({ length: 50 }, (_, i) => `competence${i} longuement${i}`) });
    expect(many.words.length).toBeLessThanOrEqual(MAX_DIRECTORY_WORDS);
    expect(new Set(many.words).size).toBe(many.words.length);
    expect(many.words.slice(0, 3)).toEqual(['ma', 'mar', 'mari']);
  });

  it('writes only when the entry changes', () => {
    const entry = directoryEntry(profile);
    expect(sameEntry(JSON.parse(JSON.stringify(entry)), entry)).toBe(true);
    expect(sameEntry({ ...entry, city: 'yaounde' }, entry)).toBe(false);
    expect(sameEntry(undefined, entry)).toBe(false);
  });

  it('asks Firestore for the longest word and checks the others', () => {
    expect(searchPlan('')).toEqual({ queryWord: null, words: [] });
    expect(searchPlan('Angular Douala dev')).toEqual({ queryWord: 'angular', words: ['angular', 'douala', 'dev'] });
    const entry = directoryEntry(profile);
    expect(matchesWords(entry, searchPlan('Angular Douala').words)).toBe(true);
    expect(matchesWords(entry, searchPlan('marie compta').words)).toBe(true);
    expect(matchesWords(entry, searchPlan('angular yaounde').words)).toBe(false);
    expect(matchesWords(null, ['angular'])).toBe(false);
    expect(matchesWords(null, [])).toBe(true);
  });

  it('reads the stored entry safely', () => {
    expect(readDirectoryEntry(undefined)).toBeNull();
    expect(readDirectoryEntry({ listed: true, words: ['a', 3], country: 7 })).toEqual({
      listed: true, country: '', city: '', words: ['a'], skills: [], jobs: false, freelance: false, restricted: false,
    });
    expect(suggestionSkills(['Angular', 'angular', 'Comptabilité', ...Array.from({ length: 20 }, (_, i) => `s${i}`)])).toHaveLength(10);
  });

  it('Restricted Network: restricted members do not find each other', () => {
    const restricted = { listed: true, country: '', city: '', words: [], skills: [], jobs: false, freelance: false, restricted: true };
    const regular = { ...restricted, restricted: false };
    expect(hiddenFromViewer(true, 'me', { id: 'other', directory: restricted })).toBe(true);
    expect(hiddenFromViewer(true, 'me', { id: 'me', directory: restricted })).toBe(false);
    expect(hiddenFromViewer(true, 'me', { id: 'other', directory: regular })).toBe(false);
    expect(hiddenFromViewer(false, 'me', { id: 'other', directory: restricted })).toBe(false);
    expect(hiddenFromViewer(true, 'me', { id: 'other', directory: null })).toBe(false);
    // The server keeps the flag; an old entry without it is written again, so queries can filter on it.
    expect(directoryEntry(profile, true).restricted).toBe(true);
    expect(directoryEntry(profile).restricted).toBe(false);
    const { restricted: _flag, ...old } = directoryEntry(profile);
    expect(sameEntry(old, directoryEntry(profile))).toBe(false); // written once with restricted: false
    expect(sameEntry(old, directoryEntry(profile, true))).toBe(false);
  });
});
