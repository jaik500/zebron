import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';

/** The public address of the site, used in canonical links and structured data. */
export const SEO_SITE = 'https://zebron.org';

export interface SeoPage {
  /** Full document title, e.g. "Who is Roger Milla? | Zebron Blog". */
  title: string;
  /** One or two sentences; shortened to about 160 characters. */
  description: string;
  /** Path of the page on zebron.org, starting with /. */
  path: string;
  /** https picture, or a path under /images/. */
  image?: string | null;
  type?: 'website' | 'article';
  /** schema.org data (an object or a list of objects) written as JSON-LD. */
  jsonLd?: object | object[] | null;
}

const JSON_LD_ID = 'zebron-page-jsonld';
const DEFAULT_IMAGE = `${SEO_SITE}/zebron-share.png`;

/**
 * Search and link-preview tags for public pages.
 *
 * When a navigation starts, the previous page's JSON-LD is removed; when it
 * ends, pages that set nothing get a canonical link and og:url to their own
 * address (without query or fragment), so no page claims to be a copy of
 * another. Public pages that
 * render on the server (blog, courses, resources, bootcamps) call setPage()
 * with their own title, description, picture and structured data.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  /** setPage() was called during the current navigation. */
  private pageSet = false;

  constructor() {
    inject(Router).events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.pageSet = false;
        this.removeJsonLd();
      } else if (event instanceof NavigationEnd && !this.pageSet) {
        // Pages that set nothing still get their own canonical address.
        const path = event.urlAfterRedirects.split(/[?#]/)[0] || '/';
        this.setCanonical(`${SEO_SITE}${path}`);
      }
    });
  }

  setPage(page: SeoPage): void {
    this.pageSet = true;
    const url = `${SEO_SITE}${page.path}`;
    const description = shorten(page.description, 160);
    const image = absoluteImage(page.image);

    this.title.setTitle(page.title);
    this.meta.updateTag({ name: 'description', content: description });
    this.setCanonical(url);
    this.meta.updateTag({ property: 'og:title', content: page.title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:type', content: page.type ?? 'website' });
    this.meta.updateTag({ property: 'og:image', content: image });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: page.title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    this.meta.updateTag({ name: 'twitter:image', content: image });

    this.removeJsonLd();
    if (page.jsonLd) {
      const script = this.document.createElement('script');
      script.id = JSON_LD_ID;
      script.setAttribute('type', 'application/ld+json');
      // "<" is escaped so text in the data can never close the script tag.
      script.textContent = JSON.stringify(page.jsonLd).replace(/</g, '\\u003c');
      this.document.head.appendChild(script);
    }
  }

  private setCanonical(url: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', url);
    this.meta.updateTag({ property: 'og:url', content: url });
  }

  private removeJsonLd(): void {
    this.document.getElementById(JSON_LD_ID)?.remove();
  }
}

export function shorten(value: string | null | undefined, max: number): string {
  const text = (value ?? '').replace(/[#*_`>|[\]]/g, '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function absoluteImage(src: string | null | undefined): string {
  const value = (src ?? '').trim();
  if (/^https:\/\/\S+$/.test(value)) return value;
  if (/^\/images\/\S+$/.test(value)) return `${SEO_SITE}${value}`;
  return DEFAULT_IMAGE;
}

/** The Zebron organization, as schema.org publisher or provider. */
export const ZEBRON_ORGANIZATION = {
  '@type': 'Organization',
  name: 'Zebron',
  url: SEO_SITE,
  logo: `${SEO_SITE}/icons/icon-512.png`,
};
