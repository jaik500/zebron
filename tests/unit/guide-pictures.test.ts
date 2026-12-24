import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { GUIDE_ARTICLES } from '../../src/app/features/admin/pages/knowledge/guide-import/guide-articles';

const PICTURE = /!\[([^\]]*)\]\((\/images\/guide\/[^\s)]+)\)/g;

function documents(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? documents(join(folder, entry.name)) : entry.name.endsWith('.md') ? [join(folder, entry.name)] : []);
}

const texts = [
  ...GUIDE_ARTICLES.map((article) => ({ name: article.slug, french: false, text: article.content })),
  ...documents('docs/library').map((path) => ({ name: path, french: path.endsWith('.fr.md'), text: readFileSync(path, 'utf8') })),
];

describe('Pictures in articles, manuals and training guides', () => {
  it('exist, are small, say what they show and are in the language of the text', () => {
    let found = 0;
    for (const { name, french, text } of texts) {
      for (const [, caption, path] of text.matchAll(PICTURE)) {
        found += 1;
        const file = join('public', path);
        expect(existsSync(file), `${name}: ${path}`).toBe(true);
        expect(statSync(file).size, path).toBeLessThan(150 * 1024);
        expect(caption.trim(), `${name}: ${path}`).not.toBe('');
        expect(path.includes('.fr.'), `${name}: ${path}`).toBe(french);
      }
    }
    expect(found).toBeGreaterThan(0);
  });
});
