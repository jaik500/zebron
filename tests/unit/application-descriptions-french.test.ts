import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { FRENCH } from '../../src/app/core/i18n/fr';
import { APPLICATION_DEFINITIONS } from '../../src/app/core/registries/application.registry';

/**
 * "Learn more" on the organization home page shows these texts through the
 * `t` pipe as variables, so the template scan (i18n-coverage.test.ts) cannot
 * see them: without French, people reading in French get English.
 */
const HOME_PAGE = 'src/app/features/partner/pages/partner-admin/partner-admin.component.ts';

const withoutFrench = (texts: string[]) => texts.filter((text) => !FRENCH[text]?.trim() || FRENCH[text] === text);

describe('application descriptions in French', () => {
  it('has French for every description in the application registry', () => {
    expect(withoutFrench(APPLICATION_DEFINITIONS.map((application) => application.description))).toEqual([]);
  });

  it('has French for the descriptions written in the organization home page', () => {
    const source = readFileSync(HOME_PAGE, 'utf8');
    const learning = source.match(/private cardDescription\([\s\S]*?\n {2}\}/)?.[0] ?? '';
    const learningTexts = [...learning.matchAll(/'([^'\n]+\.)'/g)].map((match) => match[1]);
    const cardTexts = [...source.matchAll(/\bdescription: '([^'\n]+)'/g)].map((match) => match[1]);

    // The home page was rewritten if these fail: point this test at the new place.
    expect(learningTexts).toHaveLength(3);
    expect(cardTexts.length).toBeGreaterThan(0);

    expect(withoutFrench([...learningTexts, ...cardTexts])).toEqual([]);
  });
});
