import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * What every page downloads before it shows anything: the files reached from
 * src/main.ts by ordinary (static) imports. One import in the wrong place puts
 * a whole library or a page's data in front of every visitor on a slow phone.
 */
const ROOT = process.cwd();
/** In app.ts only inside @defer: the compiler loads these after the page is ready. */
const DEFERRED = /support-assistant\.component|chat-call-panel\.component|appointment-reminder\.component|demo-band\.component/;

/** The names a file imports or re-exports while running (types are removed by the compiler). */
function staticImports(source: string): string[] {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const found: string[] = [];
  for (const match of code.matchAll(/^\s*(?:import|export)\s+(?!type\b)(?:[\w*\s{},$]+?\s+from\s+)?['"]([^'"]+)['"]/gm)) found.push(match[1]);
  return found;
}

function startupCode(entry = 'src/main.ts'): { files: Map<string, string | null>; packages: Map<string, string> } {
  const files = new Map<string, string | null>([[join(ROOT, entry), null]]);
  const packages = new Map<string, string>();
  for (const [file] of files) {
    for (const name of staticImports(readFileSync(file, 'utf8'))) {
      if (file.endsWith('app.ts') && DEFERRED.test(name)) continue;
      if (!name.startsWith('.')) {
        if (!packages.has(name)) packages.set(name, file);
        continue;
      }
      const path = [`${join(dirname(file), name)}.ts`, join(dirname(file), name, 'index.ts')].find((candidate) => existsSync(candidate));
      if (path && !files.has(path)) files.set(path, file);
    }
  }
  return { files, packages };
}

const startup = startupCode();
const short = (file: string) => relative(ROOT, file).replaceAll('\\', '/');

describe('the code every page downloads at startup', () => {
  it('is followed from main.ts', () => {
    const names = [...startup.files.keys()].map(short);
    expect(names).toContain('src/app/app.routes.ts');
    expect(names).toContain('src/app/core/services/firebase-config.ts');
    expect(names.length).toBeGreaterThan(80);
  });

  it.each(['firebase/storage', 'firebase/app-check', 'firebase/messaging', '@angular/forms', 'jspdf', 'xlsx', 'pdfjs-dist'])('leaves out %s', (name) => {
    expect(startup.packages.has(name) ? `imported by ${short(startup.packages.get(name)!)}` : 'not at startup').toBe('not at startup');
  });

  it("leaves out the pages and their data: routes load them with import()", () => {
    const pages = [...startup.files].filter(([file]) =>
      /\.(resolver|resolvers|store)\.ts$|resource-topic-drafts|kids-games\.ts$|pricing\.service/.test(file) && !/organization-context\.store/.test(file),
    );
    expect(pages.map(([file, from]) => `${short(file)} (imported by ${from ? short(from) : ''})`)).toEqual([]);
  });

  it.each([
    ['src/app/features/knowledge/public-knowledge.component.ts', 'jspdf'],
    ['src/app/features/knowledge/public-knowledge-article.component.ts', 'jspdf'],
    ['src/app/features/home/pages/home/home.component.ts', 'firebase/storage'],
  ])('%s shows without %s', (page, name) => {
    const { packages } = startupCode(page);
    expect(packages.has(name) ? `imported by ${short(packages.get(name)!)}` : 'not with the page').toBe('not with the page');
  });

  it('starts App Check before the first request, if its key is set', () => {
    const config = readFileSync('src/app/core/services/firebase-config.ts', 'utf8');
    const key = /export const APP_CHECK_SITE_KEY = '([^']*)'/.exec(config);
    expect(key).not.toBeNull();
    if (key![1]) {
      expect(config).toMatch(/^import \{ startAppCheck \} from '\.\/app-check';/m);
      expect(config).toMatch(/^startAppCheck\(firebaseApp, APP_CHECK_SITE_KEY\);/m);
    }
  });
});
