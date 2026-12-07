#!/usr/bin/env node
/**
 * Builds the Partnerships template library used by Business Operations
 * (/admin/business → Partnerships) from the formal documents:
 *
 *   docs/library/03-business-operations/partnerships/*.md      the templates (edit these)
 *   src/app/features/business/partnerships/partnership-templates.generated.ts
 *                                                               generated: do not edit
 *
 * Each template keeps its metadata (front matter) and the text between
 * <!-- template:start --> and <!-- template:end -->, which is what the
 * generator fills in. The lawyers' notes and revision history stay in the
 * document only.
 *
 * Usage:
 *   node scripts/build-partnership-templates.mjs           write the generated file
 *   node scripts/build-partnership-templates.mjs --check   fail if it is out of date
 *
 * Test: tests/unit/partnership-templates.test.ts.
 */
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SOURCE_DIR = resolve(ROOT, 'docs/library/03-business-operations/partnerships');
export const OUTPUT_FILE = resolve(ROOT, 'src/app/features/business/partnerships/partnership-templates.generated.ts');

/** Front matter (simple `key: value` lines) and the template text of one document. */
export function parseTemplateDocument(text, fileName) {
  const normalized = text.replace(/\r\n/g, '\n');
  const front = /^---\n([\s\S]*?)\n---\n/.exec(normalized);
  if (!front) throw new Error(`${fileName}: no front matter`);

  const meta = {};
  for (const line of front[1].split('\n')) {
    const match = /^([a-z_]+):\s*(.*)$/.exec(line);
    if (match) meta[match[1]] = match[2].replace(/^"(.*)"$/, '$1').trim();
  }

  const body = /<!-- template:start -->\n([\s\S]*?)\n<!-- template:end -->/.exec(normalized);
  if (!body) throw new Error(`${fileName}: no template:start / template:end markers`);

  const usedFor = /\*\*Used for:\*\* (.*)$/m.exec(normalized);

  for (const field of ['id', 'title', 'version', 'status', 'category', 'template_key', 'kind']) {
    if (!meta[field]) throw new Error(`${fileName}: missing ${field}`);
  }

  return {
    id: meta.id,
    key: meta.template_key,
    title: meta.title,
    category: meta.category,
    kind: meta.kind,
    version: meta.version,
    status: meta.status,
    usedFor: usedFor ? usedFor[1].trim() : '',
    file: `docs/library/03-business-operations/partnerships/${fileName}`,
    body: body[1].trim(),
  };
}

export function readTemplates(dir = SOURCE_DIR) {
  return readdirSync(dir)
    .filter((name) => name.endsWith('.md') && !name.endsWith('.fr.md'))
    .sort()
    .map((name) => parseTemplateDocument(readFileSync(resolve(dir, name), 'utf8'), name));
}

export function renderGenerated(templates) {
  return `// Generated from docs/library/03-business-operations/partnerships by
// scripts/build-partnership-templates.mjs. Do not edit: edit the documents,
// then run node scripts/build-partnership-templates.mjs.
import type { PartnershipTemplateSource } from './partnership-template.engine';

export const PARTNERSHIP_TEMPLATES: readonly PartnershipTemplateSource[] = ${JSON.stringify(templates, null, 2)};
`;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const output = renderGenerated(readTemplates());
  if (process.argv.includes('--check')) {
    const current = existsSync(OUTPUT_FILE) ? readFileSync(OUTPUT_FILE, 'utf8').replace(/\r\n/g, '\n') : '';
    if (current !== output) {
      console.error('partnership-templates.generated.ts is out of date: run node scripts/build-partnership-templates.mjs');
      process.exit(1);
    }
    console.log('Partnership templates are up to date.');
  } else {
    writeFileSync(OUTPUT_FILE, output);
    console.log(`Wrote ${OUTPUT_FILE}`);
  }
}
