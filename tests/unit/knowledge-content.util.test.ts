import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { readFileSync } from 'node:fs';
import {
  knowledgeExcerpt,
  matchesKnowledgeSearch,
  parseTags,
  LINKED_PAGES,
  renderKnowledgeContent,
} from '../../src/app/features/partner/knowledge/knowledge-content.util';

describe('renderKnowledgeContent', () => {
  it('escapes HTML', () => {
    expect(renderKnowledgeContent('<script>alert(1)</script>')).toBe('<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
  });

  it('renders headings, lists and inline formatting', () => {
    const html = renderKnowledgeContent('# Title\n\n- **one**\n- `two`\n\n1. first\n2. second');
    expect(html).toContain('<h2>Title</h2>');
    expect(html).toContain('<ul>\n<li><strong>one</strong></li>\n<li><code>two</code></li>\n</ul>');
    expect(html).toContain('<ol>\n<li>first</li>\n<li>second</li>\n</ol>');
  });

  it('links only https and mailto', () => {
    expect(renderKnowledgeContent('[ok](https://zebron.org)')).toContain('href="https://zebron.org"');
    expect(renderKnowledgeContent('[bad](javascript:alert(1))')).not.toContain('<a');
  });

  it('keeps fenced code unformatted', () => {
    expect(renderKnowledgeContent('```\n**x** <b>\n```')).toBe('<pre><code>**x** &lt;b&gt;</code></pre>');
  });
});

describe('helpers', () => {
  it('builds an excerpt from the summary or content', () => {
    expect(knowledgeExcerpt({ summary: 'Short', content: 'Long' })).toBe('Short');
    expect(knowledgeExcerpt({ content: '# Reset\n\nStep **one**' })).toBe('Reset Step one');
  });

  it('matches every search word', () => {
    const article = { title: 'Reset password', content: 'Use the profile page', tags: ['account'], category: 'Sign-in' };
    expect(matchesKnowledgeSearch(article, 'reset profile')).toBe(true);
    expect(matchesKnowledgeSearch(article, 'reset billing')).toBe(false);
  });

  it('parses tags', () => {
    expect(parseTags(' Account, account ,Sign-in,, ')).toEqual(['account', 'sign-in']);
  });
});

describe('addresses in knowledge articles', () => {
  const html = (text: string) => renderKnowledgeContent(text, { linkAddresses: true });
  const links = (text: string) => [...html(text).matchAll(/<a href="([^"]*)" target="_blank" rel="noopener noreferrer">(.*?)<\/a>/g)].map((match) => [match[2], match[1]]);

  it('links Zebron pages and web addresses, in a new tab', () => {
    expect(html('Open **zebron.org/pricing**. No account is needed.')).toBe(
      '<p>Open <strong><a href="/pricing" target="_blank" rel="noopener noreferrer">zebron.org/pricing</a></strong>. No account is needed.</p>',
    );
    expect(links('- **See prices** on All apps (/apps) and on the Cameroon page (/cm)')).toEqual([['/apps', '/apps'], ['/cm', '/cm']]);
    expect(links('Go to **/rewards** or /admin/knowledge/import-guide.')).toEqual([['/rewards', '/rewards'], ['/admin/knowledge/import-guide', '/admin/knowledge/import-guide']]);
    expect(links('| Page | Where |\n| --- | --- |\n| Jobs | /jobs |')).toEqual([['/jobs', '/jobs']]);
    expect(links('See https://example.org/a_(b)?x=1&y=2, or (https://example.org).')).toEqual([
      ['https://example.org/a_(b)?x=1&amp;y=2', 'https://example.org/a_(b)?x=1&amp;y=2'],
      ['https://example.org', 'https://example.org'],
    ]);
  });

  it('leaves examples, code, emails and other text alone', () => {
    for (const text of [
      '/jobs/{id}', '/jobs/:id', '/partner/org/<your organization>/dashboards', 'zebron.org/jobs/{id}', 'zebron.org/companies/<your key>', 'https://zebron.org/jobs/{id}',
      '`/pricing`', '`https://example.org`', 'contact@zebron.org/x', 'zebron.org.evil.com/jobs', 'and/or', '/etc/passwd', '/api/jobs', '/appsx', 'courses/jobs',
      'https://zebron.org@evil.com/login', 'javascript:alert(1)', 'http://localhost:4200',
    ]) expect(links(text), text).toEqual([]);
  });

  it('keeps written links whole, and escapes the rest', () => {
    expect(links('[zebron.org/jobs](https://example.org/jobs)')).toEqual([['zebron.org/jobs', 'https://example.org/jobs']]);
    expect(html('https://a.com/"onmouseover="x')).toContain('<a href="https://a.com/" target');
    expect(html('<b>/apps</b>')).toContain('&lt;b&gt;');
  });

  it('only does so where asked: lessons and blog posts are unchanged', () => {
    expect(renderKnowledgeContent('Open zebron.org/pricing')).toBe('<p>Open zebron.org/pricing</p>');
  });

  it('knows only pages that exist', () => {
    const routes = readFileSync('src/app/app.routes.ts', 'utf8');
    for (const page of LINKED_PAGES) expect(new RegExp(`path: '${page}['/]`).test(routes), page).toBe(true);
  });

  it('stays fast on a long awkward text', () => {
    const started = Date.now();
    for (const piece of ['/jobs', 'zebron.org/', 'https://', '((', '/a-']) html(piece.repeat(5000).slice(0, 20000));
    expect(Date.now() - started).toBeLessThan(1500);
  });
});
