#!/usr/bin/env node
/**
 * One-off helper: wraps hard-coded English in component templates with the
 * `t` pipe and adds TranslatePipe to the component's imports.
 *
 *   node scripts/i18n-wrap-templates.mjs <file-or-folder> [...] [--dry]
 *
 *   Text            ->  {{ 'Text' | t }}
 *   Hi {{ name }}!  ->  {{ 'Hi {0}!' | t: [name] }}
 *   {{ a ? 'X' : 'Y' }}        ->  {{ (a ? 'X' : 'Y') | t }}
 *   placeholder="Search"       ->  [placeholder]="'Search' | t"
 *   aria-label="Close"         ->  [attr.aria-label]="'Close' | t"
 *
 * Text it cannot rewrite safely (joined with +, containing < > { } @ or a
 * backslash) is left for a person; scripts/i18n-untranslated.mjs still lists it.
 * Add the French for the new keys in src/app/core/i18n/fr afterwards.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';
import { parseTemplate } from '@angular/compiler';

import { looksLikeWords } from './lib/i18n-scan.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pipeFile = join(root, 'src/app/core/i18n/translate.pipe');
const VISIBLE = new Set(['matTooltip', 'placeholder', 'title', 'aria-label', 'alt', 'label', 'aria-description']);
const ATTR_ONLY = new Set(['aria-label', 'aria-description']);
const args = process.argv.slice(2);
const dry = args.includes('--dry');
// A static matTooltip on a component without MatTooltip does nothing; binding it would not compile.
let fileHasTooltip = false;

function files(path, out = []) {
  const info = statSync(path);
  if (info.isDirectory()) for (const name of readdirSync(path)) files(join(path, name), out);
  else if (path.endsWith('.ts') && !path.endsWith('.spec.ts')) out.push(path);
  return out;
}

// The template sits in a TS template literal, so the backslash that escapes a
// quote for Angular must itself be escaped: \\' in the file is \' in the template.
const quote = (text) => `'${text.replace(/'/g, "\\\\'")}'`;
const unsafe = (text) => /[<>{}@\\]|`/.test(text);
const collapse = (text) => text.replace(/\s+/g, ' ').trim();

/** Literals in an expression that are visible text and not translated. Returns null when it cannot be rewritten. */
function untranslatedLiterals(ast) {
  let found = 0;
  let blocked = false;
  const visit = (node, underT, visible) => {
    if (!node || typeof node !== 'object') return;
    const kind = node.constructor?.name;
    if (kind === 'ASTWithSource') return visit(node.ast, underT, visible);
    if (kind === 'BindingPipe') {
      visit(node.exp, underT || node.name === 't', visible);
      return;
    }
    if (kind === 'LiteralPrimitive') {
      if (visible && !underT && typeof node.value === 'string' && looksLikeWords(node.value)) found++;
      return;
    }
    if (kind === 'Conditional') {
      visit(node.condition, underT, false);
      visit(node.trueExp, underT, visible);
      visit(node.falseExp, underT, visible);
      return;
    }
    if (kind === 'Binary') {
      if (node.operation === '+') {
        const before = found;
        visit(node.left, underT, visible);
        visit(node.right, underT, visible);
        if (found > before) blocked = true;
      } else if (['||', '??'].includes(node.operation)) {
        visit(node.left, underT, false);
        visit(node.right, underT, visible);
      }
      return;
    }
    if (kind === 'TemplateLiteral') {
      if ((node.elements ?? []).some((e) => looksLikeWords(e.text ?? ''))) blocked = true;
      return;
    }
    if (kind === 'PrefixNot' || kind === 'Call' || kind === 'SafeCall' || kind === 'PropertyRead' || kind === 'SafePropertyRead' || kind === 'KeyedRead') return;
    if (kind === 'ParenthesizedExpression') return visit(node.expression, underT, visible);
  };
  visit(ast, false, true);
  return blocked ? null : found;
}

function rewriteTemplate(raw, file) {
  let parsed;
  try {
    parsed = parseTemplate(raw, file, { preserveWhitespaces: true });
  } catch {
    return { text: raw, count: 0 };
  }
  if (parsed.errors?.length) return { text: raw, count: 0 };
  const edits = [];
  const seen = new Set();
  const walk = (node, skip) => {
    if (!node || typeof node !== 'object' || seen.has(node)) return;
    seen.add(node);
    const kind = node.constructor?.name ?? '';
    if (/^Comment/.test(kind)) return;
    if (/^Element/.test(kind)) {
      if (['code', 'pre', 'script', 'style', 'svg', 'kbd', 'samp', 'mat-icon'].includes(node.name) || node.name.startsWith(':svg:')) return;
      // A textarea's content is its value; only its attributes are translated.
      if (node.name === 'textarea') {
        [...(node.attributes ?? []), ...(node.inputs ?? [])].forEach((attribute) => walk(attribute, skip));
        return;
      }
      const classes = (node.attributes ?? []).find((a) => a.name === 'class')?.value ?? '';
      if (/material-(icons|symbols)|\bmat-icon\b/.test(classes)) return;
      if ((node.attributes ?? []).some((a) => a.name === 'translate' && a.value === 'no')) skip = true;
    }
    if (/^Text(\$\d+)?$/.test(kind)) {
      if (skip) return;
      const words = looksLikeWords(node.value ?? '');
      if (!words || unsafe(words)) return;
      const start = node.sourceSpan.start.offset;
      const end = node.sourceSpan.end.offset;
      const source = raw.slice(start, end);
      const lead = source.match(/^\s*/)[0].length;
      const trail = source.match(/\s*$/)[0].length;
      edits.push({ start: start + lead, end: end - trail, text: `{{ ${quote(words)} | t }}` });
      return;
    }
    if (/^BoundText/.test(kind)) {
      if (skip) return;
      const interpolation = node.value?.ast;
      if (!interpolation || interpolation.constructor?.name !== 'Interpolation') return;
      const strings = interpolation.strings ?? [];
      const expressions = interpolation.expressions ?? [];
      const staticWords = strings.some((piece) => looksLikeWords(piece));
      const needs = expressions.map((e) => untranslatedLiterals(e));
      if (needs.some((n) => n === null)) return;
      // Absolute offsets: the node's span covers the text; expressions carry their own spans.
      const nodeStart = node.sourceSpan.start.offset;
      const nodeEnd = node.sourceSpan.end.offset;
      const source = raw.slice(nodeStart, nodeEnd);
      if (staticWords) {
        const key = collapse(strings.map((piece, i) => piece + (i < expressions.length ? `{${i}}` : '')).join(''));
        if (unsafe(key.replace(/\{\d+\}/g, ''))) return;
        // The expression text: find each {{ ... }} in the source, in order.
        const bodies = [...source.matchAll(/\{\{([\s\S]*?)\}\}/g)].map((m) => m[1].trim());
        if (bodies.length !== expressions.length) return;
        const params = bodies.map((body, i) => (needs[i] ? `((${body}) | t)` : /[|?:]/.test(body) ? `(${body})` : body));
        const lead = source.match(/^\s*/)[0].length;
        const trail = source.match(/\s*$/)[0].length;
        edits.push({ start: nodeStart + lead, end: nodeEnd - trail, text: `{{ ${quote(key)} | t: [${params.join(', ')}] }}` });
      } else if (needs.some((n) => n > 0)) {
        let index = 0;
        let rewritten = source.replace(/\{\{([\s\S]*?)\}\}/g, (match, body) => {
          const i = index++;
          return needs[i] ? `{{ (${body.trim()}) | t }}` : match;
        });
        if (index !== expressions.length) return;
        edits.push({ start: nodeStart, end: nodeEnd, text: rewritten });
      }
      return;
    }
    if (/^TextAttribute/.test(kind)) {
      if (!VISIBLE.has(node.name) || !node.valueSpan) return;
      if (node.name === 'matTooltip' && !fileHasTooltip) return;
      const words = looksLikeWords(node.value ?? '');
      if (!words || unsafe(words) || words.includes('"')) return;
      const name = ATTR_ONLY.has(node.name) ? `attr.${node.name}` : node.name;
      edits.push({ start: node.sourceSpan.start.offset, end: node.sourceSpan.end.offset, text: `[${name}]="${quote(words)} | t"` });
      return;
    }
    if (/^BoundAttribute/.test(kind)) {
      const plain = node.name.replace(/^attr\./, '');
      if (!VISIBLE.has(plain) || !node.valueSpan) return;
      const value = node.value?.ast;
      if (!value) return;
      if (value.constructor?.name === 'Interpolation') {
        // aria-label="View {{ name }} profile"  ->  [attr.aria-label]="'View {0} profile' | t: [name]"
        if (plain === 'matTooltip' && !fileHasTooltip) return;
        const strings = value.strings ?? [];
        if (!strings.some((piece) => looksLikeWords(piece))) return;
        const key = collapse(strings.map((piece, i) => piece + (i < value.expressions.length ? `{${i}}` : '')).join(''));
        if (unsafe(key.replace(/\{\d+\}/g, '')) || key.includes('"')) return;
        const source = raw.slice(node.valueSpan.start.offset, node.valueSpan.end.offset);
        const bodies = [...source.matchAll(/\{\{([\s\S]*?)\}\}/g)].map((m) => m[1].trim());
        if (bodies.length !== value.expressions.length || bodies.some((body) => body.includes('"'))) return;
        const params = bodies.map((body) => (/[|?:]/.test(body) ? `(${body})` : body));
        const name = ATTR_ONLY.has(plain) ? `attr.${plain}` : plain;
        edits.push({ start: node.sourceSpan.start.offset, end: node.sourceSpan.end.offset, text: `[${name}]="${quote(key)} | t: [${params.join(', ')}]"` });
        return;
      }
      const needs = untranslatedLiterals(node.value);
      if (!needs) return;
      const start = node.valueSpan.start.offset;
      const end = node.valueSpan.end.offset;
      let inner = raw.slice(start, end);
      const before = raw.slice(0, start).trimEnd();
      const outsideQuoted = before.endsWith('"') || before.endsWith("'");
      const quoteChar = !outsideQuoted && (inner[0] === '"' || inner[0] === "'") ? inner[0] : '';
      if (quoteChar) inner = inner.slice(1, -1);
      if (inner.includes('"')) return;
      const wrap = quoteChar || (outsideQuoted ? '' : '"');
      edits.push({ start, end, text: `${wrap}(${inner.trim()}) | t${wrap}` });
      return;
    }
    for (const [key, value] of Object.entries(node)) {
      if (/Span$/.test(key) || key === 'i18n') continue;
      if (Array.isArray(value)) value.forEach((child) => child && typeof child === 'object' && child.sourceSpan && walk(child, skip));
      else if (value && typeof value === 'object' && value.sourceSpan) walk(value, skip);
    }
  };
  parsed.nodes.forEach((node) => walk(node, false));
  // Apply from the end; drop overlaps.
  edits.sort((a, b) => b.start - a.start);
  let text = raw;
  let lastStart = Infinity;
  let count = 0;
  for (const edit of edits) {
    if (edit.end > lastStart) continue;
    text = text.slice(0, edit.start) + edit.text + text.slice(edit.end);
    lastStart = edit.start;
    count++;
  }
  return { text, count };
}

function ensurePipeImport(text, file) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const hasImport = /import\s*\{[^}]*\bTranslatePipe\b[^}]*\}\s*from/.test(text);
  let result = text;
  // Add TranslatePipe to every @Component imports array that lacks it.
  const edits = [];
  const visit = (node) => {
    if (ts.isDecorator(node) && ts.isCallExpression(node.expression) && node.expression.expression.getText() === 'Component') {
      const arg = node.expression.arguments[0];
      if (arg && ts.isObjectLiteralExpression(arg)) {
        const template = arg.properties.find((p) => ts.isPropertyAssignment(p) && p.name.getText() === 'template');
        if (!template || !/\|\s*t\b/.test(template.getText())) return;
        const imports = arg.properties.find((p) => ts.isPropertyAssignment(p) && p.name.getText() === 'imports');
        if (imports && ts.isArrayLiteralExpression(imports.initializer)) {
          if (!imports.initializer.elements.some((e) => e.getText() === 'TranslatePipe')) {
            const list = imports.initializer;
            const last = list.elements[list.elements.length - 1];
            if (last) edits.push({ at: last.getEnd(), text: ', TranslatePipe' });
            else edits.push({ at: list.getStart() + 1, text: 'TranslatePipe' });
          }
        } else if (!imports) {
          edits.push({ at: arg.getStart() + 1, text: '\n  imports: [TranslatePipe],' });
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  edits.sort((a, b) => b.at - a.at);
  for (const edit of edits) result = result.slice(0, edit.at) + edit.text + result.slice(edit.at);
  if (!hasImport && (edits.length || /\bTranslatePipe\b/.test(result))) {
    let path = relative(dirname(file), pipeFile).split(sep).join('/');
    if (!path.startsWith('.')) path = `./${path}`;
    const statement = `import { TranslatePipe } from '${path}';\n`;
    const imports = [...result.matchAll(/^import [\s\S]*?from ['"][^'"]+['"];[ \t]*$/gm)];
    const last = imports[imports.length - 1];
    const at = last ? last.index + last[0].length : 0;
    result = result.slice(0, at) + (last ? '\n' : '') + statement + result.slice(at).replace(/^\n?/, last ? '' : '\n');
  }
  return result;
}

let total = 0;
for (const target of args.filter((a) => !a.startsWith('--'))) {
  for (const file of files(resolve(target))) {
    const text = readFileSync(file, 'utf8');
    if (!text.includes('template')) continue;
    fileHasTooltip = /MatTooltip/.test(text);
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    const literals = [];
    const visit = (node) => {
      if (ts.isDecorator(node) && ts.isCallExpression(node.expression) && node.expression.expression.getText() === 'Component') {
        const arg = node.expression.arguments[0];
        const template = arg && ts.isObjectLiteralExpression(arg) && arg.properties.find((p) => ts.isPropertyAssignment(p) && p.name.getText() === 'template');
        if (template && ts.isNoSubstitutionTemplateLiteral(template.initializer)) literals.push(template.initializer);
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
    if (!literals.length) continue;
    let updated = text;
    let count = 0;
    for (const literal of literals.sort((a, b) => b.getStart() - a.getStart())) {
      const start = literal.getStart() + 1;
      const end = literal.getEnd() - 1;
      const raw = text.slice(start, end);
      const result = rewriteTemplate(raw, file);
      if (!result.count) continue;
      updated = updated.slice(0, start) + result.text + updated.slice(end);
      count += result.count;
    }
    if (!count) continue;
    updated = ensurePipeImport(updated, file);
    total += count;
    console.log(`${String(count).padStart(4)}  ${relative(root, file)}`);
    if (!dry) writeFileSync(file, updated);
  }
}
console.log(`${total} strings wrapped${dry ? ' (dry run)' : ''}.`);
