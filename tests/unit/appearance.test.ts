import { readFileSync, readdirSync, statSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

// The branding file reads Firebase's setup when it loads; only its colors matter here.
vi.mock('../../src/app/core/services/firebase-config', () => ({ firestore: {}, firebaseAuth: {}, firebaseStorage: {} }));

import {
  APPEARANCE_ACCENTS,
  APPEARANCE_STORAGE_KEY,
  appearanceClasses,
  cleanAppearance,
  followsAppearance,
} from '../../src/app/core/appearance/appearance';
import { ACCENT_PRESETS } from '../../src/app/features/partner/branding/organization-branding';

const scss = readFileSync('src/styles/_appearance.scss', 'utf8');
const index = readFileSync('src/index.html', 'utf8');

/** The shades in _appearance.scss: base, dark, end, text, light. */
const shades = Object.fromEntries(
  [...scss.matchAll(/'(\w+)': \((#\w{6}), (#\w{6}), (#\w{6}), (#\w{6}), (#\w{6})\)/g)].map(([, key, base, dark, end, text, light]) => [key, { base, dark, end, text, light }]),
);
const dark = Object.fromEntries([...scss.matchAll(/\$dark-([\w-]+): (#\w{6});/g)].map(([, name, value]) => [name, value]));

// ---------- Color math (WCAG contrast; CSS color-mix in oklab) ----------
type Rgb = [number, number, number];
const linear = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as Rgb;
const toOklab = ([r, g, b]: Rgb): Rgb => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const fromOklab = ([L, a, b]: Rgb): Rgb => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
};
const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const mix = (first: string, share: number, second: string): Rgb => {
  const a = toOklab(linear(first));
  const b = toOklab(linear(second));
  return fromOklab(a.map((v, i) => v * share + b[i] * (1 - share)) as Rgb);
};
const contrast = (a: string | Rgb, b: string | Rgb) => {
  const [x, y] = [a, b].map((c) => luminance(typeof c === 'string' ? linear(c) : c)).sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe('colors', () => {
  it('are the same as the organization colors', () => {
    expect(APPEARANCE_ACCENTS.map(({ key, color }) => ({ key, color }))).toEqual(ACCENT_PRESETS.map(({ key, base }) => ({ key, color: base })));
    for (const preset of ACCENT_PRESETS) {
      expect(shades[preset.key], preset.key).toMatchObject({ base: preset.base, dark: preset.dark, end: preset.end });
    }
  });

  it.each(APPEARANCE_ACCENTS.map((accent) => accent.key))('%s is readable in light and dark (WCAG AA, 4.5:1)', (key) => {
    const { base, dark: darker, text, light } = shades[key];
    const checks: [string, number][] = [
      ['white on a button', contrast('#ffffff', base)],
      ['white on a button, pointer over it', contrast('#ffffff', darker)],
      ['link on white', contrast(text, '#ffffff')],
      ['link on a tinted box', contrast(text, mix(base, 0.1, '#ffffff'))],
      ['dark: link on the page', contrast(light, dark['page'])],
      ['dark: link on a card', contrast(light, dark['card'])],
      ['dark: link on a raised box', contrast(light, dark['raised'])],
      ['dark: link on a tinted box', contrast(light, mix(light, 0.16, dark['card']))],
      ['dark: text on a tinted box', contrast(dark['text'], mix(light, 0.24, dark['card']))],
    ];
    for (const [name, value] of checks) expect(value, name).toBeGreaterThanOrEqual(4.5);
  });

  it('dark text and status colors are readable', () => {
    for (const text of ['text', 'text-soft', 'text-faint']) {
      for (const surface of ['page', 'card', 'raised']) expect(contrast(dark[text], dark[surface]), `${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
    const status = [...scss.matchAll(/'(\w+)': \((#\w{6}), (#\w{6}), (#\w{6}), (#\w{6})\)/g)];
    expect(status.length).toBe(15);
    for (const [, name, text, box, strongBox] of status) {
      for (const surface of [box, strongBox, dark['card'], dark['raised']]) expect(contrast(text, surface), `${name} on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('choice', () => {
  it('cleans what is saved', () => {
    expect(cleanAppearance(null)).toEqual({ mode: 'light', accent: 'teal' });
    expect(cleanAppearance({ mode: 'dark', accent: 'purple', other: 1 })).toEqual({ mode: 'dark', accent: 'purple' });
    expect(cleanAppearance({ mode: 'night', accent: '#ff0000' })).toEqual({ mode: 'light', accent: 'teal' });
  });

  it('applies only on converted pages', () => {
    for (const url of ['/community', '/community/post/abc', '/community?tab=following', '/market/123', '/companies/acme/jobs', '/services', '/rewards/me', '/notifications', '/partner/org/acme/work/team', '/profile#settings', '/courses/abc/lesson/1', '/test-center/practice', '/jobs', '/jobs/123', '/resources?type=x', '/blog/post', '/knowledge', '/cm', '/cm/jeux', '/login', '/organizations/apply', '/support/tickets/1', '/verify/ABC', '/admin/insights', '/partner/org/acme/inventory', '/partner/org/acme/inventory/item/1?x=1']) {
      expect(followsAppearance(url), url).toBe(true);
    }
    for (const url of ['/', '', '/admin/market', '/admin/jobs', '/partner/org/acme/community', '/partner/org/acme/courses', '/partner/org/acme/inventory-x', '/communitys', '/cmx', '/jobsite', '/book/zebron', '/dashboard']) {
      expect(followsAppearance(url), url).toBe(false);
    }
  });
});

describe('script in index.html', () => {
  const script = /<script id="zb-appearance">([\s\S]*?)<\/script>/.exec(index)?.[1] ?? '';

  const run = (path: string, saved: string | null, deviceIsDark: boolean) => {
    const classes: string[] = [];
    runInNewContext(script, {
      location: { pathname: path },
      localStorage: { getItem: (key: string) => (key === APPEARANCE_STORAGE_KEY ? saved : null) },
      window: { matchMedia: () => ({ matches: deviceIsDark }) },
      document: { documentElement: { classList: { add: (name: string) => classes.push(name) } } },
    });
    return classes;
  };

  it('sets the same classes as the service', () => {
    expect(script).not.toBe('');
    for (const path of ['/', '/community', '/community/chat', '/market', '/companies', '/services', '/rewards', '/notifications', '/profile', '/jobs', '/courses', '/cm', '/login', '/communitys', '/book/zebron', '/admin', '/partner/org/x/community', '/partner/org/x/inventory', '/partner/org/x/inventory/scan']) {
      for (const mode of ['light', 'dark', 'system', 'wrong']) {
        for (const accent of [...APPEARANCE_ACCENTS.map((item) => item.key), 'pink']) {
          for (const deviceIsDark of [false, true]) {
            expect(run(path, `${mode}:${accent}`, deviceIsDark), `${path} ${mode}:${accent}`).toEqual(appearanceClasses(cleanAppearance({ mode, accent }), path, deviceIsDark));
          }
        }
      }
      expect(run(path, null, true)).toEqual([]);
    }
  });
});

describe('converted pages', () => {
  const FOLDERS = ['community', 'market', 'companies', 'services', 'rewards', 'notifications', 'work', 'profile', 'courses', 'coding-lab', 'documents', 'careers', 'test-center', 'jobs', 'resources', 'bootcamps', 'submissions', 'knowledge', 'blog', 'support', 'contact', 'tax-pay-calculator', 'kids', 'cameroon', 'apps', 'about', 'donate', 'search', 'faq', 'privacy', 'terms', 'policies', 'accessibility', 'auth', 'organizations', 'inventory'].map((name) => `src/app/features/${name}`);
  const SHARED = ['src/app/shared/components', 'src/app/core/components', 'src/app/shared/polls', 'src/app/shared/text-format', 'src/app/features/support/assistant', 'src/app/shared/list-filter'];
  /**
   * The same in both modes on purpose: logos (Facebook, WhatsApp, the
   * Cameroon flag), pale text and bright accents on the navy and dark teal
   * bands, the bands themselves, and the code editor.
   */
  const ALLOWED = [
    '#ef9f27', '#ba7517', '#1877f2', '#166fe0', '#25d366', '#128c7e', '#ce1126', '#fcd116', '#007a5e',
    '#7cc242', '#8ed957', '#0a4058', '#7ed6d1', '#e8f4f4', '#7fb8b9', '#b8d1d3',
    '#12bfc3', '#3fd3d6', '#89d7b7', '#55c7c7', '#7dd3d3', '#004242', '#00575a',
    '#06141c', '#081822', '#0b1f2a', '#0f2b38',
  ];

  const files = (path: string): string[] => (statSync(path).isFile() ? [path] : readdirSync(path).flatMap((name) => files(`${path}/${name}`))).filter((file) => file.endsWith('.ts'));

  it('use named colors, so nothing stays light in dark mode', () => {
    const wrong: string[] = [];
    for (const file of [...FOLDERS, ...SHARED].flatMap(files)) {
      for (const [match, hex] of readFileSync(file, 'utf8').matchAll(/(?:bg|text|border(?:-[trblxy])?|divide|ring|from|via|to|accent)-\[(#[0-9a-fA-F]{3,8})\]/g)) {
        if (!ALLOWED.includes(hex.toLowerCase())) wrong.push(`${file}: ${match}`);
      }
    }
    // Fix: node scripts/convert-colors.mjs <file>
    expect(wrong).toEqual([]);
  });
});
