import { createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import type { Request, Response as ExpressResponse } from 'express';

/**
 * Ready copies of the public pages most visitors open first, kept in the
 * memory of each server. Rendering one takes 0.2 to 1 second of this server's
 * time; the page is the same for everyone in a country, because the server
 * renders for a visitor who is not signed in (the browser adds the rest).
 *
 * Only these addresses, without a query. What is on them may be up to
 * MAX_AGE_MS old in the page the server sends; the browser then loads the
 * newest itself. A page that depends on anything else of the request (a
 * cookie, the language header) must not be added here, nor one that must show
 * a change at once (/pricing).
 */
export const KEPT_PAGES: ReadonlySet<string> = new Set(['/', '/cm', '/resources', '/jobs', '/blog', '/courses/catalog', '/kids', '/cm/jeux', '/stories', '/cm/histoires', '/tax-calculator']);
/** Sent as it is. */
export const FRESH_MS = 60_000;
/** Sent once more while a new copy is made; older than this the visitor waits for a new one. */
export const MAX_AGE_MS = 5 * 60_000;

interface Copy { at: number; etag: string; type: string; html: Buffer; br: Buffer; gzip: Buffer }

const toGzip = promisify(gzip);
const toBrotli = promisify(brotliCompress);

/** `render`: the page as the application gives it (null: not its page). */
export function pageCache(render: (req: Request) => Promise<Response | null>, now: () => number = Date.now) {
  const copies = new Map<string, Copy>();
  const making = new Map<string, Promise<Copy | Response | null>>();

  const make = async (key: string, req: Request): Promise<Copy | Response | null> => {
    const at = now();
    const response = await render(req);
    const type = response?.headers.get('content-type') ?? '';
    // A redirect, an error or anything but a page is passed on and never kept.
    if (response?.status !== 200 || !type.includes('text/html')) return response;
    const html = Buffer.from(await response.text());
    const [br, gz] = await Promise.all([toBrotli(html, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } }), toGzip(html)]);
    const copy: Copy = { at, type, html, br, gzip: gz, etag: `W/"${createHash('sha1').update(html).digest('base64url')}"` };
    // A list that could not be read shows an error box: this visitor sees it, the next one gets a new try.
    // The same for a page sent before its list was there (no-store, server.ts).
    if (!html.includes('role="alert"') && !response.headers.get('cache-control')?.includes('no-store')) copies.set(key, copy);
    return copy;
  };

  /** One rendering at a time for each page, however many visitors ask. */
  const once = (key: string, req: Request): Promise<Copy | Response | null> => {
    const running = making.get(key);
    // A Response can be read by one visitor only: the others ask again.
    if (running) return running.then((result): Copy | Response | null | Promise<Response | null> => (result && 'etag' in result ? result : render(req)));
    const started = make(key, req).finally(() => making.delete(key));
    making.set(key, started);
    return started;
  };

  const send = (copy: Copy, req: Request, res: ExpressResponse): void => {
    res.setHeader('Content-Type', copy.type);
    // Browsers ask again every time (304 when nothing changed); shared caches never keep it: it differs by country.
    res.setHeader('Cache-Control', 'private, no-cache');
    res.setHeader('Vary', 'Accept-Encoding');
    res.setHeader('ETag', copy.etag);
    if (req.fresh) {
      res.status(304).end();
      return;
    }
    // The smallest the browser reads, whatever order it lists them in.
    const accepted = (['br', 'gzip'] as const).find((name) => req.acceptsEncodings(name));
    if (accepted) {
      res.setHeader('Content-Encoding', accepted);
      res.end(copy[accepted]);
    } else {
      res.end(copy.html);
    }
  };

  /** true: answered. Otherwise the Response to send on (null: not a page of the application). */
  return async (req: Request, res: ExpressResponse, country: string | null): Promise<true | Response | null> => {
    if (req.method !== 'GET' || req.originalUrl.includes('?') || !KEPT_PAGES.has(req.path)) return render(req);
    const key = `${country ?? ''} ${req.path}`;
    const kept = copies.get(key);
    const age = kept ? now() - kept.at : Infinity;
    if (kept && age < MAX_AGE_MS) {
      send(kept, req, res);
      if (age >= FRESH_MS) {
        once(key, req).catch((error: unknown) => console.error(`Page ${req.path} not renewed:`, error instanceof Error ? error.message : String(error)));
      }
      return true;
    }
    const result = await once(key, req);
    if (!result || !('etag' in result)) return result;
    send(result, req, res);
    return true;
  };
}
