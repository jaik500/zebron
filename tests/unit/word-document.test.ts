// @vitest-environment node
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { build } from 'esbuild';
import JSZip from 'jszip';
import { afterAll, describe, expect, it } from 'vitest';

/** A small, valid Word file with a heading and a paragraph. */
async function wordFile(): Promise<ArrayBuffer> {
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  );
  zip.file(
    '_rels/.rels',
    '<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  );
  zip.file(
    'word/document.xml',
    '<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Plan de vente</w:t></w:r></w:p><w:p><w:r><w:t>Bonjour Douala</w:t></w:r></w:p></w:body></w:document>',
  );
  return zip.generateAsync({ type: 'arraybuffer' });
}

describe('wordToHtml', () => {
  const folder = mkdtempSync(join(tmpdir(), 'zebron-word-'));
  afterAll(() => rmSync(folder, { recursive: true, force: true }));

  it('opens a Word file once built like the site (browser, split files)', async () => {
    await build({
      entryPoints: [resolve('src/app/features/documents/word-document.ts')],
      bundle: true,
      splitting: true,
      format: 'esm',
      platform: 'browser',
      outdir: folder,
      outExtension: { '.js': '.mjs' },
      logLevel: 'silent',
    });
    const { wordToHtml } = await import(/* @vite-ignore */ pathToFileURL(join(folder, 'word-document.mjs')).href);
    const html = await wordToHtml(await wordFile());
    expect(html).toContain('Plan de vente');
    expect(html).toContain('<p>Bonjour Douala</p>');
  }, 30_000);
});
