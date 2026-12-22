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

export interface MessagePart {
  text: string;
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  underline?: boolean;
  code?: boolean;
  /** https:, http:, mailto: or tel: address, always built here. */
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
  /** Read [label](https://…) as a link named label (the help assistant's answers and sources). */
  markdownLinks?: boolean;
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

/** [label](https://address), the address allowed one level of brackets (Wikipedia pages). */
const MARKDOWN_LINK = /\[([^\[\]\n]{1,200})\]\(((?:https?:\/\/)[^\s()<>]+(?:\([^\s()<>]*\)[^\s()<>]*)*)\)/iy;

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

function linkAt(text: string, index: number): MessagePart | null {
  const before = text[index - 1];
  if (isWord(before) || before === '@' || before === '/') return null;

  const char = text[index];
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

  let index = 0;
  while (index < text.length) {
    const char = text[index];
    const before = text[index - 1];

    if (char === '`') {
      const end = text.indexOf('`', index + 1);
      if (end > index + 1) {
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
      const href = found ? webAddress(found[2]) : null;
      if (found && href) {
        flush();
        parts.push({ text: found[1].trim() || found[2], href, ...style });
        index += found[0].length;
        continue;
      }
    }

    const link = linkAt(text, index);
    if (link) {
      flush();
      parts.push({ ...link, ...style });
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
