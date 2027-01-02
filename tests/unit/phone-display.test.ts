import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (file: string) => readFileSync(`src/app/features/${file}`, 'utf8');

describe('pages on a phone', () => {
  it('blog: the cards never get wider than the screen', () => {
    const grid = /<div class="([^"]*)">\s*@for \(post of store\.otherPosts\(\)/.exec(read('blog/pages/blog-feed.component.ts'));
    expect(grid?.[1].split(' ')).toContain('grid-cols-1');
  });

  it('Knowledge Center: grey cards keep the place of the articles while they load', () => {
    const page = read('knowledge/public-knowledge.component.ts');
    expect(page).toMatch(/@if \(loading\(\)\) \{[\s\S]*?@for \(card of placeholders[\s\S]*?\} @else if \(filtered\(\)/);
    expect(page).toContain('} @else if (loading()) {');
    expect(page).toContain('@if (!loading() && !signedIn())');
  });
});
