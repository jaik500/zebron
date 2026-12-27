import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const index = readFileSync('src/index.html', 'utf8');
const script = /<script id="zb-home-wait">([\s\S]*?)<\/script>/.exec(index)?.[1] ?? '';

/** Runs the script of index.html as one visitor: does the home page wait for the app? */
const waits = (visitor: { path?: string; saved?: Record<string, string>; language?: string; timeZone?: string; blocked?: boolean }) => {
  const classes = new Set<string>();
  let timer: (() => void) | null = null;
  runInNewContext(script, {
    location: { pathname: visitor.path ?? '/' },
    navigator: { language: visitor.language ?? 'en-US' },
    Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: visitor.timeZone ?? 'America/New_York' }) }) },
    localStorage: {
      getItem: (key: string) => {
        if (visitor.blocked) throw new Error('blocked');
        return visitor.saved?.[key] ?? null;
      },
    },
    document: { documentElement: { classList: { add: (name: string) => classes.add(name), remove: (name: string) => classes.delete(name) } } },
    setTimeout: (run: () => void) => (timer = run),
  });
  const waiting = classes.has('zb-home-wait');
  // An app that never starts still leaves a page to read.
  (timer as (() => void) | null)?.();
  expect(classes.size).toBe(0);
  return waiting;
};

describe('first view of the home page (index.html)', () => {
  it('shows the page from the server at once to a visitor outside Cameroon', () => {
    expect(script).not.toBe('');
    expect(waits({})).toBe(false);
    expect(waits({ language: 'es-ES' })).toBe(false); // Zebron shows English
    expect(waits({ saved: { 'zebron.country': 'US' }, timeZone: 'Africa/Douala' })).toBe(false);
    expect(waits({ blocked: true })).toBe(false);
  });

  it('waits when the visitor will see something else', () => {
    expect(waits({ timeZone: 'Africa/Douala' })).toBe(true);
    expect(waits({ saved: { 'zebron.country': 'CM' } })).toBe(true);
    expect(waits({ saved: { 'zebron.ipCountry': 'CM' } })).toBe(true);
    expect(waits({ language: 'fr-FR' })).toBe(true);
    expect(waits({ saved: { 'zebron.language': 'fr' } })).toBe(true);
    expect(waits({ saved: { 'zebron.language': 'en-US' }, language: 'fr-FR' })).toBe(false);
    expect(waits({ saved: { 'zebron.signedIn': '1' } })).toBe(true);
  });

  it('never hides another page', () => {
    for (const path of ['/cm', '/stories', '/login']) expect(waits({ path, timeZone: 'Africa/Douala', language: 'fr' })).toBe(false);
  });

  it('is shown again by the app after the first page', () => {
    expect(index).toContain('html.zb-home-wait app-root { visibility: hidden; }');
    expect(readFileSync('src/app/app.ts', 'utf8')).toContain("classList.remove('zb-home-wait')");
  });
});

describe('opening animation of the home page', () => {
  it('moves the words without hiding them first', () => {
    const page = readFileSync('src/app/features/home/pages/home/home.component.ts', 'utf8');
    const rise = /@keyframes home-rise \{([\s\S]*?\})\s*\}/.exec(page)?.[1] ?? '';
    expect(rise).toContain('translateY');
    expect(rise).not.toContain('opacity');
  });
});
