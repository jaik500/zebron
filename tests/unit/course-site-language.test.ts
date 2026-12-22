import { describe, expect, it } from 'vitest';
import { inSiteLanguage, type Course } from '../../src/app/features/courses/course.model';
import { certificationsInSiteLanguage, type CertificationDefinition } from '../../src/app/features/courses/certification.service';

const course = (id: string, language: 'en' | 'fr' | '', translations: Course['translations'] = {}) =>
  ({ id, language, translations }) as Course;
const cert = (id: string, language: 'en' | 'fr' | '', translationOf = '') =>
  ({ id, language, translationOf }) as CertificationDefinition;

describe('courses follow the site language', () => {
  const catalog = [
    course('sales', 'en', { fr: 'sales-fr' }),
    course('sales-fr', 'fr', { en: 'sales' }),
    course('excel', ''),
    course('french-only', 'fr'),
  ];

  it('shows the English copy and every single-language course in English', () => {
    expect(inSiteLanguage(catalog, 'en').map((c) => c.id)).toEqual(['sales', 'excel', 'french-only']);
  });

  it('shows the French copy and every single-language course in French', () => {
    expect(inSiteLanguage(catalog, 'fr').map((c) => c.id)).toEqual(['sales-fr', 'excel', 'french-only']);
  });
});

describe('certifications follow the site language', () => {
  const list = [cert('sales-bd', ''), cert('sales-bd-fr', 'fr', 'sales-bd'), cert('cyber', '')];

  it('English: the original, not the French copy', () => {
    expect(certificationsInSiteLanguage(list, 'en').map((c) => c.id)).toEqual(['sales-bd', 'cyber']);
  });

  it('French: the French copy instead of the original; others stay', () => {
    expect(certificationsInSiteLanguage(list, 'fr').map((c) => c.id)).toEqual(['sales-bd-fr', 'cyber']);
  });
});
