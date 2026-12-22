/**
 * Dark mode and personal color: replaces fixed colors in Tailwind classes
 * (text-[#007979]) with the named colors of src/styles/_appearance-tokens.scss
 * (text-brand), which dark mode, a person's color and an organization's color
 * can change. Run it on an area when converting it (docs/DARK-MODE-PLAN.md):
 *
 *   node scripts/convert-colors.mjs src/app/features/blog [more files or folders]
 *
 * It prints the fixed colors it doesn't know: choose a named color for each,
 * or leave it when it must look the same everywhere (a logo, a photo overlay).
 * Safe to run again. Then add the area's address to CONVERTED_PATHS
 * (core/appearance/appearance.ts) and check its pages in both modes.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const group = (token, ...hexes) => hexes.map((hex) => [hex, token]);

/** Named color for each fixed color, whatever it paints. */
const ANY = Object.fromEntries([
  ...group('brand', '#007979', '#087f80', '#0a8c86', '#008c8c', '#00857f', '#008989'),
  ...group('brand-dark', '#006666', '#00686a', '#006b6b', '#006464', '#066d6e', '#035b5b', '#00605f', '#005f66', '#035e5e', '#236f50'),
  ...group('brand-via', '#00706f', '#167f86'),
  ...group('brand-end', '#2a835f', '#256b78'),
  ...group('navy', '#032d42'),
  ...group('navy-light', '#04425f', '#06445f'),
]);

/** Pale colors: only as backgrounds. As text they sit on a dark band and stay. */
const BACKGROUND = Object.fromEntries([
  ...group('brand-soft', '#e5f4f4', '#e8f4f4', '#e5f0f0', '#e6f0f4', '#d3ecec', '#eaf7f7', '#e6f4f4'),
  ...group('brand-line-soft', '#d5ecec'),
  ...group('brand-faint', '#f3fafa', '#f2fafa'),
  ...group('canvas', '#f1f6f6', '#f3f8f8', '#f7fafa', '#f6fafa', '#f4fafa', '#f7fbfb', '#e5eeef', '#f4f8f8'),
  ...group('brand-line-soft', '#d6e6e7'),
  ...group('amber-50', '#fff8ec', '#fff7ed', '#fffbef'),
  ...group('amber-100', '#fff1d6'),
  ...group('amber-700', '#b26a00'),
  ...group('green-700', '#1f7a43'),
  ...group('green-800', '#186537'),
  ...group('rose-700', '#be123c'),
  ...group('red-600', '#d92d20'),
]);

const BORDER = Object.fromEntries([
  ...group('brand-line', '#b8d1d3', '#9fd3d3', '#c9e5e5'),
  ...group('brand-line-soft', '#d6e6e7', '#e5f4f4', '#e3eeef', '#e5eeef', '#e3eeee', '#d8e5e8', '#e8f0f1', '#eef3f3'),
  ...group('amber-200', '#f0d9a8'),
  ...group('amber-700', '#b26a00'),
]);

const TEXT = Object.fromEntries([
  ...group('navy', '#043b3b'),
  ...group('ink', '#32505a', '#1f3a44'),
  ...group('ink-soft', '#475d66', '#476a76'),
  ...group('ink-faint', '#6b7d84', '#6f8b92', '#5c7780', '#8a9ba1', '#8a9aa0'),
  ...group('amber-700', '#b26a00'),
  ...group('amber-800', '#8a5200'),
  ...group('amber-900', '#7c2d12'),
]);

const BY_ROLE = { bg: BACKGROUND, text: TEXT, border: BORDER, divide: BORDER };

/** White that lies over a dark band or a photo: it stays white in dark mode. */
const OVERLAY_WHITE = /(?<![\w-])(!?)bg-white\/(5|10|15|20|25|30)(?!\d)/g;

const FIXED =
  /(?<!\w)(bg|text|border(?:-[trblxy])?|divide|ring|from|via|to|accent|fill|stroke|outline|caret)-\[(#[0-9a-fA-F]{6})\]/g;

export function convertColors(source, unknown = new Set()) {
  return source
    .replace(FIXED, (match, property, hex) => {
      const key = hex.toLowerCase();
      const token = BY_ROLE[property.replace(/-[trblxy]$/, '')]?.[key] ?? ANY[key];
      if (!token) {
        unknown.add(`${property}-[${key}]`);
        return match;
      }
      return `${property}-${token}`;
    })
    .replace(OVERLAY_WHITE, '$1bg-always-white/$2')
    .replace(/(?<![\w-])(!?)(border|ring)-white(?![\w/-])/g, '$1$2-card');
}

function filesIn(path) {
  if (statSync(path).isFile()) return [path];
  return readdirSync(path)
    .flatMap((name) => filesIn(`${path}/${name}`))
    .filter((file) => /\.(ts|html)$/.test(file) && !/\.(spec|model)\.ts$/.test(file));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const unknown = new Set();
  let changed = 0;
  for (const file of process.argv.slice(2).flatMap(filesIn)) {
    const before = readFileSync(file, 'utf8');
    const after = convertColors(before, unknown);
    if (after !== before) {
      writeFileSync(file, after);
      changed += 1;
    }
  }
  console.log(`${changed} file(s) changed.`);
  if (unknown.size) console.log(`Left as they are:\n  ${[...unknown].sort().join('\n  ')}`);
}
