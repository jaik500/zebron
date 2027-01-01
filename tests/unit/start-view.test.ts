import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const index = readFileSync('src/index.html', 'utf8');
const script = /<script id="zb-start-view">([\s\S]*?)<\/script>/.exec(index)?.[1] ?? '';

const shown = (pathname: string): boolean => {
  const classes = new Set<string>();
  runInNewContext(script, { location: { pathname }, document: { documentElement: { classList: { add: (name: string) => classes.add(name) } } } });
  return classes.has('zb-start');
};

describe('what a page shows before the app has started (index.html)', () => {
  it('shows the bar and grey lines on pages the browser builds', () => {
    expect(script).not.toBe('');
    for (const path of ['/community', '/partner/org/abc/dashboard', '/admin', '/learning', '/jobs/my', '/test-center', '/booking', '/terms']) expect(shown(path), path).toBe(true);
  });

  it('shows nothing on pages with their own look', () => {
    for (const path of ['/', '/book/salon', '/kids', '/kids/memory', '/cm', '/cm/jeux', '/stories/one', '/t/org/tag']) expect(shown(path), path).toBe(false);
  });

  it('is inside app-root, so the app removes it, and is hidden from screen readers', () => {
    expect(index).toMatch(/<app-root><div id="zb-start" aria-hidden="true">.*<\/div><\/app-root>/);
  });
});
