/**
 * How the text of a chat message or a RondConnect post is read: links, email addresses, phone numbers
 * and simple formatting (*bold*, _italic_, ~crossed out~, `code`, ```code
 * blocks```, lists and > quotes). Posts also read ++underlined++ (the
 * `underline` option); chat messages do not, so they look as they always did.
 *
 * Pure: it returns pieces of text, and FormattedTextComponent draws them as
 * ordinary elements. No HTML is ever made from what people type. The text is
 * stored as typed, so older messages get links too.
 *
 * No look-behind in the patterns: iPhones before iOS 16.4 cannot read it.
 */

import { LINKED_PAGES } from './zebron-pages';

export interface MessagePart {
  text: string;
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  underline?: boolean;
  code?: boolean;
  /** https:, http:, mailto: or tel: address, or a Zebron path (/resources), always checked here. */
  href?: string;
}

export interface MessageBlock {
  kind: 'text' | 'bullet' | 'number' | 'quote' | 'code';
  /** The number as typed, for `number`. */
  marker?: string;
  parts: MessagePart[];
}

export interface TextFormatOptions {
  /** Read ++text++ as underlined (posts only). */
  underline?: boolean;
  /**
   * Read [label](address) as a link named label, and Zebron's own pages (/resources) as links
   * (the help assistant's answers and sources).
   */
  markdownLinks?: boolean;
  /**
   * Only these addresses become links (collectLinks()); others stay plain text. The help
   * assistant gives the addresses in an answer's sources, so an invented one is never a link.
   */
  onlyLinks?: ReadonlyMap<string, string> | null;
}

type Style = Pick<MessagePart, 'bold' | 'italic' | 'strike' | 'underline'>;

const MARKS: Record<string, keyof Style> = { '*': 'bold', _: 'italic', '~': 'strike' };

const WEB = /(?:https?:\/\/|www\.)[^\s<>"«»]+/iy;
/** zebron.org, mtn.cm/offers: only common endings, so "bonjour.merci" stays text. */
const BARE = /(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.){1,4}(?:com|org|net|cm|fr|uk|ca|edu|gov|info|app|dev|ng)(?![a-z0-9@-]|\.[a-z0-9])(?:[/?#][^\s<>"«»]*)?/iy;
const EMAIL = /[a-z0-9][a-z0-9._%+-]{0,63}@(?:[a-z0-9-]{1,63}\.){1,4}[a-z]{2,24}(?![a-z0-9])/iy;
/** +237 6 70 00 00 01, 00237…, a Cameroon mobile (670000001, 670 00 00 01) or (555) 555-0100. */
const PHONE = /(?:(?:\+|00)[1-9](?:[ .()-]{0,2}\d){7,14}|6\d{8}|6\d{2}(?:[ .-]\d{2}){3}|6(?:[ .-]\d{2}){4}|(?:\(\d{3}\) ?|\d{3}[-.])\d{3}[-.]\d{4})(?!\d)/y;

const WORD = /[\p{L}\p{N}]/u;
const isWord = (char: string | undefined) => !!char && WORD.test(char);

/** [label](address), spaces around the address allowed (the model writes them), and one level of brackets in it (Wikipedia pages). */
const MARKDOWN_LINK = /\[([^\[\]\n]{1,200})\]\( {0,3}((?:https?:\/\/|mailto:|tel:|\/(?!\/))[^\s()<>]+(?:\([^\s()<>]*\)[^\s()<>]*)*) {0,3}\)/iy;

const PATH = /\/[a-z][\w%./?=&#-]*/iy;
/** One of Zebron's own pages, with nothing unusual in the address. */
const ZEBRON_PAGE = new RegExp(
  `^/(?:${LINKED_PAGES.join('|')})` + String.raw`(?:/[\w-]+(?:\.[\w-]+)*)*/?(?:\?[\w%.=&-]*)?(?:#[\w-]*)?$`,
);

/** The match of a sticky pattern exactly at a place, or ''. */
function matchAt(pattern: RegExp, text: string, index: number): string {
  pattern.lastIndex = index;
  return pattern.exec(text)?.[0] ?? '';
}

/** A link without the punctuation that ends the sentence around it. */
function trimLink(link: string): string {
  for (;;) {
    const last = link[link.length - 1];
    if (/[.,;:!?'’”*~…]/.test(last)) link = link.slice(0, -1);
    else if (last === ')' && link.split(')').length > link.split('(').length) link = link.slice(0, -1);
    else if (last === ']' && link.split(']').length > link.split('[').length) link = link.slice(0, -1);
    else return link;
  }
}

/** A safe web address for what was typed, or null. */
function webAddress(typed: string): string | null {
  try {
    const url = new URL(/^https?:\/\//i.test(typed) ? typed : `https://${typed}`);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    // https://zebron.org@somewhere.else opens somewhere.else: not a link.
    if (url.username || url.password || !url.hostname.includes('.')) return null;
    return url.href;
  } catch {
    return null;
  }
}

/** "/resources" at a place in the text, or null. "/jobs/:id" and "/admin/..." are examples, not pages. */
function pageAt(text: string, index: number): MessagePart | null {
  if (/[.:}>…\\-]/.test(text[index - 1] ?? ' ')) return null;
  const typed = trimLink(matchAt(PATH, text, index) || ' ');
  const rest = text.slice(index + typed.length, index + typed.length + 2);
  if (!ZEBRON_PAGE.test(typed) || /^\/?[<{*…]|^:\S/.test(rest) || (typed.endsWith('/') && rest[0] === '.')) return null;
  return { text: typed, href: typed };
}

/** The address of a written link, made safe, or null. */
function writtenAddress(typed: string): string | null {
  if (/^https?:/i.test(typed)) return webAddress(typed);
  if (typed.startsWith('/')) return ZEBRON_PAGE.test(typed) ? typed : null;
  if (/^mailto:/i.test(typed)) {
    const email = typed.slice(7);
    return email && matchAt(EMAIL, email, 0) === email ? `mailto:${email}` : null;
  }
  if (!/^tel:/i.test(typed)) return null;
  const digits = typed.slice(4).replace(/[ .()-]/g, '');
  return /^\+?\d{3,15}$/.test(digits) ? `tel:${digits}` : null;
}

/** "https://bank.com" as the name of a link to another site would mislead: the real address is shown. */
function honestLabel(label: string, href: string): string {
  const looksLikeAddress = /^(?:https?:\/\/|www\.)/i.test(label) || matchAt(BARE, label, 0) === label;
  const shown = looksLikeAddress ? webAddress(label) : null;
  if (!shown) return label;
  const site = (address: string) => (/^https?:/.test(address) ? new URL(address).hostname.replace(/^www\./, '') : '');
  return site(shown) === site(href) ? label : href;
}

/** Two ways to write one address give the same key: www, http or https, capital letters in the site, a last "/". */
function linkKey(href: string): string {
  if (href.startsWith('tel:')) return `tel:${href.replace(/\D/g, '').slice(-9)}`;
  if (href.startsWith('mailto:')) return href.toLowerCase();
  const tidy = (path: string) => path.replace(/\/(?=$|[?#])/, '');
  if (href.startsWith('/')) return tidy(href);
  const url = new URL(href);
  return `web:${url.host.replace(/^www\./, '')}${tidy(url.pathname + url.search + url.hash)}`;
}

/** The addresses in some texts, for `onlyLinks`. `more`: addresses known without a text (a card's website). */
export function collectLinks(
  texts: readonly string[],
  more: readonly (string | null | undefined)[] = [],
): Map<string, string> {
  const links = new Map<string, string>();
  const add = (href: string) => {
    if (!links.has(linkKey(href))) links.set(linkKey(href), href);
    // zebron.org/pricing in a source, /pricing in the answer: the same page.
    const path = pathInZebron(href, 'https://zebron.org');
    if (path && path !== '/' && !links.has(linkKey(path))) links.set(linkKey(path), path);
  };
  for (const text of texts) {
    for (const block of formatMessage(text, { markdownLinks: true })) {
      for (const part of block.parts) if (part.href) add(part.href);
    }
  }
  for (const address of more) {
    const href = address ? writtenAddress(address) : null;
    if (href) add(href);
  }
  return links;
}

/** The address in the sources that a link stands for, if any. */
function sourceAddress(href: string, sources: ReadonlyMap<string, string>): string | undefined {
  const found = sources.get(linkKey(href));
  if (found) return found;
  // /find/job in a source, https://zebron.org/find/job in the answer: the same page.
  const path = pathInZebron(href, 'https://zebron.org');
  return path ? sources.get(linkKey(path)) : undefined;
}

/** The same addresses without Zebron's administration pages, for everyone but its administrators. */
export function withoutAdminPages(links: ReadonlyMap<string, string>): Map<string, string> {
  return new Map([...links].filter(([, href]) => !/^\/admin(?![\w-])/i.test(pathInZebron(href, 'https://zebron.org') ?? href)));
}

function linkAt(text: string, index: number, options: TextFormatOptions = {}): MessagePart | null {
  const before = text[index - 1];
  if (isWord(before) || before === '@' || before === '/') return null;

  const char = text[index];
  if (char === '/' && options.markdownLinks) return pageAt(text, index);
  if (/[+0-9(]/.test(char) && before !== '.' && before !== '-') {
    const phone = matchAt(PHONE, text, index);
    if (phone) {
      let digits = phone.replace(/[^\d+]/g, '').replace(/^00/, '+');
      if (/^6\d{8}$/.test(digits)) digits = `+237${digits}`;
      return { text: phone, href: `tel:${digits}` };
    }
  }
  if (!/[a-z0-9]/i.test(char)) return null;

  const email = matchAt(EMAIL, text, index);
  if (email) return { text: email, href: `mailto:${email}` };

  const typed = trimLink(matchAt(WEB, text, index) || matchAt(BARE, text, index) || ' ');
  if (typed.length < 4) return null;
  // https://zebron.org/jobs/{id} is an example, not a page.
  if (options.markdownLinks && (/[{}…]/.test(typed) || /^[<{…]/.test(text.slice(index + typed.length, index + typed.length + 1)))) return null;
  const href = webAddress(typed);
  return href ? { text: typed, href } : null;
}

/** Where a formatted piece opened at `index` closes, or -1. */
function closing(text: string, index: number, mark: string): number {
  const first = text[index + mark.length];
  if (!first || /\s/.test(first) || first === mark[0]) return -1;
  for (let end = text.indexOf(mark, index + mark.length + 1); end !== -1; end = text.indexOf(mark, end + 1)) {
    if (!/\s/.test(text[end - 1]) && !isWord(text[end + mark.length]) && text[end + mark.length] !== mark[0]) return end;
  }
  return -1;
}

/** The pieces of one line. */
function inline(text: string, style: Style, options: TextFormatOptions): MessagePart[] {
  const parts: MessagePart[] = [];
  let plain = '';
  const flush = () => {
    if (plain) parts.push({ text: plain, ...style });
    plain = '';
  };

  /** Adds a link, or its words alone when the address is not one of `onlyLinks`. */
  const pushLink = (link: { text: string; href: string }) => {
    const href = options.onlyLinks ? sourceAddress(link.href, options.onlyLinks) : link.href;
    if (!href) {
      plain += link.text;
      return;
    }
    flush();
    parts.push({ text: link.text, href, ...style });
  };

  let index = 0;
  while (index < text.length) {
    const char = text[index];
    const before = text[index - 1];

    if (char === '`') {
      const end = text.indexOf('`', index + 1);
      if (end > index + 1) {
        // `/resources` written as code is still a page to open.
        const page = options.markdownLinks ? linkAt(text.slice(index + 1, end), 0, options) : null;
        if (page?.href && page.text.length === end - index - 1) {
          pushLink({ text: page.text, href: page.href });
          index = end + 1;
          continue;
        }
        flush();
        parts.push({ text: text.slice(index + 1, end), code: true, ...style });
        index = end + 1;
        continue;
      }
    }

    const underlined = !!options.underline && char === '+' && text[index + 1] === '+';
    const key = underlined ? 'underline' : MARKS[char];
    if (key && !style[key] && !isWord(before) && before !== char) {
      const mark = underlined ? '++' : char === '*' && text[index + 1] === '*' ? '**' : char;
      const end = closing(text, index, mark);
      if (end !== -1) {
        flush();
        parts.push(...inline(text.slice(index + mark.length, end), { ...style, [key]: true }, options));
        index = end + mark.length;
        continue;
      }
    }

    if (options.markdownLinks && char === '[') {
      MARKDOWN_LINK.lastIndex = index;
      const found = MARKDOWN_LINK.exec(text);
      const href = found ? writtenAddress(found[2]) : null;
      if (found && href) {
        pushLink({ text: honestLabel(found[1].trim() || href, href), href });
        index += found[0].length;
        continue;
      }
    }

    const link = linkAt(text, index, options);
    if (link?.href) {
      pushLink({ text: link.text, href: link.href });
      index += link.text.length;
      continue;
    }

    plain += char;
    index++;
  }
  flush();
  return parts;
}

/** The text as blocks of lines. */
export function formatMessage(content: string, options: TextFormatOptions = {}): MessageBlock[] {
  const blocks: MessageBlock[] = [];
  const addLines = (text: string) => {
    for (const line of text.split('\n')) {
      const list = /^\s{0,3}(?:([-•*])|(\d{1,3}[.)])|(>))\s+(\S.*)$/.exec(line);
      if (list) {
        blocks.push({
          kind: list[1] ? 'bullet' : list[2] ? 'number' : 'quote',
          ...(list[2] ? { marker: list[2] } : {}),
          parts: inline(list[4], {}, options),
        });
      } else {
        blocks.push({ kind: 'text', parts: inline(line, {}, options) });
      }
    }
  };

  const text = content.replace(/\r\n?/g, '\n');
  const fence = /```\n?([\s\S]+?)\n?```/g;
  let from = 0;
  for (let match = fence.exec(text); match; match = fence.exec(text)) {
    const before = text.slice(from, match.index).replace(/\n$/, '');
    if (before) addLines(before);
    blocks.push({ kind: 'code', parts: [{ text: match[1] }] });
    from = fence.lastIndex;
    if (text[from] === '\n') from++;
  }
  if (from < text.length) addLines(text.slice(from));
  return blocks;
}

/** The text without formatting marks, for the conversation list. */
export function plainMessage(content: string, options: TextFormatOptions = {}): string {
  return formatMessage(content, options)
    .map((block) => (block.marker ? `${block.marker} ` : '') + block.parts.map((part) => part.text).join(''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** The path to open inside Zebron for a link to this same site, or null. */
export function pathInZebron(href: string, origin: string): string | null {
  try {
    const url = new URL(href);
    const site = (value: string) => value.replace('://www.', '://');
    if (site(url.origin) !== site(origin) || url.pathname.startsWith('/api/')) return null;
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
}

/** Whether the text has anything that shows differently: a mark, a link, a list or a quote. */
export function hasFormatting(content: string, options: TextFormatOptions = {}): boolean {
  return formatMessage(content, options).some(
    (block) =>
      block.kind !== 'text' ||
      block.parts.some((part) => part.href || part.code || part.bold || part.italic || part.strike || part.underline),
  );
}

/** The blocks cut after `max` visible characters, with … at the end. Marks are never cut in half. */
export function cutBlocks(blocks: MessageBlock[], max: number): MessageBlock[] {
  const kept: MessageBlock[] = [];
  let left = max;
  for (const block of blocks) {
    const parts: MessagePart[] = [];
    for (const part of block.parts) {
      if (part.text.length > left) {
        // Not in the middle of an emoji (a surrogate pair).
        const text = part.text.slice(0, left).replace(/[\uD800-\uDBFF]$/, '').trimEnd();
        return [...kept, { ...block, parts: [...parts, { ...part, text: `${text}…` }] }];
      }
      parts.push(part);
      left -= part.text.length;
    }
    kept.push({ ...block, parts });
    if (left > 0) left--; // the line break
  }
  return kept;
}

export interface TextEdit {
  text: string;
  /** The selection afterwards. */
  start: number;
  end: number;
}

/** Marks the buttons can put around words. */
const TYPED_MARKS = ['++', '*', '_', '~', '`'];
const LIST_START = /^\s{0,3}(?:[-•*]|\d{1,3}[.)]|>)\s+/;

/**
 * Puts formatting marks around a selection (or takes them off again).
 * The marks go where they work: around whole words, after a list's dash,
 * and around each line when several are selected.
 */
export function toggleMark(text: string, start: number, end: number, mark: string): TextEdit {
  const size = mark.length;
  // Leave spaces at the edges outside: "* word*" would not be bold.
  while (start < end && /\s/.test(text[start])) start++;
  while (end > start && /\s/.test(text[end - 1])) end--;
  if (text.slice(start, end).includes('\n')) return toggleMarkOnLines(text, start, end, mark);

  if (start === 0 || text[start - 1] === '\n') {
    const list = LIST_START.exec(text.slice(start, end))?.[0].length ?? 0;
    start += list;
  }
  // Half a word becomes the whole word: "w*or*d" would not be bold.
  while (isWord(text[start - 1]) && isWord(text[start])) start--;
  while (isWord(text[end]) && isWord(text[end - 1])) end++;

  // Already marked: around the selection, perhaps outside other marks (*_word_*) ...
  for (let from = start, to = end; ; ) {
    const around = TYPED_MARKS.find(
      (one) => from >= one.length && text.slice(from - one.length, from) === one && text.slice(to, to + one.length) === one,
    );
    if (!around) break;
    if (around === mark) {
      return {
        text: text.slice(0, from - size) + text.slice(from, to) + text.slice(to + size),
        start: start - size,
        end: end - size,
      };
    }
    from -= around.length;
    to += around.length;
  }
  // ... or selected together with the words.
  const chosen = text.slice(start, end);
  if (isMarked(chosen, mark)) {
    return { text: text.slice(0, start) + chosen.slice(size, -size) + text.slice(end), start, end: end - 2 * size };
  }
  return { text: text.slice(0, start) + mark + chosen + mark + text.slice(end), start: start + size, end: end + size };
}

/** "*word*", but not "*one* and *two*". */
function isMarked(words: string, mark: string): boolean {
  const size = mark.length;
  return words.length > 2 * size && words.startsWith(mark) && words.endsWith(mark) && !words.slice(size, -size).includes(mark);
}

/** A mark never reaches over a line break, so each selected line gets its own. */
function toggleMarkOnLines(text: string, start: number, end: number, mark: string): TextEdit {
  const lines = text
    .slice(start, end)
    .split('\n')
    .map((line) => {
      const before = LIST_START.exec(line)?.[0] ?? /^\s*/.exec(line)![0];
      const words = line.slice(before.length).trimEnd();
      return { before, words, after: line.slice(before.length + words.length) };
    });
  const remove = lines.every(({ words }) => !words || isMarked(words, mark));
  const changed = lines
    .map(({ before, words, after }) => {
      if (!words) return before + after;
      if (remove) return before + words.slice(mark.length, -mark.length) + after;
      return before + (isMarked(words, mark) ? words : mark + words + mark) + after;
    })
    .join('\n');
  return { text: text.slice(0, start) + changed + text.slice(end), start, end: start + changed.length };
}

/** Makes the selected lines a list, or ordinary lines again. */
export function toggleList(text: string, start: number, end: number): TextEdit {
  const from = start === 0 ? 0 : text.lastIndexOf('\n', start - 1) + 1;
  // A selection that ends at the start of a line does not include that line.
  const last = end > start && text[end - 1] === '\n' ? end - 1 : end;
  const next = text.indexOf('\n', last);
  const to = next === -1 ? text.length : next;
  const lines = text.slice(from, to).split('\n');
  const isItem = (line: string) => /^[-•] /.test(line);
  const remove = lines.some(isItem) && lines.every((line) => !line.trim() || isItem(line));
  const changed = lines
    .map((line) => {
      if (remove) return isItem(line) ? line.slice(2) : line;
      return isItem(line) || (!line.trim() && lines.length > 1) ? line : `- ${line}`;
    })
    .join('\n');
  const result = text.slice(0, from) + changed + text.slice(to);
  if (start !== end) return { text: result, start: from, end: from + changed.length };
  const caret = Math.max(from, start + changed.length - (to - from));
  return { text: result, start: caret, end: caret };
}

/** Whether there is anything to translate: more than links, numbers and emoji. Same rule as chat-translation-policy.ts. */
export function hasWords(text: string): boolean {
  return /\p{L}{2,}/u.test(text.replace(/\S+@\S+|https?:\/\/\S+|www\.\S+/gi, ' '));
}
