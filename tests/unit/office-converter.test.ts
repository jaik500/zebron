import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { dirname, join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

// @ts-expect-error The service is plain JavaScript.
import { ConversionError, convert, run } from '../../services/office-converter/converter.mjs';
// @ts-expect-error The service is plain JavaScript.
import { createApp } from '../../services/office-converter/server.mjs';

const outputFolder = (args: string[]) => args[args.indexOf('--outdir') + 1];

/** services/office-converter without LibreOffice: a stand-in program writes the PDF. */
describe('Office converter', () => {
  it('returns the PDF and removes its folder', async () => {
    let folder = '';
    const pdf = await convert(Buffer.from('x'), 'pptx', async (_: string, args: string[]) => {
      folder = outputFolder(args);
      expect(dirname(args.at(-1)!)).toBe(folder);
      await writeFile(join(folder, 'slides.pdf'), '%PDF-1.7 test');
    });
    expect(pdf.toString()).toBe('%PDF-1.7 test');
    expect(existsSync(folder)).toBe(false);
  });

  it('says unreadable when no PDF was made, and still removes its folder', async () => {
    let folder = '';
    await expect(convert(Buffer.from('x'), 'ppt', async (_: string, args: string[]) => { folder = outputFolder(args); })).rejects.toMatchObject({ reason: 'unreadable' });
    expect(existsSync(folder)).toBe(false);
  });

  it('stops a program that takes too long', async () => {
    await expect(run(process.execPath, ['-e', 'setTimeout(() => {}, 20000)'], 300)).rejects.toMatchObject({ reason: 'timeout' });
  });

  describe('over HTTP', () => {
    let server: ReturnType<typeof createApp> | undefined;
    afterEach(() => server?.close());
    const start = async (convertFile: (bytes: Buffer, kind: string) => Promise<Buffer>) => {
      server = createApp(convertFile);
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    };

    it('answers with the whole PDF', async () => {
      const big = Buffer.alloc(3 * 1024 * 1024 + 7, 1);
      const url = await start(async () => big);
      const response = await fetch(`${url}/convert?kind=pptx`, { method: 'POST', body: 'x' });
      expect(response.headers.get('content-type')).toBe('application/pdf');
      expect(Buffer.from(await response.arrayBuffer()).equals(big)).toBe(true);
    });

    it('gives the reason for a file it cannot convert, and refuses the rest', async () => {
      const url = await start(async () => { throw new ConversionError('unreadable'); });
      const bad = await fetch(`${url}/convert?kind=pptx`, { method: 'POST', body: 'x' });
      expect([bad.status, await bad.json()]).toEqual([422, { reason: 'unreadable' }]);
      expect((await fetch(`${url}/convert?kind=docx`, { method: 'POST', body: 'x' })).status).toBe(422);
      expect((await fetch(`${url}/convert?kind=pptx`)).status).toBe(404);
    });
  });
});
