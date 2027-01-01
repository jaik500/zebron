/**
 * Finds the app's own text that is not translated into French.
 *
 * It reads every component's inline template with Angular's template parser
 * and reports:
 *  - "hard-coded": English text or a user-visible attribute (placeholder,
 *    title, aria-label, alt) that does not go through the `t` pipe;
 *  - "missing": text passed to the `t` pipe, or to I18nService.t() with a
 *    literal, that has no entry in src/app/core/i18n/fr.
 *
 * Text built in TypeScript and shown with `{{ value | t }}` cannot be checked
 * here; it falls back to English until it is in the dictionary.
 *
 * Used by scripts/i18n-untranslated.mjs and tests/unit/i18n-coverage.test.ts.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import ts from 'typescript';
import { parseTemplate } from '@angular/compiler';

const VISIBLE_ATTRIBUTES = new Set(['matTooltip', 'placeholder', 'title', 'aria-label', 'alt', 'label', 'aria-description', 'aria-placeholder']);
/** Text that is the same in French, or not words (brand names, units, codes). */
const SAME_IN_FRENCH = new Set([
  'Zebron', 'RondConnect', 'Zebron POS', 'FCFA', 'XAF', 'USD', 'OK', 'PDF', 'CSV', 'Email', 'E-mail', 'Mobile Money', 'MTN', 'Orange',
  'Orange Money', 'MTN MoMo', 'WhatsApp', 'Facebook', 'LinkedIn', 'Instagram', 'YouTube', 'TikTok', 'Google', 'Apple', 'Android', 'iPhone',
  'Stripe', 'PayPal', 'GitHub', 'Firebase', 'Zoom', 'Google Meet', 'Microsoft Teams', 'Coding Lab',
  'EN', 'FR', 'AM', 'PM', 'ID', 'URL', 'SKU', 'Total', 'Communication', 'Notifications', 'Navigation', 'Article', 'Articles',
  'Description', 'Organisation', 'Type', 'Date', 'Message', 'Messages', 'Photo', 'Photos', 'Format', 'Code', 'Minimum',
  'Maximum', 'Excel', 'Word', 'JSON', 'HTML', 'Markdown', 'Python', 'JavaScript', 'TypeScript', 'SQL', 'Java', 'Blog', 'Contact',
  'Actions', 'Action', 'Options', 'Version', 'Bio', 'Note', 'Notes', 'Instructions', 'Question', 'Questions', 'Section',
  'Sections', 'Points', 'Score', 'Statut', 'Total', 'Module', 'Modules', 'Badge', 'Badges', 'Certification', 'Certifications', 'Simulation',
  'Simulations', 'Support', 'Portfolio', 'Profil', 'Image', 'Images', 'Lien', 'Logo', 'Collection', 'Service', 'Services', 'Ressources',
  'Programme', 'Transport', 'Accessibilit\u00e9', 'Cameroun', 'Cameroon', 'Douala', 'Yaound\u00e9', 'Bamenda', 'Buea', 'Limbe', 'Garoua',
  'Bafoussam', 'Maroua', 'Ngaound\u00e9r\u00e9', 'Bertoua', 'Ebolowa', 'Kribi', 'Kumba', 'Dschang', 'Nkongsamba', 'Edea', 'Kousseri',
]);

const WORD_PIECES = new Set(['bron', 'px', 'ms', 'kb', 'mb', 'min', 'h', 'x']);

const IGNORED_DIRS = new Set(['node_modules', 'i18n']);

function walkFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (IGNORED_DIRS.has(name)) continue;
    const path = join(dir, name);
    const info = statSync(path);
    if (info.isDirectory()) walkFiles(path, out);
    else if (name.endsWith('.ts') && !name.endsWith('.spec.ts')) out.push(path);
  }
  return out;
}

/** Reads the French dictionaries (object literals of string keys to strings) without running them. */
export function loadFrenchDictionary(root) {
  const dir = join(root, 'src/app/core/i18n/fr');
  const dictionary = new Map();
  for (const name of readdirSync(dir)) {
    if (!name.endsWith('.ts') || name === 'index.ts') continue;
    const source = ts.createSourceFile(name, readFileSync(join(dir, name), 'utf8'), ts.ScriptTarget.Latest, true);
    const visit = (node) => {
      if (ts.isPropertyAssignment(node) && ts.isObjectLiteralExpression(node.parent)) {
        const key = ts.isStringLiteralLike(node.name) ? node.name.text : ts.isIdentifier(node.name) ? node.name.text : null;
        if (key !== null && ts.isStringLiteralLike(node.initializer)) dictionary.set(key, node.initializer.text);
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return dictionary;
}

/** Area a file belongs to, for the report. */
export function areaOf(file) {
  const path = file.split(sep).join('/');
  if (/features\/(admin|pos)\//.test(path)) return path.includes('/pos/') ? 'POS' : 'Platform admin';
  if (/features\/(partner|organizations|business|training-groups|dashboards)\//.test(path)) return 'Organization pages';
  if (/features\/(courses|bootcamps|coding-lab|live|careers)\//.test(path)) return 'Learning';
  if (/features\/test-center\//.test(path)) return 'Test Center';
  if (/features\/(home|about|accessibility|contact|donate|errors|faq|policies|privacy|terms|cameroon|kids|tax-pay-calculator|blog|knowledge|resources|resource-types|categories|locations|companies|search|auth)\//.test(path)) return 'Public pages';
  if (/(core|shared)\//.test(path)) return 'Shared (header, footer, dialogs)';
  return 'Member pages';
}

export function looksLikeWords(text) {
  const clean = text.replace(/&[a-z]+;|&#\d+;/gi, ' ').replace(/\s+/g, ' ').trim();
  if (!/[A-Za-z]{2,}/.test(clean)) return null;
  if (SAME_IN_FRENCH.has(clean)) return null;
  if (/^[\w.+-]+@[\w-]+\.[\w.]+$/.test(clean) || /^(https?:\/\/|www\.)/.test(clean) || /^[\w-]+\.(org|com|app|net)$/.test(clean)) return null;
  if (/^[+\d\s()-]+$/.test(clean)) return null;
  // Single lower-case tokens with _ . : / - or digits are icon names or codes ("arrow_forward", "md:flex").
  if (/^[a-z0-9_.:/-]+$/.test(clean) && /[_\d.:/-]/.test(clean)) return null;
  // Word pieces split by markup (the "bron" of Ze-bron) and units.
  if (WORD_PIECES.has(clean)) return null;
  return clean;
}

function isNode(value) {
  return value && typeof value === 'object' && value.sourceSpan !== undefined;
}

/** Collects string literals in an expression, noting whether each goes through the `t` pipe. */
function expressionStrings(ast, underT, onLiteral) {
  if (!ast || typeof ast !== 'object') return;
  const kind = ast.constructor?.name;
  if (kind === 'ASTWithSource') return expressionStrings(ast.ast, underT, onLiteral);
  if (kind === 'BindingPipe') {
    const isT = ast.name === 't';
    expressionStrings(ast.exp, underT || isT, onLiteral);
    for (const arg of ast.args ?? []) expressionStrings(arg, false, () => {});
    return;
  }
  if (kind === 'LiteralPrimitive') {
    if (typeof ast.value === 'string') onLiteral(ast.value, underT);
    return;
  }
  if (kind === 'TemplateLiteral') {
    for (const element of ast.elements ?? []) if (element.text) onLiteral(element.text, underT);
    for (const e of ast.expressions ?? []) expressionStrings(e, underT, onLiteral);
    return;
  }
  // Calls and property reads: arguments are usually keys/ids, not visible text,
  // except when the whole call result goes through `t`.
  if (kind === 'Call' || kind === 'SafeCall') {
    expressionStrings(ast.receiver, underT, onLiteral);
    for (const arg of ast.args ?? []) expressionStrings(arg, false, () => {});
    return;
  }
  if (kind === 'Binary') {
    // Comparisons hold codes ('draft', 'fr'); only + joins visible text.
    if (ast.operation === '+') {
      expressionStrings(ast.left, underT, onLiteral);
      expressionStrings(ast.right, underT, onLiteral);
    } else if (ast.operation === '||' || ast.operation === '??' || ast.operation === '&&') {
      expressionStrings(ast.left, underT, () => {});
      expressionStrings(ast.right, underT, onLiteral);
    } else {
      expressionStrings(ast.left, underT, () => {});
      expressionStrings(ast.right, underT, () => {});
    }
    return;
  }
  if (kind === 'Conditional') {
    expressionStrings(ast.condition, underT, () => {});
    expressionStrings(ast.trueExp, underT, onLiteral);
    expressionStrings(ast.falseExp, underT, onLiteral);
    return;
  }
  if (kind === 'KeyedRead' || kind === 'SafeKeyedRead') {
    expressionStrings(ast.receiver, underT, onLiteral);
    expressionStrings(ast.key, underT, () => {});
    return;
  }
  for (const key of ['ast', 'expressions', 'receiver', 'exp', 'expression']) {
    const value = ast[key];
    if (Array.isArray(value)) value.forEach((v) => expressionStrings(v, underT, onLiteral));
    else if (value && typeof value === 'object') expressionStrings(value, underT, onLiteral);
  }
}

function lineOf(source, offset) {
  let line = 1;
  for (let i = 0; i < offset && i < source.length; i++) if (source.charCodeAt(i) === 10) line++;
  return line;
}

/**
 * Places where a template shows its code instead of its text, or does not parse.
 * Usual cause: an apostrophe written with one backslash (\u0027 or \') in an
 * inline template. TypeScript removes the backslash, the quoted text ends too
 * early, and Angular shows "{{ 'Your organization's ...' | t }}" as it is.
 */
function findBroken(parsed) {
  const found = (parsed.errors ?? []).map((error) => ({ text: error.msg, span: error.span }));
  const seen = new Set();
  const walk = (node) => {
    if (!isNode(node) || seen.has(node)) return;
    seen.add(node);
    if (typeof node.value === 'string' && node.value.includes('{{')) found.push({ text: node.value.trim(), span: node.sourceSpan });
    for (const [key, value] of Object.entries(node)) {
      if (/span$/i.test(key) || key === 'i18n') continue;
      if (Array.isArray(value)) value.forEach(walk);
      else walk(value);
    }
  };
  parsed.nodes.forEach(walk);
  return found;
}

/** Scans one TypeScript file. Returns { hardCoded: [], tKeys: [], broken: [] } with line numbers. */
export function scanFile(file) {
  const text = readFileSync(file, 'utf8');
  const hardCoded = [];
  const dynamic = [];
  const tKeys = [];
  const broken = [];
  if (!text.includes('template')) return { hardCoded, tKeys, dynamic, broken };
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);

  const templates = [];
  const tCalls = [];
  const visit = (node) => {
    if (ts.isDecorator(node) && ts.isCallExpression(node.expression) && node.expression.expression.getText() === 'Component') {
      const arg = node.expression.arguments[0];
      if (arg && ts.isObjectLiteralExpression(arg)) {
        for (const prop of arg.properties) {
          if (ts.isPropertyAssignment(prop) && prop.name.getText() === 'template') {
            const init = prop.initializer;
            if (ts.isNoSubstitutionTemplateLiteral(init) || ts.isStringLiteral(init)) {
              templates.push({ body: init.text, offset: init.getStart() + 1 });
            }
          }
        }
      }
    }
    // this.i18n.t('...') / i18n.t('...')
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 't' && /i18n/i.test(node.expression.expression.getText())) {
      const first = node.arguments[0];
      const collect = (expr) => {
        if (!expr) return;
        if (ts.isStringLiteralLike(expr)) tCalls.push({ text: expr.text, line: lineOf(text, expr.getStart()) });
        else if (ts.isConditionalExpression(expr)) { collect(expr.whenTrue); collect(expr.whenFalse); }
        else if (ts.isParenthesizedExpression(expr)) collect(expr.expression);
      };
      collect(first);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  tKeys.push(...tCalls);

  for (const template of templates) {
    let parsed;
    try {
      parsed = parseTemplate(template.body, file, { preserveWhitespaces: false });
    } catch {
      continue;
    }
    const lineAt = (span) => lineOf(text, template.offset + (span?.start?.offset ?? 0));
    broken.push(...findBroken(parsed).map((item) => ({ text: item.text, line: lineAt(item.span) })));
    const seen = new Set();
    const walk = (node, skipText) => {
      if (!node || typeof node !== 'object' || seen.has(node)) return;
      seen.add(node);
      const kind = node.constructor?.name ?? '';
      if (kind === 'Comment' || kind === 'Comment$1') return;
      if (kind === 'Element' || kind === 'Element$1') {
        // Code samples and icons are not translated.
        if (['code', 'pre', 'script', 'style', 'svg', 'kbd', 'samp', 'mat-icon'].includes(node.name) || node.name.startsWith(':svg:')) return;
        const classes = (node.attributes ?? []).find((a) => a.name === 'class')?.value ?? '';
        if (/material-(icons|symbols)|\bmat-icon\b/.test(classes)) return;
        if ((node.attributes ?? []).some((a) => a.name === 'translate' && a.value === 'no')) skipText = true;
      }
      if (kind === 'Text' || kind === 'Text$3' || /^Text(\$\d+)?$/.test(kind)) {
        const words = !skipText && looksLikeWords(node.value ?? '');
        if (words) hardCoded.push({ text: words, line: lineAt(node.sourceSpan), kind: 'text' });
        return;
      }
      if (/^BoundText/.test(kind)) {
        // Labels made in TypeScript and shown without the pipe: {{ option.label }}, {{ statusLabel(x) }}.
        for (const expression of node.value?.ast?.expressions ?? []) {
          const name = expression.constructor?.name;
          const target = name === 'Call' || name === 'SafeCall' ? expression.receiver : expression;
          const prop = target?.name ?? '';
          if (!skipText && /^(PropertyRead|SafePropertyRead)$/.test(target?.constructor?.name ?? '') && /(label|Label|caption|Caption|heading|Heading)$/.test(prop)) {
            dynamic.push({ text: node.value.source?.trim() ?? prop, line: lineAt(node.sourceSpan) });
          }
        }
        expressionStrings(node.value, false, (literal, underT) => {
          if (underT) tKeys.push({ text: literal, line: lineAt(node.sourceSpan) });
          else if (!skipText) {
            const words = looksLikeWords(literal);
            if (words) hardCoded.push({ text: words, line: lineAt(node.sourceSpan), kind: 'binding' });
          }
        });
        // Static text around interpolations: "Hello {{ name }}".
        const strings = node.value?.ast?.strings ?? [];
        for (const piece of strings) {
          const words = !skipText && looksLikeWords(piece);
          if (words) hardCoded.push({ text: words, line: lineAt(node.sourceSpan), kind: 'text' });
        }
        return;
      }
      if (/^TextAttribute/.test(kind)) {
        if (VISIBLE_ATTRIBUTES.has(node.name) && (node.name !== 'matTooltip' || /MatTooltip/.test(text))) {
          const words = looksLikeWords(node.value ?? '');
          if (words) hardCoded.push({ text: words, line: lineAt(node.sourceSpan), kind: `[${node.name}]` });
        }
        return;
      }
      if (/^BoundAttribute/.test(kind)) {
        const visible = VISIBLE_ATTRIBUTES.has(node.name) || VISIBLE_ATTRIBUTES.has(node.name.replace(/^attr\./, ''));
        expressionStrings(node.value, false, (literal, underT) => {
          if (underT) tKeys.push({ text: literal, line: lineAt(node.sourceSpan) });
          else if (visible) {
            const words = looksLikeWords(literal);
            if (words) hardCoded.push({ text: words, line: lineAt(node.sourceSpan), kind: `[${node.name}]` });
          }
        });
        return;
      }
      if (/^BoundEvent/.test(kind)) {
        expressionStrings(node.handler, false, (literal, underT) => {
          if (underT) tKeys.push({ text: literal, line: lineAt(node.sourceSpan) });
        });
        return;
      }
      for (const [key, value] of Object.entries(node)) {
        if (key === 'sourceSpan' || key === 'startSourceSpan' || key === 'endSourceSpan' || key === 'i18n' || key === 'nameSpan' || key === 'keySpan' || key === 'valueSpan') continue;
        if (Array.isArray(value)) value.forEach((child) => isNode(child) && walk(child, skipText));
        else if (isNode(value)) walk(value, skipText);
      }
      // @let and block parameters hold expressions with `t` too.
      if (/^(LetDeclaration|IfBlockBranch|SwitchBlock|SwitchBlockCase|ForLoopBlock)/.test(kind)) {
        for (const key of ['value', 'expression', 'expressionAst']) {
          if (node[key] && !isNode(node[key])) {
            expressionStrings(node[key], false, (literal, underT) => {
              if (underT) tKeys.push({ text: literal, line: lineAt(node.sourceSpan) });
            });
          }
        }
      }
    };
    parsed.nodes.forEach((node) => walk(node, false));
  }
  return { hardCoded, tKeys, dynamic, broken };
}

/** Scans the app. Returns one row per file with its hard-coded text and missing keys. */
export function scanApp(root) {
  const dictionary = loadFrenchDictionary(root);
  const rows = [];
  for (const file of walkFiles(join(root, 'src/app'))) {
    const { hardCoded, tKeys, dynamic, broken } = scanFile(file);
    const missing = tKeys.filter((key) => looksLikeWords(key.text) && !dictionary.has(key.text));
    if (!hardCoded.length && !missing.length && !dynamic.length && !broken.length) continue;
    const rel = relative(root, file).split(sep).join('/');
    rows.push({ file: rel, area: areaOf(rel), hardCoded, missing, dynamic, broken });
  }
  return { dictionary, rows };
}
