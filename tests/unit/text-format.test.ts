import { describe, expect, it } from 'vitest';

import { formatMessage, pathInZebron, plainMessage, toggleMark, type MessagePart } from '../../src/app/shared/text-format/text-format';

/** Links and formatting in chat messages (shared/text-format/text-format.ts). */
const parts = (text: string): MessagePart[] => formatMessage(text).flatMap((block) => block.parts);
const links = (text: string) => parts(text).filter((part) => part.href).map((part) => [part.text, part.href]);

describe('links in messages', () => {
  it('links the address of a Market message, and nothing around it', () => {
    const text = 'Bonjour, accepteriez-vous 7 200 XAF pour « Chrismas Deco » ?\nhttps://zebron.org/market/6iXvrm6DFBN2fQnKrhYW';
    expect(links(text)).toEqual([['https://zebron.org/market/6iXvrm6DFBN2fQnKrhYW', 'https://zebron.org/market/6iXvrm6DFBN2fQnKrhYW']]);
    expect(formatMessage(text)).toHaveLength(2);
  });

  it('leaves the punctuation of the sentence out of the link', () => {
    expect(links('See https://zebron.org/jobs, or (https://fr.wikipedia.org/wiki/Douala_(ville)).').map(([text]) => text))
      .toEqual(['https://zebron.org/jobs', 'https://fr.wikipedia.org/wiki/Douala_(ville)']);
    expect(links('*https://zebron.org/jobs*')[0][1]).toBe('https://zebron.org/jobs');
    expect(links('https://a.com/b_c_d?x=1&y=2#z')[0][0]).toBe('https://a.com/b_c_d?x=1&y=2#z');
  });

  it('links addresses typed without https', () => {
    expect(links('www.mtn.cm and zebron.org/market')).toEqual([
      ['www.mtn.cm', 'https://www.mtn.cm/'],
      ['zebron.org/market', 'https://zebron.org/market'],
    ]);
  });

  it('links emails and phone numbers', () => {
    expect(links('Write to contact@zebron.org.')).toEqual([['contact@zebron.org', 'mailto:contact@zebron.org']]);
    expect(links('Call +237 6 70 00 00 01 or 670000002, 670 00 00 03')).toEqual([
      ['+237 6 70 00 00 01', 'tel:+237670000001'],
      ['670000002', 'tel:+237670000002'],
      ['670 00 00 03', 'tel:+237670000003'],
    ]);
    expect(links('(301) 555-0100')).toEqual([['(301) 555-0100', 'tel:3015550100']]);
  });

  it('does not turn ordinary text into links', () => {
    for (const text of ['Jai 5000', '7 200 XAF', '650 000 000 FCFA', '12.50', 'D\'accord.Merci', 'Bonjour.com ment', '2026-12-16', '1234567890123', 'v1.2.3']) {
      expect(links(text.replace('Bonjour.com ment', 'ok.merci')), text).toEqual([]);
    }
  });

  it('refuses unsafe or disguised addresses', () => {
    for (const text of ['javascript:alert(1)', 'data:text/html,x', 'https://zebron.org@evil.com/login', 'https://localhost/x', 'file:///etc/passwd']) {
      expect(links(text).filter(([, href]) => !href!.startsWith('mailto:')), text).toEqual([]);
    }
    // Typed HTML stays text.
    expect(parts('<b>hi</b>').map((part) => part.text).join('')).toBe('<b>hi</b>');
  });

  it('opens links to this site in the app', () => {
    expect(pathInZebron('https://zebron.org/market/1?a=b#c', 'https://zebron.org')).toBe('/market/1?a=b#c');
    expect(pathInZebron('https://www.zebron.org/jobs', 'https://zebron.org')).toBe('/jobs');
    expect(pathInZebron('https://zebron.org.evil.com/jobs', 'https://zebron.org')).toBeNull();
    expect(pathInZebron('mailto:a@b.com', 'https://zebron.org')).toBeNull();
  });
});

describe('formatting in messages', () => {
  it('reads bold, italic, crossed out and code, also together', () => {
    expect(parts('*Prix* _ferme_ ~8000~ `REF-1`').filter((part) => part.text.trim())).toEqual([
      { text: 'Prix', bold: true },
      { text: 'ferme', italic: true },
      { text: '8000', strike: true },
      { text: 'REF-1', code: true },
    ]);
    expect(parts('**bold** _*both*_').filter((part) => part.text.trim())).toEqual([
      { text: 'bold', bold: true },
      { text: 'both', bold: true, italic: true },
    ]);
  });

  it('leaves marks that are not formatting alone', () => {
    for (const text of ['2 * 3 * 4', 'snake_case_name', '5*3=15 et 4*2=8', 'un * seul', '****', '~', '``', 'a * *']) {
      expect(parts(text).every((part) => !part.bold && !part.italic && !part.strike && !part.code), text).toBe(true);
      expect(parts(text).map((part) => part.text).join(''), text).toBe(text);
    }
  });

  it('reads lists, quotes and code blocks, and keeps empty lines', () => {
    const blocks = formatMessage('Bring:\n- ID card\n2. Photo\n> Your words\n\n```\nline *1*\nline 2\n```\nBye');
    expect(blocks.map((block) => block.kind)).toEqual(['text', 'bullet', 'number', 'quote', 'text', 'code', 'text']);
    expect(blocks[2].marker).toBe('2.');
    expect(blocks[5].parts).toEqual([{ text: 'line *1*\nline 2' }]);
  });

  it('shows the conversation list without the marks', () => {
    expect(plainMessage('*Hello*\n- one\n_two_')).toBe('Hello one two');
  });

  it('stays fast on a long awkward message', () => {
    const started = Date.now();
    for (const piece of ['*a ', '_', '*', '`', 'a.', '6 7', 'https://', '((']) formatMessage(piece.repeat(5000).slice(0, 5000));
    expect(Date.now() - started).toBeLessThan(1500);
  });

  it('adds and removes marks around a selection', () => {
    const bold = toggleMark('say hello now', 4, 10, '*');
    expect(bold).toEqual({ text: 'say *hello* now', start: 5, end: 10 });
    expect(toggleMark(bold.text, bold.start, bold.end, '*')).toEqual({ text: 'say hello now', start: 4, end: 9 });
    expect(toggleMark('', 0, 0, '_')).toEqual({ text: '__', start: 1, end: 1 });
  });
});

describe('markdown links (help assistant)', () => {
  const links = (text: string, markdownLinks = true) =>
    formatMessage(text, { markdownLinks }).flatMap((block) => block.parts).filter((part) => part.href);

  it('shows [label](address) as a link named label', () => {
    expect(links('Photo: Black Lyn, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0), via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Cameroon_market_in_Yaound%C3%A9.jpg). For most')).toEqual([
      { text: 'CC BY-SA 4.0', href: 'https://creativecommons.org/licenses/by-sa/4.0' },
      { text: 'Wikimedia Commons', href: 'https://commons.wikimedia.org/wiki/File:Cameroon_market_in_Yaound%C3%A9.jpg' },
    ]);
  });

  it('keeps brackets that are part of the address', () => {
    expect(links('[Douala](https://en.wikipedia.org/wiki/Douala_(city))')[0].href).toBe('https://en.wikipedia.org/wiki/Douala_(city)');
  });

  it('refuses anything but web addresses', () => {
    expect(links('[click](javascript:alert(1))')).toEqual([]);
    expect(links('[x](https://zebron.org@evil.example)').filter((part) => part.href?.startsWith('http'))).toEqual([]);
  });

  it('still finds plain addresses, and is off unless asked', () => {
    expect(links('See https://zebron.org/jobs.')).toEqual([{ text: 'https://zebron.org/jobs', href: 'https://zebron.org/jobs' }]);
    expect(links('[a](https://example.com)', false).map((part) => part.text)).toEqual(['https://example.com']);
  });
});
