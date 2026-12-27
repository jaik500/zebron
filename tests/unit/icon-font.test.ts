import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Zebron sends its own small icon file (scripts/icon-font/build.mjs). An icon
 * that is not in it shows as a word, so every icon used must be in the file.
 */
const { file, kept, all } = JSON.parse(readFileSync('scripts/icon-font/icons.json', 'utf8')) as { file: string; kept: string[]; all: string[] };
const inFile = new Set(kept);
const official = new Set(all);

const files = (folder: string): string[] => readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
  const path = join(folder, entry.name);
  if (entry.isDirectory()) return files(path);
  return /\.(ts|html)$/.test(entry.name) && entry.name !== 'guide-articles.ts' ? [path] : [];
});
const sources = files('src').map((path) => ({ path, text: readFileSync(path, 'utf8') }));

describe('icon file', () => {
  it('has every icon written in the code', () => {
    const missing = new Set<string>();
    for (const { path, text } of sources) {
      const names: string[] = [];
      for (const [, body] of text.matchAll(/<mat-icon\b[^>]*>([^<]*)<\/mat-icon/g)) {
        const plain = body.trim();
        if (/^[a-z0-9_]+$/.test(plain)) names.push(plain);
        // {{ open() ? 'expand_less' : 'expand_more' }}: the results, not what is compared.
        else for (const [, name] of body.matchAll(/[?:]\s*'([a-z0-9_]+)'/g)) names.push(name);
      }
      for (const [, name] of text.matchAll(/\b(?:icon|[a-z]\w*Icon)\??\s*[:=]\s*["']([a-z0-9_]+)["']/g)) names.push(name);
      // Names returned by functions: two words joined by _ are icons in practice.
      for (const [, name] of text.matchAll(/["'`]([a-z0-9]+(?:_[a-z0-9]+)+)["'`]/g)) if (official.has(name)) names.push(name);
      // Some values are drawn as pictures instead: @case ('resources') { <svg …
      for (const name of names) if (!inFile.has(name) && !text.includes(`@case ('${name}')`)) missing.add(`${name} (${official.has(name) ? 'run scripts/icon-font/build.mjs' : 'no such icon, choose another'}): ${path}`);
    }
    expect([...missing]).toEqual([]);
  });

  it('is the file the page loads, and stays small', () => {
    const index = readFileSync('src/index.html', 'utf8');
    expect(index).toContain(`url('/fonts/${file}')`);
    expect(index).not.toMatch(/rel="preload"[^>]*zebron-icons/); // it delays the first text
    expect(index).not.toContain('family=Material+Icons');
    expect(readdirSync('public/fonts')).toEqual([file]);
    expect(statSync(join('public/fonts', file)).size).toBeLessThan(60 * 1024);
  });
});
