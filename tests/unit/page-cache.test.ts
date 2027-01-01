import { readFileSync } from 'node:fs';
import { request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import compression from 'compression';
import express from 'express';
import { afterEach, describe, expect, it } from 'vitest';

import { FRESH_MS, KEPT_PAGES, MAX_AGE_MS, pageCache } from '../../src/server/page-cache';

/** A real server; `render` counts how often the application had to render. */
const start = (answer: (path: string, nth: number) => Response | null = (path, nth) => html(`<p>${path} ${nth}</p>`)) => {
  let clock = 1_000_000;
  let rendered = 0;
  const app = express();
  app.use(compression({ threshold: 0 }));
  const kept = pageCache(async (req) => {
    const nth = ++rendered;
    await new Promise((resolve) => setTimeout(resolve, 5));
    return answer(req.path, nth);
  }, () => clock);
  app.use((req, res, next) => {
    kept(req, res, req.get('x-country') ?? null)
      .then(async (result) => {
        if (result === true) return;
        if (!result) return next();
        res.status(result.status).send(await result.text());
      })
      .catch(next);
  });
  const server = app.listen(0);
  servers.push(server);
  const get = (path: string, headers: Record<string, string> = {}, method = 'GET') =>
    new Promise<{ status: number; body: Buffer; headers: Record<string, unknown> }>((resolve, reject) => {
      const call = request({ port: (server.address() as AddressInfo).port, path, headers, method }, (res) => {
        const parts: Buffer[] = [];
        res.on('data', (part: Buffer) => parts.push(part));
        res.on('end', () => resolve({ status: res.statusCode!, body: Buffer.concat(parts), headers: res.headers }));
      });
      call.on('error', reject);
      call.end();
    });
  return { get, count: () => rendered, later: (ms: number) => (clock += ms), settle: () => new Promise((resolve) => setTimeout(resolve, 40)) };
};
const html = (body: string, status = 200) => new Response(body, { status, headers: { 'content-type': 'text/html;charset=UTF-8' } });
const servers: { close: () => void }[] = [];
afterEach(() => servers.splice(0).forEach((server) => server.close()));

describe('ready copies of public pages', () => {
  it('renders a page once for many visitors, also at the same moment', async () => {
    const site = start();
    const pages = await Promise.all([site.get('/blog'), site.get('/blog'), site.get('/blog')]);
    expect(pages.map((page) => page.body.toString())).toEqual(['<p>/blog 1</p>', '<p>/blog 1</p>', '<p>/blog 1</p>']);
    site.later(FRESH_MS - 1);
    await site.get('/blog');
    expect(site.count()).toBe(1);
  });

  it('keeps one copy for each country', async () => {
    const site = start();
    expect((await site.get('/', { 'x-country': 'US' })).body.toString()).toBe('<p>/ 1</p>');
    expect((await site.get('/')).body.toString()).toBe('<p>/ 2</p>');
    expect((await site.get('/', { 'x-country': 'US' })).body.toString()).toBe('<p>/ 1</p>');
  });

  it('sends an older copy once more while a new one is made, and never a very old one', async () => {
    const site = start();
    await site.get('/');
    site.later(FRESH_MS);
    expect((await site.get('/')).body.toString()).toBe('<p>/ 1</p>');
    await site.settle();
    expect((await site.get('/')).body.toString()).toBe('<p>/ 2</p>');
    site.later(MAX_AGE_MS);
    expect((await site.get('/')).body.toString()).toBe('<p>/ 3</p>');
  });

  it('is never kept by shared caches, and answers 304 when nothing changed', async () => {
    const site = start(() => html('<p>same</p>'));
    const first = await site.get('/');
    expect(first.headers['cache-control']).toBe('private, no-cache');
    const again = await site.get('/', { 'if-none-match': String(first.headers['etag']) });
    expect([again.status, again.body.length]).toEqual([304, 0]);
  });

  it('is compressed once, in a form the browser reads', async () => {
    const site = start();
    const br = await site.get('/', { 'accept-encoding': 'gzip, deflate, br' });
    expect(br.headers['content-encoding']).toBe('br');
    expect(brotliDecompressSync(br.body).toString()).toBe('<p>/ 1</p>');
    const gzip = await site.get('/', { 'accept-encoding': 'gzip' });
    expect(gzip.headers['content-encoding']).toBe('gzip');
    expect(gunzipSync(gzip.body).toString()).toBe('<p>/ 1</p>');
  });

  it('leaves every other request to the application', async () => {
    const site = start();
    for (const path of ['/?source=app', '/login', '/login', '/partner/org/a']) await site.get(path);
    await site.get('/', {}, 'HEAD');
    await site.get('/', {}, 'HEAD');
    expect(site.count()).toBe(6);
  });

  it('never keeps an error, a redirect or an empty answer', async () => {
    const site = start((_path, nth) => (nth === 1 ? html('broken', 500) : nth === 2 ? null : html('good')));
    expect((await site.get('/')).status).toBe(500);
    expect((await site.get('/')).status).toBe(404);
    expect((await site.get('/')).body.toString()).toBe('good');
  });

  it('never keeps a page that shows an error box', async () => {
    const site = start((_path, nth) => html(nth === 1 ? '<div role="alert">The blog could not be loaded.</div>' : '<p>posts</p>'));
    expect((await site.get('/blog')).body.toString()).toContain('could not be loaded');
    expect((await site.get('/blog')).body.toString()).toBe('<p>posts</p>');
  });

  it('never keeps a page sent before its list was there', async () => {
    const site = start((_path, nth) => (nth === 1 ? new Response('<p>Loading jobs</p>', { headers: { 'content-type': 'text/html', 'cache-control': 'no-store' } }) : html('<p>jobs</p>')));
    expect((await site.get('/jobs')).body.toString()).toContain('Loading');
    expect((await site.get('/jobs')).body.toString()).toBe('<p>jobs</p>');
  });

  it('holds only public lists, and not the prices', () => {
    for (const path of KEPT_PAGES) expect(path).toMatch(/^\/(cm|resources|jobs|blog|courses\/catalog|kids|cm\/jeux|stories|cm\/histoires|tax-calculator)?$/);
  });

  it('comes after the Cameroon front door', () => {
    const server = readFileSync('src/server.ts', 'utf8');
    expect(server.indexOf("app.get('/', cameroonHome(")).toBeGreaterThan(0);
    expect(server.indexOf('keptPage(req, res')).toBeGreaterThan(server.indexOf("app.get('/', cameroonHome("));
  });
});
