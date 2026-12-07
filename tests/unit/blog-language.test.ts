import { describe, expect, it } from 'vitest';

import { blogLanguage, inReaderLanguage, translationGroup, translationIn } from '../../src/app/features/blog/blog.model';

/** One article, a French and an English post: readers see one (blog.model.ts). */
describe('Blog languages', () => {
  const post = (id: string, language: '' | 'en' | 'fr', translationOf: string | null = null) => ({ id, language, translationOf });
  const passportEn = post('travelling-with-a-cameroonian-passport-2026', 'en');
  const passportFr = post('voyager-avec-un-passeport-camerounais-2026', 'fr', passportEn.id);
  const enOnly = post('dmv-job-market', 'en');
  const frOnly = post('rond-point-deido', 'fr');
  const unset = post('old-post', '');
  const posts = [passportFr, passportEn, enOnly, frOnly, unset];

  it('shows each article once, in the reader’s language', () => {
    expect(inReaderLanguage(posts, 'fr').map((p) => p.id)).toEqual([passportFr.id, enOnly.id, frOnly.id, unset.id]);
    expect(inReaderLanguage(posts, 'en').map((p) => p.id)).toEqual([passportEn.id, enOnly.id, frOnly.id, unset.id]);
  });

  it('keeps both when neither is in the reader’s language', () => {
    expect(inReaderLanguage(posts, 'es').map((p) => p.id)).toEqual(posts.map((p) => p.id));
  });

  it('groups a post with its translation, from either side', () => {
    expect(translationGroup(passportEn)).toBe(passportEn.id);
    expect(translationGroup(passportFr)).toBe(passportEn.id);
    expect(translationIn(passportEn, posts, 'fr')?.id).toBe(passportFr.id);
    expect(translationIn(passportFr, posts, 'en')?.id).toBe(passportEn.id);
    expect(translationIn(passportFr, posts, 'fr')).toBeNull();
    expect(translationIn(enOnly, posts, 'fr')).toBeNull();
  });

  it('reads the language safely', () => {
    expect(blogLanguage('fr')).toBe('fr');
    expect(blogLanguage('FR')).toBe('');
    expect(blogLanguage(undefined)).toBe('');
  });
});
