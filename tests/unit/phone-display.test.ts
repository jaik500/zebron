import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(`src/app/features/${file}`, 'utf8');

describe('pages on a phone', () => {
  it('blog: the cards never get wider than the screen', () => {
    const grid = /<div class="([^"]*)">\s*@for \(post of store\.otherPosts\(\)/.exec(read('blog/pages/blog-feed.component.ts'));
    expect(grid?.[1].split(' ')).toContain('grid-cols-1');
  });

  it('job board: the filters take two lines on a phone in every language', () => {
    const page = read('jobs/pages/job-board/job-board.component.ts');
    const filters = page.slice(page.indexOf('<!-- Filters -->'), page.indexOf('@if (store.loading()'));
    const lines = filters.split('<div class="flex w-full min-w-0 items-center gap-2 sm:contents">');
    expect(lines).toHaveLength(3);
    expect(lines[1].match(/<select/g)).toHaveLength(2);
    expect(lines[2]).toContain('id="job-category"');
    expect(lines[2].indexOf('Saved jobs and alerts')).toBeLessThan(lines[2].indexOf('</div>'));
    expect(page).toMatch(/'h-8 min-w-0 [^']*\btruncate\b/);
  });

  it('Knowledge Center: grey cards keep the place of the articles while they load', () => {
    const page = read('knowledge/public-knowledge.component.ts');
    expect(page).toMatch(/@if \(loading\(\)\) \{[\s\S]*?@for \(card of placeholders[\s\S]*?\} @else if \(filtered\(\)/);
    expect(page).toContain('} @else if (loading()) {');
    expect(page).toContain('@if (!loading() && !signedIn())');
  });
});
