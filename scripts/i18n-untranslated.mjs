#!/usr/bin/env node
/**
 * Lists the app's own text that is not translated into French.
 *
 *   node scripts/i18n-untranslated.mjs            summary by area, then by file
 *   node scripts/i18n-untranslated.mjs --details  every string with its line
 *   node scripts/i18n-untranslated.mjs --json     machine-readable
 *   node scripts/i18n-untranslated.mjs --area "Public pages"
 *
 * "hard-coded" = English in a template that does not go through the `t` pipe.
 * "missing"    = text passed to `t` that has no French entry in core/i18n/fr.
 * "dynamic"   = a label made in TypeScript shown without t ({{ option.label }}): check it
 *              and add | t plus French where it is the app's own text (--dynamic lists them).
 * Mark text that must stay as it is (code, names) with translate="no".
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { scanApp } from './lib/i18n-scan.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const areaFilter = args.includes('--area') ? args[args.indexOf('--area') + 1] : null;
const { rows } = scanApp(root);
const shown = areaFilter ? rows.filter((row) => row.area === areaFilter) : rows;

if (args.includes('--json')) {
  console.log(JSON.stringify(shown, null, 2));
  process.exit(0);
}

const byArea = new Map();
for (const row of shown) {
  const area = byArea.get(row.area) ?? { files: 0, hardCoded: 0, missing: 0, dynamic: 0, rows: [] };
  area.files++;
  area.hardCoded += row.hardCoded.length;
  area.missing += row.missing.length;
  area.dynamic += row.dynamic.length;
  area.rows.push(row);
  byArea.set(row.area, area);
}

console.log('Untranslated text by area (hard-coded English / text sent to t with no French / labels from TypeScript without t):\n');
for (const [name, area] of [...byArea].sort((a, b) => b[1].hardCoded + b[1].missing - (a[1].hardCoded + a[1].missing))) {
  console.log(`${name.padEnd(36)} ${String(area.files).padStart(4)} files  ${String(area.hardCoded).padStart(5)} hard-coded  ${String(area.missing).padStart(5)} missing  ${String(area.dynamic).padStart(5)} dynamic`);
}
console.log('');
for (const [name, area] of byArea) {
  console.log(`## ${name}`);
  for (const row of area.rows.sort((a, b) => b.hardCoded.length + b.missing.length - (a.hardCoded.length + a.missing.length))) {
    console.log(`  ${row.file}  (${row.hardCoded.length} hard-coded, ${row.missing.length} missing)`);
    if (args.includes('--details')) {
      for (const item of row.hardCoded) console.log(`      ${row.file}:${item.line}  ${item.kind}  ${JSON.stringify(item.text)}`);
      for (const item of row.missing) console.log(`      ${row.file}:${item.line}  missing  ${JSON.stringify(item.text)}`);
    }
    if (args.includes('--dynamic')) {
      for (const item of row.dynamic) console.log(`      ${row.file}:${item.line}  dynamic  ${item.text}`);
    }
  }
  console.log('');
}
