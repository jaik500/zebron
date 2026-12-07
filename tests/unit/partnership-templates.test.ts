import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

// @ts-expect-error: plain JavaScript build script without type declarations.
import { readTemplates, renderGenerated, OUTPUT_FILE } from '../../scripts/build-partnership-templates.mjs';

import {
  applyChoices,
  fillPlaceholders,
  generateDraft,
  templateChoices,
  templatePlaceholders,
} from '../../src/app/features/business/partnerships/partnership-template.engine';
import { PARTNERSHIP_TEMPLATES } from '../../src/app/features/business/partnerships/partnership-templates.generated';
import {
  CHOICE_QUESTIONS,
  ENGAGEMENT_TYPES,
  PARTNERSHIP_CATEGORIES,
  SENSITIVE_TEMPLATE_KEYS,
  findTemplate,
} from '../../src/app/features/business/partnerships/partnership-catalog';
import {
  daysUntilExpiry,
  needsRenewal,
  nextDocumentNumber,
} from '../../src/app/features/business/partnerships/partnership-agreement.model';
import {
  canSeeAgreement,
  cleanAgreement,
  isAgreementFilePath,
} from '../../functions/src/partnerships-policy';

const RIGHTS = [
  'Copyright in the original work',
  'Name, image and voice',
  'Editing, translating, excerpting and republishing',
  'Commercial and promotional use',
  'Embedding versus downloading or re-uploading',
  'Third-party material',
];

describe('Partnership template engine', () => {
  const body = [
    'Between Zebron and [Participant name], [Participant',
    'organization].',
    '',
    '<!-- if review=yes -->',
    '*[Option: reviews]* The Participant reviews within [Review period].',
    '<!-- endif -->',
    '<!-- if review=no -->',
    '*[Option: no review]* No review.',
    '<!-- endif -->',
    '',
    '- [ ] I agree. [Lawyer: confirm]',
    '| Cell | <!-- if paid=yes -->Paid [Compensation].<!-- endif --><!-- if paid=no -->Unpaid.<!-- endif --> |',
  ].join('\n');

  it('finds placeholders across line breaks, without check boxes, option labels or lawyer notes', () => {
    expect(templatePlaceholders(body)).toEqual(['Participant name', 'Participant organization', 'Review period', 'Compensation']);
  });

  it('finds the choices and their values', () => {
    expect(templateChoices(body)).toEqual([
      { key: 'review', values: ['yes', 'no'] },
      { key: 'paid', values: ['yes', 'no'] },
    ]);
  });

  it('keeps only the chosen option, without its label', () => {
    const result = applyChoices(body, { review: 'no', paid: 'no' });
    expect(result).toContain('No review.');
    expect(result).not.toContain('reviews within');
    expect(result).not.toContain('[Option:');
    expect(result).toContain('| Cell | Unpaid. |');
    expect(result).not.toContain('<!--');
  });

  it('keeps every option, labelled, while no choice is made', () => {
    const result = applyChoices(body, {});
    expect(result).toContain('*[Option: reviews]*');
    expect(result).toContain('*[Option: no review]*');
  });

  it('fills the placeholders that have a value and leaves the others in brackets', () => {
    const filled = fillPlaceholders(body, { 'Participant name': 'Ada N.', 'Participant organization': ' ' });
    expect(filled).toContain('Between Zebron and Ada N., [Participant organization].');
    expect(filled).toContain('[Lawyer: confirm]');
    expect(filled).toContain('- [ ] I agree.');
  });

  it('marks a generated draft as not approved and counts what is missing', () => {
    const draft = generateDraft(
      { id: 'ZEB-OPS-AGR-999', title: 'Test', version: '0.1', status: 'Draft', body },
      { review: 'yes', paid: 'no' },
      { 'Participant name': 'Ada N.' },
      '2026-12-07',
    );
    expect(draft.text).toContain('DRAFT: this template has not yet been approved');
    expect(draft.missing).toEqual(['Participant organization', 'Review period']);
  });
});

describe('Partnership template library', () => {
  it('is generated from the current documents', () => {
    const current = readFileSync(OUTPUT_FILE, 'utf8').replace(/\r\n/g, '\n');
    expect(current).toBe(renderGenerated(readTemplates()));
  });

  it('has the six categories with the templates asked for, and the outreach kit', () => {
    const count = (category: string) => PARTNERSHIP_TEMPLATES.filter((t) => t.category === category).length;
    expect(count('content')).toBe(4);
    expect(count('media')).toBe(5);
    expect(count('corporate')).toBe(5);
    expect(count('sponsorship')).toBe(5);
    expect(count('contributors')).toBe(5);
    expect(count('technology')).toBe(5);
    expect(count('outreach')).toBe(4);
    for (const template of PARTNERSHIP_TEMPLATES) {
      expect(PARTNERSHIP_CATEGORIES.map((c) => c.key)).toContain(template.category);
    }
  });

  it('gives every template unique IDs and keys, a draft status and the six rights', () => {
    expect(new Set(PARTNERSHIP_TEMPLATES.map((t) => t.id)).size).toBe(PARTNERSHIP_TEMPLATES.length);
    expect(new Set(PARTNERSHIP_TEMPLATES.map((t) => t.key)).size).toBe(PARTNERSHIP_TEMPLATES.length);
    for (const template of PARTNERSHIP_TEMPLATES) {
      expect(template.id).toMatch(/^ZEB-OPS-(AGR|COM)-\d{3}$/);
      expect(template.status).toBe('Draft');
      expect(template.body).toContain('## Rights granted');
      for (const right of RIGHTS) expect(template.body, `${template.id}: ${right}`).toContain(right);
      expect(template.body).toMatch(/\[[A-Z][^\]]+\]/);
    }
  });

  it('balances every option block, and every choice has a question', () => {
    for (const template of PARTNERSHIP_TEMPLATES) {
      const opens = template.body.match(/<!-- if /g)?.length ?? 0;
      const closes = template.body.match(/<!-- endif -->/g)?.length ?? 0;
      expect(opens, template.id).toBe(closes);
      for (const choice of templateChoices(template.body)) {
        expect(CHOICE_QUESTIONS[choice.key], `${template.id}: ${choice.key}`).toBeDefined();
        for (const value of choice.values) expect(CHOICE_QUESTIONS[choice.key].values[value]).toBeDefined();
      }
    }
  });

  it('links the partners DPA to the existing data processing agreement', () => {
    expect(findTemplate('data-processing-agreement-partners')?.body).toContain(
      'docs/library/01-platform/ZEB-PLT-SEC-003-data-processing-agreement.md',
    );
  });

  it('asks the interview questions: name, organization, topic, format, publication, compensation, review, excerpts', () => {
    const interview = ENGAGEMENT_TYPES.find((type) => type.key === 'interview')!;
    const template = findTemplate(interview.templateKey)!;
    const placeholders = templatePlaceholders(template.body);
    for (const question of ['Participant name', 'Participant organization', 'Interview topic', 'Recording format', 'Publication channels']) {
      expect(interview.questions).toContain(question);
      expect(placeholders).toContain(question);
    }
    expect(templateChoices(template.body).map((c) => c.key)).toEqual(
      expect.arrayContaining(['review', 'excerpts', 'compensation']),
    );
    expect(SENSITIVE_TEMPLATE_KEYS).toContain(interview.templateKey);
  });

  it('points every engagement type and sensitive key at a real template', () => {
    for (const type of ENGAGEMENT_TYPES) {
      expect(findTemplate(type.templateKey), type.key).toBeDefined();
      for (const related of type.related) expect(findTemplate(related), related).toBeDefined();
    }
    for (const key of SENSITIVE_TEMPLATE_KEYS) expect(findTemplate(key), key).toBeDefined();
  });

  it('registers every template in the document register', () => {
    const register = readFileSync('docs/library/REGISTER.md', 'utf8');
    for (const template of PARTNERSHIP_TEMPLATES) {
      expect(register, template.id).toContain(template.id);
      expect(register).toContain(template.file.replace('docs/library/', ''));
    }
  });
});

describe('Partnership agreement records', () => {
  const now = new Date(2026, 11, 7, 10);
  const on = (year: number, month: number, day: number) =>
    `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  it('counts days until expiry', () => {
    expect(daysUntilExpiry({ expiryDate: on(2026, 12, 17) }, now)).toBe(10);
    expect(daysUntilExpiry({ expiryDate: on(2026, 12, 1) }, now)).toBe(-6);
    expect(daysUntilExpiry({ expiryDate: null }, now)).toBeNull();
  });

  it('flags active or signed agreements that expire within 60 days', () => {
    expect(needsRenewal({ status: 'active', expiryDate: on(2027, 1, 15) }, 60, now)).toBe(true);
    expect(needsRenewal({ status: 'active', expiryDate: on(2027, 6, 1) }, 60, now)).toBe(false);
    expect(needsRenewal({ status: 'draft', expiryDate: on(2026, 12, 10) }, 60, now)).toBe(false);
    expect(needsRenewal({ status: 'signed', expiryDate: null }, 60, now)).toBe(false);
  });

  it('suggests the next document number for the year', () => {
    expect(nextDocumentNumber([], 2026)).toBe('ZEB-PA-2026-0001');
    expect(nextDocumentNumber(['ZEB-PA-2026-0007', 'ZEB-PA-2025-0042', 'custom'], 2026)).toBe('ZEB-PA-2026-0008');
  });
});

describe('Partnership agreement checks on the server', () => {
  const valid = {
    documentNumber: ' ZEB-PA-2026-0001 ',
    agreementType: 'Interview consent and release',
    counterpartyName: 'Ada N.',
    application: 'rondconnect',
    status: 'draft',
    restricted: true,
    accessUids: ['other-admin'],
    expiryDate: '2027-06-30',
    hacked: 'ignored',
  };

  it('keeps the author on a restricted agreement and drops unknown fields', () => {
    const clean = cleanAgreement(valid, 'me');
    expect(clean.accessUids).toEqual(['me', 'other-admin']);
    expect(clean.documentNumber).toBe('ZEB-PA-2026-0001');
    expect(clean.expiryDate).toBe('2027-06-30');
    expect(clean).not.toHaveProperty('hacked');
    expect(cleanAgreement({ ...valid, restricted: false }, 'me').accessUids).toEqual([]);
  });

  it('refuses invalid agreements', () => {
    expect(() => cleanAgreement({ ...valid, status: 'approved-by-me' }, 'me')).toThrow();
    expect(() => cleanAgreement({ ...valid, counterpartyName: '' }, 'me')).toThrow();
    expect(() => cleanAgreement({ ...valid, restricted: 'no' }, 'me')).toThrow();
    expect(() => cleanAgreement({ ...valid, expiryDate: '30/06/2027' }, 'me')).toThrow();
    expect(() => cleanAgreement({ ...valid, accessUids: Array.from({ length: 25 }, (_, i) => 'u' + i) }, 'me')).toThrow();
  });

  it('shows a restricted agreement only to the people named on it', () => {
    expect(canSeeAgreement({ restricted: false, accessUids: [] }, 'anyone')).toBe(true);
    expect(canSeeAgreement({ restricted: true, accessUids: ['me'] }, 'me')).toBe(true);
    expect(canSeeAgreement({ restricted: true, accessUids: ['me'] }, 'other')).toBe(false);
    expect(canSeeAgreement(undefined, 'me')).toBe(false);
  });

  it('accepts only files inside the agreement folder', () => {
    expect(isAgreementFilePath('partnership-agreements/a1/1-signed.pdf', 'a1')).toBe(true);
    expect(isAgreementFilePath('partnership-agreements/a2/1-signed.pdf', 'a1')).toBe(false);
    expect(isAgreementFilePath('partnership-agreements/a1/x/1.pdf', 'a1')).toBe(false);
    expect(isAgreementFilePath('partnership-agreements/a1/', 'a1')).toBe(false);
  });
});
