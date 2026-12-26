/**
 * Small, safe formatter for Knowledge Center article text.
 *
 * Articles are stored as plain text with light Markdown:
 *   # Heading, ## Subheading, ### Small heading
 *   - bullet or * bullet, 1. numbered
 *   **bold**, *italic*, `code`, [link](https://...)
 *   ``` fenced code blocks ```
 *   > quote
 *   ![Description](https://... or /images/...)   an image on its own line
 *   ![Caption](https://.../clip.mp4 "poster.jpg")  a video (.mp4 or .webm; the
 *                                                  quoted picture is optional)
 *   ![Caption](https://www.youtube.com/watch?v=ID)  a YouTube video (also youtu.be/ID):
 *                                                  shown as its thumbnail, a link to
 *                                                  YouTube; the blog plays it in place
 *   | Column | Column |   tables: a header row, a separator row
 *   | ------ | -----: |   (:--- left, :---: centre, ---: right), then rows
 *
 * With { linkAddresses: true } (knowledge articles), addresses in the text are
 * links too: zebron.org/pricing, (/apps) and https://... See linkAddresses().
 *
 * All text is HTML-escaped first, only https/mailto links are turned
 * into anchors, and images only load from https or the site's own
 * /images/ folder, so the output is safe to bind with [innerHTML].
 */

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface KnowledgeContentOptions {
  /** Turn page addresses in the text into links that open in a new tab. */
  linkAddresses?: boolean;
}

/** First parts of the site's own pages: "/apps" in a text is a link, "/etc" is not. */
export const LINKED_PAGES = [
  'about', 'accessibility', 'admin', 'apps', 'blog', 'book', 'bootcamps', 'cm', 'community', 'companies', 'contact', 'courses',
  'documents', 'donate', 'faq', 'find', 'jobs', 'kids', 'knowledge', 'learning', 'login', 'market', 'notifications', 'organizations',
  'partner', 'pricing', 'privacy', 'profile', 'register', 'resources', 'rewards', 'search', 'services', 'support', 'tax-calculator',
  'terms', 'test-center', 'verify',
];

/** What follows an address that is only an example: /jobs/{id}, /jobs/:id, /partner/org/<your organization>. */
const NOT_AN_EXAMPLE = String.raw`(?![\w-]|\/?(?:&lt;|\{|:\w|…|\*)|\/\w|\.\w)`;
const PATH_REST = String.raw`(?:\/[\w-]+(?:\.[\w-]+)*)`;
const WEB_ADDRESS = String.raw`https:\/\/(?:(?!&(?:lt|gt|quot|#39);)[^\s<>{}…\u0000])+`;
const ZEBRON_ADDRESS = String.raw`(?<![\w@.\/-])zebron\.org` + PATH_REST + '+' + NOT_AN_EXAMPLE;
const PAGE_PATH = String.raw`(?<=^|[\s(>])\/(?:` + LINKED_PAGES.join('|') + ')(?![\\w-])' + PATH_REST + '*' + NOT_AN_EXAMPLE;
const ADDRESSES = new RegExp([WEB_ADDRESS, ZEBRON_ADDRESS, PAGE_PATH].join('|'), 'g');

/** The address without the punctuation of the sentence around it. */
function trimAddress(address: string): string {
  let end = address.replace(/[.,;:!?]+$/, '');
  while (end.endsWith(')') && end.split(')').length > end.split('(').length) end = end.slice(0, -1).replace(/[.,;:!?]+$/, '');
  return end;
}

/**
 * Links the addresses in escaped text. Zebron's own pages get a path, so on
 * staging they open staging. Everything opens in a new tab: the reader keeps
 * the article.
 */
function linkAddresses(html: string): string {
  return html.replace(ADDRESSES, (match: string, offset: number) => {
    // https://zebron.org/jobs/{id} is an example, not a page.
    if (/^(?:&lt;|[{…])/.test(html.slice(offset + match.length, offset + match.length + 4))) return match;
    const address = match.startsWith('https://') ? trimAddress(match) : match;
    const host = /^https:\/\/([^\/?#]*)/.exec(address)?.[1];
    // A user name before the host can disguise where a link goes.
    if (host !== undefined && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(host)) return match;
    const href = address.startsWith('zebron.org') ? address.slice('zebron.org'.length) : address;
    return `<a href="${href}" target="_blank" rel="noopener noreferrer">${address}</a>${match.slice(address.length)}`;
  });
}

function inline(text: string, options: KnowledgeContentOptions): string {
  let html = escapeHtml(text);

  // Code first so its content is not formatted further; written links are kept aside too.
  const codes: string[] = [];
  html = html.replace(/`([^`]+)`/g, (_match, code: string) => {
    codes.push(`<code>${code}</code>`);
    return `\u0000${codes.length - 1}\u0000`;
  });

  html = html
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(
      /\[([^\]]+)\]\(((?:https:\/\/|mailto:)[^\s)]+)\)/g,
      (_match, label: string, href: string) => {
        codes.push(`<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`);
        return `\u0000${codes.length - 1}\u0000`;
      },
    );

  if (options.linkAddresses) html = linkAddresses(html);

  // Twice: a written link's label may hold code.
  const restore = (value: string) => value.replace(/\u0000(\d+)\u0000/g, (_match, index: string) => codes[Number(index)] ?? '');
  return restore(restore(html));
}

/**
 * A picture or video line: ![description](https://...), ![description](/images/...)
 * or ![caption](/videos/clip.mp4 "/images/poster.jpg").
 */
const IMAGE_LINE =
  /^!\[([^\]]*)\]\(((?:https:\/\/|\/images\/|\/videos\/)[^\s)"]+)(?:\s+"((?:https:\/\/|\/images\/)[^\s"]+)")?\)$/;

/** .mp4 / .webm, also inside storage download links (…clip.mp4?alt=media). */
const VIDEO_SOURCE = /\.(mp4|webm)(\?|#|$)/i;

function renderVideo(caption: string, src: string, poster: string | undefined): string {
  const text = escapeHtml(caption.trim());
  return (
    `<figure class="kc-figure kc-video"><video src="${escapeHtml(src)}" controls preload="metadata"` +
    (poster ? ` poster="${escapeHtml(poster)}"` : '') +
    (text ? ` title="${text}"` : '') +
    '></video>' +
    (text ? `<figcaption>${text}</figcaption>` : '') +
    '</figure>'
  );
}

/** The 11-character video ID of a YouTube watch, short or embed link, or null. */
export function youTubeId(src: string): string | null {
  const match =
    /^https:\/\/(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})(?=[&#?/]|$)/.exec(src) ??
    /^https:\/\/youtu\.be\/([A-Za-z0-9_-]{11})(?=[?#/]|$)/.exec(src);
  return match?.[1] ?? null;
}

/**
 * A YouTube video as a thumbnail link (no YouTube code loads until the reader
 * asks). The blog swaps it for the player on click; elsewhere it opens YouTube.
 */
function renderYouTube(caption: string, id: string): string {
  const text = escapeHtml(caption.trim());
  return (
    `<figure class="kc-figure kc-youtube"><a class="kc-youtube-link" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener noreferrer" title="${text}">` +
    `<img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="${text}" loading="lazy" decoding="async" />` +
    '<span class="kc-youtube-play" aria-hidden="true"></span></a>' +
    (text ? `<figcaption>${text}</figcaption>` : '') +
    '</figure>'
  );
}

function renderImage(alt: string, src: string): string {
  const text = escapeHtml(alt.trim());
  return (
    `<figure class="kc-figure"><img src="${escapeHtml(src)}" alt="${text}" loading="lazy" decoding="async" />` +
    (text ? `<figcaption>${text}</figcaption>` : '') +
    '</figure>'
  );
}

/** Splits "| a | b |" into ["a", "b"]; "\\|" stays a literal pipe. */
function tableCells(row: string): string[] {
  const body = row.trim().replace(/^\|/, '').replace(/\|$/, '');
  return body
    .replace(/\\\|/g, '\u0001')
    .split('|')
    .map((cell) => cell.replace(/\u0001/g, '|').trim());
}

function isTableRow(line: string): boolean {
  return line.includes('|');
}

function isTableSeparator(line: string): boolean {
  return /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?$/.test(line.trim());
}

function renderTable(header: string[], alignments: string[], rows: string[][], options: KnowledgeContentOptions): string {
  const columns = header.length;
  const align = (index: number) => {
    const value = alignments[index] ?? '';
    return value ? ` class="kc-${value}"` : '';
  };
  const cells = (row: string[], tag: 'th' | 'td') =>
    Array.from({ length: columns }, (_unused, index) => `<${tag}${align(index)}>${inline(row[index] ?? '', options)}</${tag}>`).join('');

  return (
    '<div class="kc-table-wrap"><table class="kc-table">' +
    `<thead><tr>${cells(header, 'th')}</tr></thead>` +
    `<tbody>${rows.map((row) => `<tr>${cells(row, 'td')}</tr>`).join('')}</tbody>` +
    '</table></div>'
  );
}

export function renderKnowledgeContent(source: string, options: KnowledgeContentOptions = {}): string {
  const lines = (source ?? '').replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let list: 'ul' | 'ol' | null = null;
  let paragraph: string[] = [];
  let code: string[] | null = null;

  const closeParagraph = () => {
    if (paragraph.length) {
      out.push(`<p>${paragraph.map((line) => inline(line, options)).join('<br>')}</p>`);
      paragraph = [];
    }
  };
  const closeList = () => {
    if (list) {
      out.push(`</${list}>`);
      list = null;
    }
  };

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];

    if (code) {
      if (line.trim().startsWith('```')) {
        out.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
        code = null;
      } else {
        code.push(line);
      }
      continue;
    }

    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      closeParagraph();
      closeList();
      code = [];
      continue;
    }

    if (!trimmed) {
      closeParagraph();
      closeList();
      continue;
    }

    // Table: a row with pipes followed by a separator row (| --- | --- |).
    if (isTableRow(trimmed) && index + 1 < lines.length && isTableSeparator(lines[index + 1])) {
      closeParagraph();
      closeList();

      const header = tableCells(trimmed);
      const alignments = tableCells(lines[index + 1]).map((cell) =>
        cell.startsWith(':') && cell.endsWith(':') ? 'center' : cell.endsWith(':') ? 'right' : '',
      );
      const rows: string[][] = [];

      index += 2;
      while (index < lines.length && lines[index].trim() && isTableRow(lines[index])) {
        rows.push(tableCells(lines[index]));
        index++;
      }
      index--; // the for loop moves on to the line after the table

      out.push(renderTable(header, alignments, rows, options));
      continue;
    }

    const image = IMAGE_LINE.exec(trimmed);
    if (image) {
      closeParagraph();
      closeList();
      const youTube = youTubeId(image[2]);
      out.push(
        youTube
          ? renderYouTube(image[1], youTube)
          : VIDEO_SOURCE.test(image[2])
            ? renderVideo(image[1], image[2], image[3])
            : renderImage(image[1], image[2]),
      );
      continue;
    }

    const heading = /^(#{1,3})\s+(.*)$/.exec(trimmed);
    if (heading) {
      closeParagraph();
      closeList();
      const level = heading[1].length + 1; // # -> h2 (the page title is h1)
      out.push(`<h${level}>${inline(heading[2], options)}</h${level}>`);
      continue;
    }

    const bullet = /^[-*]\s+(.*)$/.exec(trimmed);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(trimmed);
    if (bullet || numbered) {
      closeParagraph();
      const kind = bullet ? 'ul' : 'ol';
      if (list !== kind) {
        closeList();
        out.push(`<${kind}>`);
        list = kind;
      }
      out.push(`<li>${inline((bullet ?? numbered)![1], options)}</li>`);
      continue;
    }

    const quote = /^>\s?(.*)$/.exec(trimmed);
    if (quote) {
      closeParagraph();
      closeList();
      out.push(`<blockquote>${inline(quote[1], options)}</blockquote>`);
      continue;
    }

    closeList();
    paragraph.push(trimmed);
  }

  if (code) {
    out.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
  }
  closeParagraph();
  closeList();

  return out.join('\n');
}

/** Plain-text preview for cards and search. */
export function knowledgeExcerpt(article: { summary?: string; content: string }, length = 180): string {
  const text = (article.summary?.trim() || article.content)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/[#>*`_[\]()|:-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return text.length > length ? `${text.slice(0, length - 1).trimEnd()}…` : text;
}

/** Case-insensitive match across title, summary, tags, category and content. */
export function matchesKnowledgeSearch(
  article: { title: string; summary?: string; content: string; tags: string[]; category: string },
  term: string,
): boolean {
  const words = term.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const haystack = [article.title, article.summary ?? '', article.category, article.tags.join(' '), article.content]
    .join(' ')
    .toLowerCase();
  return words.every((word) => haystack.includes(word));
}

/** Parses a comma-separated tag field into a clean, unique list. */
export function parseTags(value: string): string[] {
  return [...new Set(value.split(',').map((tag) => tag.trim().toLowerCase()).filter(Boolean))].slice(0, 20);
}
