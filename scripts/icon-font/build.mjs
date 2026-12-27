/**
 * Makes Zebron's own icon file: Google's Material Icons (Apache License 2.0,
 * MaterialIcons.woff2 here, version 145) cut down to the icons Zebron uses.
 *
 * Run it when tests/unit/icon-font.test.ts says an icon is missing:
 *
 *   npm install --prefix <a temporary folder> --ignore-scripts subset-font@2.10.0
 *   node scripts/icon-font/build.mjs <that folder>
 *
 * It writes public/fonts/zebron-icons.<hash>.woff2 and icons.json (every name
 * in Google's file, and the names kept), and puts the new address in
 * src/index.html. Commit all of them.
 *
 * A name is kept when it appears as a word in quotes or inside <mat-icon> in
 * src, scripts or functions/src: a few too many, never one too few.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const tool = process.argv[2];
if (!tool) throw new Error('Give the folder where subset-font is installed (see the top of this file).');
const load = createRequire(join(resolve(tool), 'package.json'));
const subsetFont = load('subset-font');
const { convert } = load('fontverter');

const source = readFileSync(join(here, 'MaterialIcons.woff2'));
const font = await convert(source, 'truetype');
const u16 = (at) => font.readUInt16BE(at);
const u32 = (at) => font.readUInt32BE(at);
const table = (name) => {
  for (let i = 0; i < u16(4); i++) {
    const at = 12 + i * 16;
    if (font.toString('latin1', at, at + 4) === name) return u32(at + 8);
  }
  throw new Error(`No ${name} table.`);
};

/** Glyph → code points (cmap format 12). */
const cmap = table('cmap');
const codes = new Map();
for (let i = 0; i < u16(cmap + 2); i++) {
  const at = cmap + u32(cmap + 4 + i * 8 + 4);
  if (u16(at) !== 12) continue;
  for (let g = 0; g < u32(at + 12); g++) {
    const group = at + 16 + g * 12;
    for (let c = u32(group); c <= u32(group + 4); c++) {
      const glyph = u32(group + 8) + c - u32(group);
      codes.set(glyph, (codes.get(glyph) ?? new Set()).add(c));
    }
  }
}
const letter = (glyph) => String.fromCodePoint([...(codes.get(glyph) ?? [63])].find((c) => c < 128) ?? 63);

/** Name → glyph: the names are ligatures (GSUB lookup type 4, one subtable). */
const gsub = table('GSUB');
const lookups = gsub + u16(gsub + 8);
const lookup = lookups + u16(lookups + 2);
if (u16(lookups) !== 1 || u16(lookup) !== 4 || u16(lookup + 4) !== 1) throw new Error('Unexpected GSUB table.');
const sub = lookup + u16(lookup + 6);
const coverage = sub + u16(sub + 2);
const first = [];
if (u16(coverage) === 1) for (let i = 0; i < u16(coverage + 2); i++) first.push(u16(coverage + 4 + i * 2));
else for (let r = 0; r < u16(coverage + 2); r++) for (let g = u16(coverage + 4 + r * 6); g <= u16(coverage + 6 + r * 6); g++) first.push(g);
const icons = new Map();
for (let s = 0; s < u16(sub + 4); s++) {
  const set = sub + u16(sub + 6 + s * 2);
  for (let l = 0; l < u16(set); l++) {
    const at = set + u16(set + 2 + l * 2);
    let name = letter(first[s]);
    for (let c = 1; c < u16(at + 2); c++) name += letter(u16(at + 4 + (c - 1) * 2));
    icons.set(name, u16(at));
  }
}

const files = (folder) => readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
  const path = join(folder, entry.name);
  if (entry.isDirectory()) return ['node_modules', 'icon-font'].includes(entry.name) ? [] : files(path);
  return /\.(ts|html|mjs|js|json)$/.test(entry.name) && entry.name !== 'guide-articles.ts' ? [path] : [];
});
const used = new Set();
for (const folder of ['src', 'scripts', 'functions/src']) for (const path of files(join(root, folder))) {
  const text = readFileSync(path, 'utf8');
  for (const [, name] of text.matchAll(/["'`>\s]([a-z0-9_]{2,40})(?=["'`<\s])/g)) {
    if (!icons.has(name) || used.has(name)) continue;
    if (new RegExp(`(["'\`])${name}\\1|<mat-icon[^>]*>\\s*${name}\\s*<|class="material-icons[^>]*>\\s*${name}\\s*<`).test(text)) used.add(name);
  }
}

const kept = [...used].sort();
const text = 'abcdefghijklmnopqrstuvwxyz0123456789_ ' + kept.map((name) => {
  const code = [...(codes.get(icons.get(name)) ?? [])].find((c) => c > 127);
  if (!code) throw new Error(`${name} has no code point.`);
  return String.fromCodePoint(code);
}).join('');
// Without layout closure: only ligatures whose icon is in the text are kept.
const small = await subsetFont(source, text, { targetFormat: 'woff2', noLayoutClosure: true });

const file = `zebron-icons.${createHash('sha256').update(small).digest('hex').slice(0, 10)}.woff2`;
const fonts = join(root, 'public/fonts');
for (const old of readdirSync(fonts)) if (/^zebron-icons\.[0-9a-f]{10}\.woff2$/.test(old)) rmSync(join(fonts, old));
writeFileSync(join(fonts, file), small);
writeFileSync(join(here, 'icons.json'), JSON.stringify({ file, kept, all: [...icons.keys()].sort() }) + '\n');
const index = join(root, 'src/index.html');
writeFileSync(index, readFileSync(index, 'utf8').replace(/zebron-icons\.[0-9a-f]{10}\.woff2/g, file));
console.log(`${file}: ${kept.length} of ${icons.size} icons, ${(small.length / 1024).toFixed(1)} KB (was ${(source.length / 1024).toFixed(1)} KB).`);
