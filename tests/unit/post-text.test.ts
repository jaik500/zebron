import { describe, expect, it } from 'vitest';

import { plainPostText, postExcerpt, usesPostFormatting } from '../../src/app/features/community/post-text';
import { cutBlocks, formatMessage, toggleList, toggleMark, type MessagePart } from '../../src/app/shared/text-format/text-format';

/** Formatting in RondConnect posts (community/post-text.ts, shared/text-format). */
const parts = (text: string): MessagePart[] =>
  formatMessage(text, { underline: true }).flatMap((block) => block.parts).filter((part) => part.text.trim());

describe('underline (posts only)', () => {
  it('reads ++text++, also with other marks', () => {
    expect(parts('++new++ ++_both_++ *++x++*')).toEqual([
      { text: 'new', underline: true },
      { text: 'both', underline: true, italic: true },
      { text: 'x', bold: true, underline: true },
    ]);
  });

  it('never changes a chat message', () => {
    expect(formatMessage('++new++')).toEqual([{ kind: 'text', parts: [{ text: '++new++' }] }]);
  });

  it('leaves C++, phone numbers and sums alone', () => {
    for (const text of ['C++ and C++', 'i++ then j++', '1 ++ 2 ++ 3', '++', '++++', '++a']) {
      expect(formatMessage(text, { underline: true })[0].parts.map((part) => part.text).join(''), text).toBe(text);
      expect(usesPostFormatting(text), text).toBe(false);
    }
    expect(parts('+237 6 70 00 00 01')[0].href).toBe('tel:+237670000001');
  });
});

describe('post text', () => {
  it('flags only text that shows differently', () => {
    for (const text of ['*Hi*', 'see https://zebron.org', '- one', '> said']) expect(usesPostFormatting(text), text).toBe(true);
    for (const text of ['Hello', '5 * 3 * 2', 'my_file_name', 'line\n\nline', '-5 degrees']) expect(usesPostFormatting(text), text).toBe(false);
  });

  it('takes the marks off formatted posts, and never touches older ones', () => {
    expect(plainPostText({ content: '*Big* ++news++\n- _one_', formatted: true })).toBe('Big news one');
    expect(plainPostText({ content: '*Big* ++news++' })).toBe('*Big* ++news++');
  });

  it('shortens the visible text', () => {
    expect(postExcerpt({ content: `*${'a'.repeat(200)}*`, formatted: true })).toBe(`${'a'.repeat(180)}…`);
    expect(postExcerpt({ content: 'short' })).toBe('short');
  });

  it('cuts the feed preview without cutting a mark in half', () => {
    const cut = cutBlocks(formatMessage('Hello *brave new world*\nmore'), 11);
    expect(cut).toEqual([{ kind: 'text', parts: [{ text: 'Hello ' }, { text: 'brave…', bold: true }] }]);
    const blocks = formatMessage('a\nb');
    expect(cutBlocks(blocks, 280)).toEqual(blocks);
    expect(cutBlocks(formatMessage('ab😀'), 3)[0].parts[0].text).toBe('ab…');
  });
});

describe('toolbar', () => {
  const mark = (text: string, chosen: string, sign: string) => {
    const start = text.indexOf(chosen);
    return toggleMark(text, start, start + chosen.length, sign);
  };

  it('formats the whole word when half of it is selected', () => {
    expect(mark('say hello now', 'ell', '*').text).toBe('say *hello* now');
  });

  it('takes one mark off words that have several', () => {
    const bold = mark('say hello now', 'hello', '*');
    const both = toggleMark(bold.text, bold.start, bold.end, '++');
    expect(both.text).toBe('say *++hello++* now');
    expect(toggleMark(both.text, both.start, both.end, '*').text).toBe('say ++hello++ now');
    expect(toggleMark(both.text, both.start, both.end, '++').text).toBe('say *hello* now');
  });

  it('takes the marks off when they are selected too', () => {
    expect(mark('say *hello* now', '*hello*', '*').text).toBe('say hello now');
    expect(mark('*a* and *b*', '*a* and *b*', '_').text).toBe('_*a* and *b*_');
  });

  it('formats each selected line, after its list mark', () => {
    const text = '- one\n\n2. two';
    const bold = toggleMark(text, 0, text.length, '*');
    expect(bold.text).toBe('- *one*\n\n2. *two*');
    expect(toggleMark(bold.text, bold.start, bold.end, '*').text).toBe(text);
    expect(toggleMark('- one', 0, 5, '*').text).toBe('- *one*');
  });

  it('makes a list of the selected lines and back', () => {
    const text = 'Bring:\none\ntwo\nBye';
    const list = toggleList(text, 8, 13);
    expect(list.text).toBe('Bring:\n- one\n- two\nBye');
    expect(toggleList(list.text, list.start, list.end).text).toBe(text);
    expect(toggleList('', 0, 0)).toEqual({ text: '- ', start: 2, end: 2 });
    expect(toggleList('\nab', 2, 2)).toEqual({ text: '\n- ab', start: 4, end: 4 });
    expect(toggleList('\nab', 0, 0).text).toBe('- \nab');
  });
});
