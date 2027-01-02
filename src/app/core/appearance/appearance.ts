/**
 * Dark mode and personal color: the choices, and which pages follow them
 * (docs/ZEBRON-CONTEXT.md, "Colors on new pages").
 */

export type AppearanceMode = 'light' | 'dark' | 'system';

export interface Appearance {
  mode: AppearanceMode;
  /** One of APPEARANCE_ACCENTS: the same colors organizations choose from. */
  accent: string;
}

export const DEFAULT_APPEARANCE: Appearance = { mode: 'light', accent: 'teal' };

/** localStorage, read by src/index.html before the first paint: `mode:accent`. */
export const APPEARANCE_STORAGE_KEY = 'zebron.appearance';

export const APPEARANCE_MODES: readonly { key: AppearanceMode; label: string; icon: string }[] = [
  { key: 'light', label: 'Light', icon: 'light_mode' },
  { key: 'dark', label: 'Dark', icon: 'dark_mode' },
  { key: 'system', label: 'Same as my device', icon: 'devices' },
];

/** The swatch of each color. The shades the pages use are in styles/_appearance.scss. */
export const APPEARANCE_ACCENTS: readonly { key: string; label: string; color: string }[] = [
  { key: 'teal', label: 'Zebron teal', color: '#007979' },
  { key: 'blue', label: 'Blue', color: '#1d4ed8' },
  { key: 'cyan', label: 'Cyan', color: '#0e7490' },
  { key: 'purple', label: 'Purple', color: '#7e22ce' },
  { key: 'rose', label: 'Rose', color: '#be123c' },
  { key: 'orange', label: 'Orange', color: '#c2410c' },
  { key: 'green', label: 'Green', color: '#15803d' },
  { key: 'brown', label: 'Brown', color: '#8b4513' },
];

/**
 * Pages that follow the person's choice. Every other page is fully light and
 * teal, header and footer included, so nothing is ever half dark. Add an
 * area here only once all its pages are converted, and make the same change
 * in the script in src/index.html (tests/unit/appearance.test.ts checks it).
 * Never the public homepage.
 */
export const CONVERTED_PATHS = /^\/(community|market|shop|orders|companies|services|rewards|notifications|profile|courses|test-center|verify|jobs|find|resources|bootcamps|submit|knowledge|blog|support|contact|tax-calculator|kids|cm|apps|pricing|about|donate|search|faq|privacy|terms|policies|accessibility|login|register|organizations|admin\/insights)(?=[/?#]|$)/;

/**
 * Converted organization pages: they follow light and dark, and keep the
 * organization's color (_appearance.scss, html.zb-dark.zb-org-theme). The
 * same in src/index.html.
 */
export const CONVERTED_ORGANIZATION_PATHS = /^\/partner\/org\/[^/?#]+\/(?:inventory|work|shop-orders)(?=[/?#]|$)/;

export function followsAppearance(url: string): boolean {
  return CONVERTED_PATHS.test(url) || CONVERTED_ORGANIZATION_PATHS.test(url);
}

/** A saved choice made safe: anything unknown becomes the default. */
export function cleanAppearance(value: unknown): Appearance {
  const saved = (typeof value === 'object' && value !== null ? value : {}) as { mode?: unknown; accent?: unknown };
  return {
    mode: APPEARANCE_MODES.find((item) => item.key === saved.mode)?.key ?? DEFAULT_APPEARANCE.mode,
    accent: APPEARANCE_ACCENTS.find((item) => item.key === saved.accent)?.key ?? DEFAULT_APPEARANCE.accent,
  };
}

/** The classes of <html> for a choice on a page (styles/_appearance.scss). */
export function appearanceClasses(choice: Appearance, url: string, deviceIsDark: boolean): string[] {
  if (!followsAppearance(url)) return [];
  const classes: string[] = [];
  if (choice.mode === 'dark' || (choice.mode === 'system' && deviceIsDark)) classes.push('zb-dark');
  if (choice.accent !== DEFAULT_APPEARANCE.accent && CONVERTED_PATHS.test(url)) classes.push(`zb-accent-${choice.accent}`);
  return classes;
}
