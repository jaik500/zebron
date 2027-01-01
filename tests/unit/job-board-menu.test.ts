import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { FR_COMMON } from '../../src/app/core/i18n/fr/common';
import { FR_MEMBER } from '../../src/app/core/i18n/fr/member';
import { FR_NETWORK } from '../../src/app/core/i18n/fr/network';

const page = readFileSync('src/app/features/jobs/pages/job-board/job-board.component.ts', 'utf8');
const header = page.slice(page.indexOf('<header'), page.indexOf('</header>'));
const menu = header.slice(header.indexOf('<mat-menu'), header.indexOf('</mat-menu>'));

describe('the ⋮ menu of the job board', () => {
  it('sits in the green bar, after the search box, with a name, at every width', () => {
    const button = /<button[^>]*\[matMenuTriggerFor\]="boardMenu"[^>]*>/.exec(header);
    expect(button).not.toBeNull();
    expect(button!.index).toBeGreaterThan(header.indexOf('</form>'));
    expect(button![0]).toContain(`[attr.aria-label]="'More' | t"`);
    expect(button![0]).toContain(`[title]="'More' | t"`);
    expect(/\bclass="([^"]*)"/.exec(button![0])![1].split(/\s+/)).not.toContain('hidden');
  });

  it('holds the views, a line, then My jobs', () => {
    const views = menu.indexOf('option of viewOptions');
    const divider = menu.indexOf('<mat-divider');
    const myJobs = menu.indexOf('routerLink="/jobs/my"');
    expect(views).toBeGreaterThan(-1);
    expect(divider).toBeGreaterThan(views);
    expect(myJobs).toBeGreaterThan(divider);
    expect(menu).toContain('role="menuitemradio"');
    expect(menu).toContain('[attr.aria-checked]="view() === option.value"');
    expect(menu).toContain("{{ 'My jobs' | t }}");
  });

  it('puts the check mark after the word (an icon outside the text goes to the front)', () => {
    expect(menu).toMatch(/<span class="flex items-center">\s*<span [^>]*>\{\{ option\.label \| t \}\}<\/span>\s*@if \([^)]*\) === option\.value\) \{\s*<mat-icon[^>]*>check<\/mat-icon>\s*\}\s*<\/span>/);
  });

  it('is the only view switch in the page itself, and keeps the saved choice', () => {
    expect(page.match(/\(click\)="setView\(/g)).toHaveLength(1);
    expect(page).toContain("const VIEW_KEY = 'zebron.jobBoard.view'");
  });

  it('draws the list first, like the server, and uses the saved choice after the first drawing', () => {
    expect(page).toContain("protected readonly view = signal<'list' | 'cards'>('list');");
    expect(page).toContain('afterNextRender(() => this.view.set(this.savedView()))');
  });

  it('is in French too', () => {
    expect(FR_COMMON['List']).toBe('Liste');
    expect(FR_COMMON['Cards']).toBe('Cartes');
    expect(FR_NETWORK['More']).toBe('Plus');
    expect(FR_MEMBER['My jobs']).toBe('Mes emplois');
  });
});
