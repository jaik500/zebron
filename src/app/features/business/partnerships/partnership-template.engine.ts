/**
 * Fills in a Partnerships template (docs/library/03-business-operations/
 * partnerships). Pure functions, no Angular: tested in
 * tests/unit/partnership-templates.test.ts.
 *
 * Template syntax (kept readable for the reviewing lawyers):
 *
 * - [Participant name]: a placeholder, replaced by the value given for it.
 *   Placeholders may wrap across lines; the label is the text with its
 *   spaces normalized. "[ ]" check boxes, "[Option: …]" labels and
 *   "[Lawyer: …]" notes are not placeholders.
 * - <!-- if review=yes --> … <!-- endif -->: a block kept only when the
 *   choice "review" is "yes". When no choice is made, every option is kept
 *   with its "*[Option: …]*" label, so the reader sees the alternatives.
 */

export type PartnershipTemplateCategory =
  | 'content'
  | 'media'
  | 'corporate'
  | 'sponsorship'
  | 'contributors'
  | 'technology'
  | 'outreach';

export type PartnershipTemplateKind = 'agreement' | 'form' | 'letter' | 'proposal' | 'profile' | 'email';

/** One template as generated from the docs library. */
export interface PartnershipTemplateSource {
  id: string;
  key: string;
  title: string;
  category: string;
  kind: string;
  version: string;
  status: string;
  usedFor: string;
  file: string;
  body: string;
}

export interface TemplateChoice {
  key: string;
  /** Values in the order they first appear. */
  values: string[];
}

const OPTION_BLOCK = /<!-- if ([\w-]+)=([\w-]+) -->([\s\S]*?)<!-- endif -->/g;
const PLACEHOLDER = /\[([^\[\]\s][^\[\]]{0,160}?)\]/g;
const OPTION_LABEL = /\*\[Option:[^\]]*\]\*\s*/g;

function normalizeLabel(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

function isPlaceholderLabel(label: string): boolean {
  return !/^(Option|Lawyer)\b/i.test(label) && label.length > 1;
}

/** The choices (option keys and their values) a template offers. */
export function templateChoices(body: string): TemplateChoice[] {
  const choices = new Map<string, string[]>();
  for (const match of body.matchAll(OPTION_BLOCK)) {
    const values = choices.get(match[1]) ?? [];
    if (!values.includes(match[2])) values.push(match[2]);
    choices.set(match[1], values);
  }
  return [...choices].map(([key, values]) => ({ key, values }));
}

/**
 * Keeps the option blocks that match the choices. Choices left empty keep
 * every option (with their labels); chosen blocks lose their label.
 */
export function applyChoices(body: string, choices: Readonly<Record<string, string>>): string {
  const resolved = body.replace(OPTION_BLOCK, (_whole, key: string, value: string, content: string) => {
    const chosen = choices[key];
    const isBlock = content.startsWith('\n');
    const inner = content.replace(/^\n/, '').replace(/\n$/, '');
    // Every option kept: blocks become separate paragraphs, inline options are spaced.
    if (!chosen) return isBlock ? `\n${inner}\n` : `${inner} `;
    if (chosen !== value) return '\u0000';
    return inner.replace(OPTION_LABEL, '');
  });
  // Drop the lines that held only a removed block, without joining paragraphs.
  return resolved
    .split('\n')
    .filter((line) => line !== '\u0000')
    .join('\n')
    .replace(/\u0000/g, '')
    .replace(/\n{3,}/g, '\n\n');
}

/** Placeholder labels in order of first appearance, without duplicates. */
export function templatePlaceholders(text: string): string[] {
  const seen: string[] = [];
  for (const match of text.matchAll(PLACEHOLDER)) {
    const label = normalizeLabel(match[1]);
    if (isPlaceholderLabel(label) && !seen.includes(label)) seen.push(label);
  }
  return seen;
}

/** Replaces each placeholder that has a non-empty value; the others stay as [label]. */
export function fillPlaceholders(text: string, values: Readonly<Record<string, string>>): string {
  return text.replace(PLACEHOLDER, (whole, raw: string) => {
    const label = normalizeLabel(raw);
    if (!isPlaceholderLabel(label)) return whole;
    const value = values[label]?.trim();
    return value ? value : `[${label}]`;
  });
}

export interface GeneratedDraft {
  text: string;
  /** Placeholders still empty in the draft. */
  missing: string[];
}

/**
 * The filled-in draft, with a header saying where it came from and that it
 * is not approved for signature.
 */
export function generateDraft(
  template: Pick<PartnershipTemplateSource, 'id' | 'title' | 'version' | 'status' | 'body'>,
  choices: Readonly<Record<string, string>>,
  values: Readonly<Record<string, string>>,
  generatedOn: string,
): GeneratedDraft {
  const chosen = applyChoices(template.body, choices);
  const filled = fillPlaceholders(chosen, values);
  const missing = templatePlaceholders(chosen).filter((label) => !values[label]?.trim());

  const approved = template.status.toLowerCase() === 'approved';
  const header = [
    `> Generated on ${generatedOn} from ${template.id} "${template.title}", version ${template.version} (${template.status}).`,
    approved
      ? '> Check every detail before sending it for signature.'
      : '> DRAFT: this template has not yet been approved by the lawyers. Do not send it for signature.',
    missing.length ? `> Still to complete: ${missing.length} item(s) in [brackets].` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return { text: `${header}\n\n${filled}\n`, missing };
}
