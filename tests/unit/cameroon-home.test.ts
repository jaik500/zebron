import { mkdtempSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { cameroonHome } from '../../src/server/cameroon-home';
import { countryOfIp } from '../../src/server/ip-country';

/** A real server in the same order as src/server.ts: Cameroon first, then the rendered page. */
const start = (shellPath: string) => {
  const app = express();
  app.get('/', cameroonHome(shellPath, (req) => countryOfIp(req.get('x-fah-client-ip')), (html, country) => html.replace('</head>', `<meta name="c" content="${country}"></head>`)));
  app.use((_req, res) => void res.send('RENDERED'));
  const server = app.listen(0);
  const get = async (ip: string, path = '/') => {
    const response = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}${path}`, { headers: { 'x-fah-client-ip': ip } });
    return { status: response.status, text: await response.text(), cache: response.headers.get('cache-control'), type: response.headers.get('content-type') };
  };
  return { server, get };
};

describe('home page for visitors in Cameroon (server)', () => {
  const shell = join(mkdtempSync(join(tmpdir(), 'zb-home-')), 'index.csr.html');
  let site: ReturnType<typeof start>;
  beforeAll(() => {
    writeFileSync(shell, '<html><head></head><body>SHELL</body></html>');
    site = start(shell);
  });
  afterAll(() => void site.server.close());

  it('sends the empty shell with the country to an address in Cameroon', async () => {
    expect(countryOfIp('129.0.0.1')).toBe('CM');
    for (const path of ['/', '/?source=app']) {
      const page = await site.get('129.0.0.1', path);
      expect(page.status).toBe(200);
      expect(page.text).toBe('<html><head><meta name="c" content="CM"></head><body>SHELL</body></html>');
      expect(page.cache).toBe('private, no-cache');
      expect(page.type).toContain('text/html');
    }
  });

  it('leaves everyone else, and every other page, to the rendered page', async () => {
    expect((await site.get('8.8.8.8')).text).toBe('RENDERED');
    expect((await site.get('')).text).toBe('RENDERED');
    expect((await site.get('129.0.0.1', '/cm')).text).toBe('RENDERED');
  });

  it('never answers with an error when the shell is missing', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const broken = start(shell + '.missing');
    expect(await broken.get('129.0.0.1')).toMatchObject({ status: 200, text: 'RENDERED' });
    broken.server.close();
    quiet.mockRestore();
  });
});
