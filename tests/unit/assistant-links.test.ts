import { describe, expect, it } from 'vitest';

import { applyLine, buttonAddress, cutText, namedLink, plainTextWithLinks, withoutAddresses } from '../../functions/src/assistant-links';
import { collectLinks, formatMessage, withoutAdminPages } from '../../src/app/shared/text-format/text-format';

type Links = ReadonlyMap<string, string>;

const parts = (text: string, onlyLinks: Links | null = null) =>
  formatMessage(text, { markdownLinks: true, onlyLinks }).flatMap((block) => block.parts);
const links = (text: string, onlyLinks: Links | null = null) =>
  parts(text, onlyLinks)
    .filter((part) => part.href)
    .map((part) => [part.text, part.href]);
const shown = (text: string, onlyLinks: Links | null = null) =>
  parts(text, onlyLinks)
    .map((part) => part.text)
    .join('');

describe('help assistant sources keep their links (server)', () => {
  it('keeps named links, plain addresses and Zebron pages while the marks go', () => {
    expect(
      plainTextWithLinks(
        '# Apply\n\n1. Open **[the form](https://example.org/apply_now)**.\n2. Read `/resources` or https://example.org/a_b#top_1.\n\n| Page | Where |\n| --- | --- |\n| Jobs | /find/job |',
      ),
    ).toBe('Apply 1. Open [the form](https://example.org/apply_now) . 2. Read /resources or https://example.org/a_b#top_1. Page Where --- --- Jobs /find/job');
  });

  it('drops pictures, keeps YouTube videos as links', () => {
    expect(plainTextWithLinks('See ![Menu](/images/guide/menu.en.png) here')).toBe('See here');
    expect(plainTextWithLinks('![How to](https://www.youtube.com/watch?v=abcdefghijk)')).toBe(
      '[How to](https://www.youtube.com/watch?v=abcdefghijk)',
    );
  });

  it('reads HTML links and drops other tags', () => {
    expect(plainTextWithLinks('<p>Go to <a class="x" href="https://example.org/?a=1&amp;b=2"><b>our site</b></a></p>')).toBe(
      'Go to [our site](https://example.org/?a=1&b=2)',
    );
    expect(plainTextWithLinks('<script>x</script><https://example.org>')).toBe('x https://example.org');
  });

  it('keeps only the name of a link to a blocked address', () => {
    for (const address of ['javascript:alert(1)', 'JavaScript:alert(1)', 'data:text/html,x', 'vbscript:x', 'file:///etc', '//evil.example', '/\\evil.example']) {
      expect(plainTextWithLinks(`[click](${address}) now`), address).toBe('click now');
      expect(namedLink('click', address), address).toBe('click');
    }
    expect(plainTextWithLinks('<a href="javascript:alert(1)">click</a>')).toBe('click');
  });

  it('never cuts a text inside an address', () => {
    const text = 'Read [the guide](https://example.org/a/long/address) today';
    for (let max = 5; max < text.length; max++) {
      const cut = cutText(text, max);
      expect(cut.length).toBeLessThanOrEqual(max);
      for (const [, href] of links(cut)) expect(href, `${max}`).toBe('https://example.org/a/long/address');
    }
    expect(cutText('Go to https://example.org/page now', 20)).toBe('Go to');
    expect(cutText('Call +237670000001 now', 12)).toBe('Call');
    expect(cutText('one two three', 9)).toBe('one two t');
    expect(cutText('short', 10)).toBe('short');
  });

  it('leaves addresses out of the search words', () => {
    expect(withoutAddresses('See [the form](https://www.example.org/x) or https://www.example.org.').replace(/\s+/g, ' ')).toBe('See [the form] or ');
  });

  it('stays fast on a long awkward article', () => {
    const started = Date.now();
    for (const piece of ['[a](', '![', '<a href="', 'a@', '/a', 'https://', '[', '((', 'a.', '-']) plainTextWithLinks(piece.repeat(20_000).slice(0, 20_000));
    expect(Date.now() - started).toBeLessThan(4000);
  });
});

describe('help assistant links (window)', () => {
  it('finds plain addresses without the punctuation around them', () => {
    expect(links('See https://example.org/a.')).toEqual([['https://example.org/a', 'https://example.org/a']]);
    expect(links('(https://example.org/a), then "https://example.org/b"!')).toEqual([
      ['https://example.org/a', 'https://example.org/a'],
      ['https://example.org/b', 'https://example.org/b'],
    ]);
    expect(links('https://fr.wikipedia.org/wiki/Douala_(ville)')[0][1]).toBe('https://fr.wikipedia.org/wiki/Douala_(ville)');
  });

  it('reads French text', () => {
    expect(links('Voir « https://example.cm/écoles », puis l’aide : /support.')).toEqual([
      ['https://example.cm/écoles', 'https://example.cm/%C3%A9coles'],
      ['/support', '/support'],
    ]);
    expect(links('Consultez la rubrique [Crise](/resources?topic=crisis) ; écrivez à aide@example.cm ou au +237 6 70 00 00 01.')).toEqual([
      ['Crise', '/resources?topic=crisis'],
      ['aide@example.cm', 'mailto:aide@example.cm'],
      ['+237 6 70 00 00 01', 'tel:+237670000001'],
    ]);
  });

  it('opens Zebron pages', () => {
    expect(links('Resources directory (/resources): Job Finder (/find/job), `/tax-calculator`, /partner/org/abc123/settings.')).toEqual([
      ['/resources', '/resources'],
      ['/find/job', '/find/job'],
      ['/tax-calculator', '/tax-calculator'],
      ['/partner/org/abc123/settings', '/partner/org/abc123/settings'],
    ]);
  });

  it('does not take other text for a page', () => {
    for (const text of [
      'and/or', 'km/h 24/7', '/etc/passwd', '/api/users', '/jobs/:id', '/jobs/{id}', '/partner/org/<id>', '/admin/...', '/admin/…',
      '//evil.example/jobs', '/jobsearch', 'https://zebron.org/jobs/{id}', 'src/app/jobs', './support', 'C:/support', '/resources/*',
    ]) {
      expect(links(text), text).toEqual([]);
      expect(shown(text), text).toBe(text);
    }
  });

  it('never links blocked or disguised addresses', () => {
    for (const text of [
      '[a](javascript:alert(1))', '[a](data:text/html,x)', '[a](//evil.example)', '[a](/\\evil.example)', '[a](/api/x)', '[a](mailto:a)', '[a](tel:javascript)',
      'javascript:alert(1)', 'data:text/html;base64,xx',
    ]) {
      expect(links(text), text).toEqual([]);
    }
    expect(links('[https://bank.example](https://other.example/x)')).toEqual([['https://other.example/x', 'https://other.example/x']]);
    expect(links('[bank.com](/support)')).toEqual([['/support', '/support']]);
    expect(links('[www.example.org](https://example.org/x)')).toEqual([['www.example.org', 'https://example.org/x']]);
  });

  it('links in an answer only what its sources contain', () => {
    const sources = collectLinks(
      ['Apply on [the site](http://www.example.org/apply/) or /support. Prices: https://zebron.org/pricing', 'Phone: (301) 555-0100.'],
      ['/resources/food-bank', 'https://bank.example/', null, 'tel:+237 670 00 00 01', 'javascript:alert(1)'],
    );

    // The same page written another way opens the address of the source.
    expect(links('Go to example.org/apply', sources)).toEqual([['example.org/apply', 'http://www.example.org/apply/']]);
    expect(links('[Apply](https://example.org/apply) then /support, /pricing', sources)).toEqual([
      ['Apply', 'http://www.example.org/apply/'],
      ['/support', '/support'],
      ['/pricing', '/pricing'],
    ]);
    expect(links('/resources/food-bank https://bank.example 301-555-0100 670000001', sources).map(([, href]) => href)).toEqual([
      '/resources/food-bank', 'https://bank.example/', 'tel:3015550100', 'tel:+237670000001',
    ]);

    // Invented: plain text.
    const invented = 'See https://invented.example/x, [this page](https://example.org/other), /admin/knowledge, me@invented.example or 301-555-0199.';
    expect(links(invented, sources)).toEqual([]);
    expect(shown(invented, sources)).toBe('See https://invented.example/x, this page, /admin/knowledge, me@invented.example or 301-555-0199.');
    expect(links('https://example.org/apply', new Map())).toEqual([]);
  });

  it('reads the ways the model writes a Zebron page', () => {
    const sources = collectLinks(['Open /support or Job Finder (/find/job).']);
    expect(links('Go to [/support]( /support ) or [Jobs](https://zebron.org/find/job): https://www.zebron.org/find/job.', sources)).toEqual([
      ['/support', '/support'],
      ['Jobs', '/find/job'],
      ['https://www.zebron.org/find/job', '/find/job'],
    ]);
    expect(shown('Go to [/support]( /support ).', sources)).toBe('Go to /support.');
    expect(links('[Blog](https://zebron.org/blog) https://zebron.org.evil.example/support', sources)).toEqual([]);
  });

  it('gives administration pages to administrators only', () => {
    const text = 'Topics: /admin/community/topics, https://zebron.org/admin, https://zebron.org/blog and /administration.';
    const all = collectLinks([text]);
    expect(links(text, all)).toHaveLength(3);
    expect(links(text, withoutAdminPages(all)).map(([, href]) => href)).toEqual(['https://zebron.org/blog']);
    expect(shown(text, withoutAdminPages(all))).toBe(text);
  });

  it('keeps an article link from the server to the window', () => {
    const content = plainTextWithLinks('Read **[MINESEC](https://www.minesec.gov.cm/web/index.php/fr)**, then open `/courses`.');
    const answer = 'Consultez le site du [MINESEC](https://www.minesec.gov.cm/web/index.php/fr) [1], puis /courses.';
    expect(links(answer, collectLinks([content]))).toEqual([
      ['MINESEC', 'https://www.minesec.gov.cm/web/index.php/fr'],
      ['/courses', '/courses'],
    ]);
  });

  it('leaves chat messages and posts as they were', () => {
    const plain = formatMessage('Go to /resources or [a](/support)').flatMap((block) => block.parts);
    expect(plain.some((part) => part.href)).toBe(false);
  });
});

describe('jobs that take applications by email (server and window)', () => {
  const stored = 'mailto:jobs@example.org?subject=Application%20-%20Officer%20%26%20Assistant';

  it('keeps an email address as one, and leaves out what is not an address', () => {
    expect(buttonAddress(stored)).toBe(stored);
    expect(buttonAddress('https://' + stored)).toBe(stored);
    expect(buttonAddress('jobs@example.org')).toBe('mailto:jobs@example.org');
    expect(buttonAddress('tel:+237600000000')).toBe('tel:+237600000000');
    expect(buttonAddress('https://example.org/apply')).toBe('https://example.org/apply');
    expect(buttonAddress('www.example.org/apply')).toBe('https://www.example.org/apply');
    expect(buttonAddress('example.org:8080/apply')).toBe('https://example.org:8080/apply');
    for (const bad of ['', '  ', 'javascript:alert(1)', 'data:text/html,x']) expect(buttonAddress(bad)).toBeNull();
  });

  it('says how to apply in words the assistant can copy', () => {
    expect(applyLine(buttonAddress(stored))).toBe('Apply by email: jobs@example.org.');
    expect(applyLine(buttonAddress('tel:+237600000000'))).toBe('Apply by phone: +237600000000.');
    expect(applyLine(buttonAddress('example.org/apply'))).toBe('Apply: https://example.org/apply.');
    expect(applyLine(null)).toBe('');
  });

  it('opens the email address in an answer', () => {
    const found = collectLinks([applyLine(buttonAddress(stored))], [buttonAddress(stored)]);
    expect(links('Send your application to jobs@example.org.', found)).toEqual([['jobs@example.org', 'mailto:jobs@example.org']]);
  });
});
