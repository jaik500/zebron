import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Article, blog and lesson text is styled in each page; its colors must follow dark mode. */
const PROSE = /::ng-deep \.(knowledge-body|blog-prose|blog-preview|md-preview|course-prose)\b/;
const CODE_BLOCK = / pre( code)?( ?,.*)? \{/; // dark in both modes

function sources(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sources(join(folder, entry.name)) : entry.name.endsWith('.ts') ? [join(folder, entry.name)] : []);
}

describe('Text of articles, blog posts and lessons in dark mode', () => {
  it('uses named colors, never a fixed one', () => {
    let lines = 0;
    const fixed: string[] = [];
    for (const file of sources('src/app')) {
      readFileSync(file, 'utf8').split('\n').forEach((line, index) => {
        if (!PROSE.test(line) || CODE_BLOCK.test(line)) return;
        lines += 1;
        if (/#[0-9a-f]{3,8}\b|: ?white\b/i.test(line.replace(/var\([^)]*\)/g, ''))) fixed.push(`${file}:${index + 1} ${line.trim()}`);
      });
    }
    expect(lines).toBeGreaterThan(50);
    expect(fixed).toEqual([]);
  });
});
