import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { RE2JS } from '../../tools/re2js/index.js';

/**
 * package.json replaces `re2js`, which Firestore brings into what every page
 * downloads, with tools/re2js. That is safe only while Firestore uses it for
 * nothing but the pattern functions of pipelines, which Zebron does not use.
 * If a test here fails after a Firebase update: see tools/re2js/README.md.
 */
const DIST = 'node_modules/@firebase/firestore/dist';
const PATTERN_CLASSES = ['CoreLike', 'CoreRegexContains', 'CoreRegexMatch'];

/** The readable (not shortened) copy of Firestore: the class around each use of re2js. */
function usesInFirestore(): string[] {
  const uses: string[] = [];
  for (const file of readdirSync(DIST).filter((name) => name.endsWith('.node.cjs.js'))) {
    let around = 'outside a class';
    for (const line of readFileSync(join(DIST, file), 'utf8').split('\n')) {
      const start = /^(?:class|(?:async )?function\*?) (\w+)/.exec(line);
      if (start) around = start[1];
      if (/^}/.test(line)) around = 'outside a class';
      if (/\bre2js\b/.test(line) && !/^(?:var re2js = )?require\('re2js'\);/.test(line)) uses.push(around);
    }
  }
  return uses;
}

describe('the stand-in for re2js', () => {
  it('takes the place of re2js everywhere', () => {
    const { devDependencies, overrides } = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(devDependencies.re2js).toBe('file:tools/re2js');
    expect(overrides.re2js).toBe('$re2js');
  });

  it('is used by Firestore only for the pattern functions of pipelines', () => {
    expect(usesInFirestore().sort()).toEqual(PATTERN_CLASSES);
  });

  it('is not used by more of the browser copy of Firestore either', () => {
    const browser = readdirSync(DIST).filter((name) => name.endsWith('.esm.js')).map((name) => readFileSync(join(DIST, name), 'utf8')).join('\n');
    const name = /import \{ ?RE2JS as ([\w$]+) ?\} from ?["']re2js["']/.exec(browser)?.[1] ?? 'RE2JS';
    const uses = browser.split(`${name}.`).length - 1;
    expect(uses).toBe(PATTERN_CLASSES.length);
  });

  it('fails with a clear error and never answers a match', () => {
    const shown = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => (RE2JS as unknown as { compile(pattern: string): unknown }).compile('a')).toThrow(/re2js is replaced by tools\/re2js/);
    expect(() => new RE2JS()).toThrow(/re2js is replaced by tools\/re2js/);
    expect(shown).toHaveBeenCalledTimes(2);
    shown.mockRestore();
  });

  it('stays unused: Zebron has no Firestore pipelines', () => {
    const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.ts'));
    expect(files.filter((name) => readFileSync(join('src', name), 'utf8').includes('firestore/pipelines'))).toEqual([]);
  }, 120_000); // reads every source file: slow on a busy computer
});
