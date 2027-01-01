import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { FR_MEMBER } from '../../src/app/core/i18n/fr/member';

const page = readFileSync('src/app/features/jobs/pages/job-detail/job-detail.component.ts', 'utf8');
const bar = page.slice(page.indexOf('ACTION BAR'), page.indexOf('CONTENT\n'));

describe('the green bar of a job page', () => {
  it('starts with a My jobs link, before the title, Share, Save and Apply', () => {
    const link = /<a\s[^>]*routerLink="\/jobs\/my"[\s\S]*?<\/a>/.exec(bar);
    expect(link).not.toBeNull();
    expect(link![0]).toContain("{{ 'My jobs' | t }}");
    expect(link!.index).toBeLessThan(bar.indexOf('barJob.title'));
    expect(FR_MEMBER['My jobs']).toBe('Mes emplois');
  });

  it('says Postuler, not Appliquer, on the Apply button in French', () => {
    expect(bar).toContain("{{ 'Apply##for' | t }}");
    expect(bar).not.toContain("'Apply' | t");
  });

  it('shows the link at every width (no hiding class, no retired back arrow)', () => {
    const classes = /routerLink="\/jobs\/my"[\s\S]*?class="([^"]*)"/.exec(bar)![1].split(/\s+/);
    expect(classes).not.toContain('hidden');
    expect(classes).not.toContain('zb-back-nav');
    expect(bar).not.toContain('class="zb-back-nav');
  });
});
