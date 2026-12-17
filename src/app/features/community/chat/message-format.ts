/**
 * How a chat message's text is read: links, email addresses, phone numbers
 * and simple formatting (*bold*, _italic_, ~crossed out~, `code`, ```code
 * blocks```, lists and > quotes).
 *
 * Pure: it returns pieces of text, and MessageTextComponent draws them as
 * ordinary elements. No HTML is ever made from what people type. Messages
 * are stored as typed, so older messages get links too.
 *
 * No look-behind in the patterns: iPhones before iOS 16.4 cannot read it.
 */

export interface MessagePart {
  text: string;
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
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

type Style = Pick<MessagePart, 'bold' | 'italic' | 'strike'>;

const MARKS: Record<string, keyof Style> = { '*': 'bold', _: 'italic', '~': 'strike' };

const WEB = /(?:https?:\/\/|www\.)[^\s<>"«»]+/iy;
/** zebron.org, mtn.cm/offers: only common endings, so "bonjour.merci" stays text. */
const BARE = /(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.){1,4}(?:com|org|net|cm|fr|uk|ca|edu|gov|info|app|dev|ng)(?![a-z0-9@-]|\.[a-z0-9])(?:[/?#][^\s<>"«»]*)?/iy;
const EMAIL = /[a-z0-9][a-z0-9._%+-]{0,63}@(?:[a-z0-9-]{1,63}\.){1,4}[a-z]{2,24}(?![a-z0-9])/iy;
/** +237 6 70 00 00 01, 00237…, a Cameroon mobile (670000001, 670 00 00 01) or (555) 555-0100. */
const PHONE = /(?:(?:\+|00)[1-9](?:[ .()-]{0,2}\d){7,14}|6\d{8}|6\d{2}(?:[ .-]\d{2}){3}|6(?:[ .-]\d{2}){4}|(?:\(\d{3}\) ?|\d{3}[-.])\d{3}[-.]\d{4})(?!\d)/y;

const WORD = /[\p{L}\p{N}]/u;
const isWord = (char: string | undefined) => !!char && WORD.test(char);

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
function inline(text: string, style: Style): MessagePart[] {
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

    const key = MARKS[char];
    if (key && !style[key] && !isWord(before) && before !== char) {
      const mark = char === '*' && text[index + 1] === '*' ? '**' : char;
      const end = closing(text, index, mark);
      if (end !== -1) {
        flush();
        parts.push(...inline(text.slice(index + mark.length, end), { ...style, [key]: true }));
        index = end + mark.length;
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

/** A message's text as blocks of lines. */
export function formatMessage(content: string): MessageBlock[] {
  const blocks: MessageBlock[] = [];
  const addLines = (text: string) => {
    for (const line of text.split('\n')) {
      const list = /^\s{0,3}(?:([-•*])|(\d{1,3}[.)])|(>))\s+(\S.*)$/.exec(line);
      if (list) {
        blocks.push({
          kind: list[1] ? 'bullet' : list[2] ? 'number' : 'quote',
          ...(list[2] ? { marker: list[2] } : {}),
          parts: inline(list[4], {}),
        });
      } else {
        blocks.push({ kind: 'text', parts: inline(line, {}) });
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
export function plainMessage(content: string): string {
  return formatMessage(content)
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

/** Puts formatting marks around a selection (or takes them off again). */
export function toggleMark(text: string, start: number, end: number, mark: string): { text: string; start: number; end: number } {
  // Leave spaces at the edges outside: "* word*" would not be bold.
  while (start < end && /\s/.test(text[start])) start++;
  while (end > start && /\s/.test(text[end - 1])) end--;
  const size = mark.length;
  if (start >= size && text.slice(start - size, start) === mark && text.slice(end, end + size) === mark) {
    return { text: text.slice(0, start - size) + text.slice(start, end) + text.slice(end + size), start: start - size, end: end - size };
  }
  return { text: text.slice(0, start) + mark + text.slice(start, end) + mark + text.slice(end), start: start + size, end: end + size };
}

/** Whether there is anything to translate: more than links, numbers and emoji. Same rule as chat-translation-policy.ts. */
export function hasWords(text: string): boolean {
  return /\p{L}{2,}/u.test(text.replace(/\S+@\S+|https?:\/\/\S+|www\.\S+/gi, ' '));
}
