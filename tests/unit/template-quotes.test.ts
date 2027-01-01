import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

// @ts-expect-error: plain JavaScript helper shared with scripts/i18n-untranslated.mjs
import { scanFile } from '../../scripts/lib/i18n-scan.mjs';

type Item = { text: string; line: number };

/**
 * An apostrophe inside quoted text in an inline template needs two
 * backslashes (\\u0027). With one, people see the code itself:
 * {{ 'Ticked courses appear on your organization's Courses pages.' | t }}
 * These samples check the finder; i18n-coverage.test.ts runs it on the whole app.
 */
describe('Quotes in templates', () => {
  const folder = mkdtempSync(join(tmpdir(), 'template-quotes-'));
  afterAll(() => rmSync(folder, { recursive: true, force: true }));

  const broken = (template: string): Item[] => {
    const file = join(folder, 'sample.component.ts');
    writeFileSync(file, `@Component({ template: \`${template}\` }) class Sample {}`);
    return scanFile(file).broken;
  };

  it.each([
    ['text', String.raw`<p>{{ 'Your organization\u0027s courses' | t }}</p>`],
    ['text, escaped quote', String.raw`<p>{{ 'Your organization\'s courses' | t }}</p>`],
    ['an attribute with braces', String.raw`<p title="{{ 'Your organization\u0027s courses' | t }}"></p>`],
    ['a bound attribute', String.raw`<p [title]="'Your organization\u0027s courses' | t"></p>`],
    ['text inside a block', String.raw`@if (open) { <p>{{ 'Your organization\u0027s courses' | t }}</p> }`],
  ])('finds the mistake in %s', (_where, template) => {
    expect(broken(template)).not.toEqual([]);
  });

  it.each([
    ['two backslashes', String.raw`<p [title]="'Your organization\\u0027s courses' | t">{{ 'Your organization\\u0027s courses' | t }}</p>`],
    ['double quotes', String.raw`<p>{{ "Your organization\u0027s courses" | t }}</p>`],
  ])('accepts %s', (_how, template) => {
    expect(broken(template)).toEqual([]);
  });
});
