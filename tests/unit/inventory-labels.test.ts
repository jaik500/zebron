/**
 * Tag labels (ZEB-INV-ARC-001, 8.3 and 8.4): the QR codes and barcodes are
 * drawn, turned into pictures at the printers' resolutions and read back
 * with a real barcode reader (zxing), from the print page and from the PDF.
 */
import { readFileSync } from 'node:fs';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { beforeAll, describe, expect, it } from 'vitest';
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';

import { code128, code128Symbols } from '../../src/app/features/inventory/labels/code128';
import { LAYOUTS, LabelContent, LabelOptions, Layout, barModule, drawLabel, fitText, placeLabels, shapesSvg, svg, textWidth } from '../../src/app/features/inventory/labels/label-drawing';
import { labelsPdf, printPage } from '../../src/app/features/inventory/labels/label-output';
import { parseScan, tagLink } from '../../src/app/features/inventory/scan/scan-code';

const ORG = 'org_demo_douala_supermarket';
const label = (tag: string, extra: Partial<LabelContent> = {}): LabelContent => ({
  tag,
  link: tagLink('https://zebron.org', ORG, tag),
  name: 'Ordinateur portable HP ProBook 450 G10 (Équipe de Douala)',
  serial: '5CD1234XYZ',
  ...extra,
});
const all: LabelOptions = { name: true, serial: true, barcode: true, logo: null };
const TAGS = ['ZB-LAP-0007', 'ZB-LAP-12345', 'DLA-NET-0100', 'OLD.STICKER-9', 'A1B', '12345678', 'ZBRN-LAPX-0000001'];

beforeAll(() => {
  prepareZXingModule({ overrides: { wasmBinary: readFileSync('node_modules/zxing-wasm/dist/reader/zxing_reader.wasm').buffer as ArrayBuffer } });
});

type Picture = { data: Uint8ClampedArray; width: number; height: number };
async function read(picture: Picture): Promise<Record<string, string[]>> {
  const found: Record<string, string[]> = {};
  for (const code of await readBarcodes(picture as unknown as ImageData, { formats: ['QRCode', 'Code128'], maxNumberOfSymbols: 255, tryHarder: true })) {
    (found[code.format] ??= []).push(code.text);
  }
  return found;
}

/** The SVG as a picture, at a printer's dots per inch. */
async function svgPicture(source: string, dpi: number): Promise<Picture> {
  const [, width, height] = /width="([\d.]+)mm" height="([\d.]+)mm"/.exec(source)!.map(Number);
  const pixels = { width: Math.round((width / 25.4) * dpi), height: Math.round((height / 25.4) * dpi) };
  const sized = source.replace(/width="[\d.]+mm" height="[\d.]+mm"/, `width="${pixels.width}" height="${pixels.height}"`);
  const canvas = createCanvas(pixels.width, pixels.height);
  const context = canvas.getContext('2d');
  context.drawImage(await loadImage(Buffer.from(sized)), 0, 0);
  return context.getImageData(0, 0, pixels.width, pixels.height) as unknown as Picture;
}

async function pdfPictures(bytes: ArrayBuffer, dpi: number): Promise<Picture[]> {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const pdf = await getDocument({ data: new Uint8Array(bytes), useSystemFonts: false, standardFontDataUrl: 'node_modules/pdfjs-dist/standard_fonts/' }).promise;
  const pictures: Picture[] = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number);
    const viewport = page.getViewport({ scale: dpi / 72 });
    const canvas = createCanvas(Math.round(viewport.width), Math.round(viewport.height));
    const context = canvas.getContext('2d');
    await page.render({ canvas: canvas as never, canvasContext: context as never, viewport }).promise;
    pictures.push(context.getImageData(0, 0, canvas.width, canvas.height) as unknown as Picture);
  }
  return pictures;
}

const one = (layout: Layout, content: LabelContent, options = all) => svg(layout.label.width, layout.label.height, shapesSvg(drawLabel(layout, content, options)));

describe('Code 128', () => {
  it('uses the shorter digit set and the right check symbol', () => {
    // Start B, "ZB-LAP-", then set C for 00 07.
    const symbols = code128Symbols('ZB-LAP-0007');
    expect(symbols.slice(0, -2)).toEqual([104, 58, 34, 13, 44, 33, 48, 13, 99, 0, 7]);
    expect(symbols.at(-1)).toBe(106);
    expect(code128Symbols('12345678')).toHaveLength(7);
    expect(() => code128Symbols('é')).toThrow();
  });

  it('gives every symbol 11 modules, the stop 13', () => {
    for (const tag of TAGS) expect(code128(tag).width).toBe((code128Symbols(tag).length - 1) * 11 + 13);
  });
});

describe('labels are read back', () => {
  it.each(TAGS)('%s on every layout, from the print page', async (tag) => {
    for (const [id, dpi] of [['a4-3x8', 300], ['receipt-80', 203], ['thermal-50x25', 203]] as const) {
      const layout = LAYOUTS[id];
      const found = await read(await svgPicture(one(layout, label(tag)), dpi));
      expect(found['QRCode'], id).toEqual([label(tag).link]);
      expect(parseScan(found['QRCode'][0], ORG, 'https://staging.example')).toEqual({ kind: 'tag', tag });
      if (barModule(tag, layout === LAYOUTS['a4-3x8'] ? 60 : 50, layout.bar)) expect(found['Code128'], id).toEqual([tag]);
    }
  });

  it('a long staging address and a long tag still work', async () => {
    const tag = 'DOUALA-SUPERMARKET-LAPTOP-000123';
    const content = label(tag, { link: tagLink('https://zebron--zebron-staging.us-east4.hosted.app', ORG, tag) });
    for (const [id, dpi] of [['a4-3x8', 300], ['receipt-80', 203], ['thermal-50x25', 203]] as const) {
      expect((await read(await svgPicture(one(LAYOUTS[id], content), dpi)))['QRCode'], id).toEqual([content.link]);
    }
    // Too long for a barcode a thermal printer draws well: left out rather than unreadable.
    expect(barModule(tag, 50, LAYOUTS['thermal-50x25'].bar)).toBe(0);
  });

  it('a whole A4 PDF: 24 labels after a partly used sheet', async () => {
    const labels = Array.from({ length: 24 }, (_, index) => label(`ZB-LAP-${String(index + 1).padStart(4, '0')}`));
    const pdf = await labelsPdf(LAYOUTS['a4-3x8'], labels, all, 5);
    const pictures = await pdfPictures(pdf.output('arraybuffer'), 300);
    expect(pictures).toHaveLength(2);
    // 210 × 297 mm at 300 dots per inch.
    expect([pictures[0].width, pictures[0].height]).toEqual([2480, 3508]);
    const found = await Promise.all(pictures.map(read));
    expect(found.map((page) => page['QRCode'].length)).toEqual([19, 5]);
    expect(found.flatMap((page) => page['QRCode']).sort()).toEqual(labels.map((item) => item.link).sort());
    expect(found.flatMap((page) => page['Code128']).sort()).toEqual(labels.map((item) => item.tag).sort());
  });

  it('a receipt PDF (Epson TM-T20IV): one tag per page, inside the 72 mm it prints', async () => {
    const layout = LAYOUTS['receipt-80'];
    const tags = ['ZB-LAP-0001', 'ZB-LAP-0002'];
    const pictures = await pdfPictures((await labelsPdf(layout, tags.map((tag) => label(tag)), all, 7)).output('arraybuffer'), 203);
    expect(pictures.map((page) => [page.width, page.height])).toEqual([[639, 639], [639, 639]]);
    for (const [index, page] of pictures.entries()) {
      expect(await read(page)).toEqual({ QRCode: [label(tags[index]).link], Code128: [tags[index]] });
      const dark = Array.from({ length: page.width * page.height }, (_, pixel) => pixel).filter((pixel) => page.data[pixel * 4] < 128).map((pixel) => pixel % page.width);
      const mm = (pixel: number) => (pixel / 203) * 25.4;
      expect(mm(dark.reduce((least, x) => Math.min(least, x), 1e9))).toBeGreaterThanOrEqual(3);
      expect(mm(dark.reduce((most, x) => Math.max(most, x), 0))).toBeLessThanOrEqual(75);
    }
    // The QR code is at least 25 mm wide, for short and long addresses.
    for (const origin of ['https://zebron.org', 'https://zebron--zebron-staging.us-east4.hosted.app']) {
      const squares = drawLabel(layout, label('ZB-LAP-0001', { link: tagLink(origin, ORG, 'ZB-LAP-0001') }), { ...all, barcode: false }).flatMap((shape) => (shape.kind === 'rect' ? [shape.x + shape.width] : []));
      expect(Math.max(...squares) - 2).toBeGreaterThanOrEqual(25);
      expect(Math.max(...squares) - 2).toBeLessThanOrEqual(34);
    }
  });

  it('a thermal PDF: one label per page, 50 × 25 mm', async () => {
    const pdf = await labelsPdf(LAYOUTS['thermal-50x25'], [label('ZB-LAP-0001'), label('ZB-LAP-0002')], all, 7);
    const pictures = await pdfPictures(pdf.output('arraybuffer'), 203);
    expect(pictures.map((page) => [page.width, page.height])).toEqual([[400, 200], [400, 200]]);
    expect((await read(pictures[1]))).toEqual({ QRCode: [label('ZB-LAP-0002').link], Code128: ['ZB-LAP-0002'] });
  });
});

describe('drawing', () => {
  it('stays inside the label and shows what was asked', () => {
    const logo = { data: 'data:image/png;base64,iVBORw0KGgo=', width: 256, height: 256 };
    for (const layout of Object.values(LAYOUTS)) {
      for (const options of [all, { ...all, logo }, { ...all, barcode: false, name: false, serial: false }]) {
        for (const tag of TAGS) {
          for (const shape of drawLabel(layout, label(tag), options)) {
            const right = shape.kind === 'text' ? shape.x + textWidth(shape.text, shape.size, shape.bold) : shape.x + shape.width;
            const bottom = shape.kind === 'text' ? shape.y : shape.y + shape.height;
            expect(shape.x).toBeGreaterThanOrEqual(1);
            expect(right, `${layout.id} ${tag}`).toBeLessThanOrEqual(layout.label.width - 1);
            expect(shape.kind === 'text' ? shape.y - shape.size : shape.y).toBeGreaterThanOrEqual(1);
            expect(bottom).toBeLessThanOrEqual(layout.label.height - 1);
          }
        }
      }
    }
    const texts = (options: LabelOptions) => drawLabel(LAYOUTS['a4-3x8'], label('ZB-LAP-0007'), options).flatMap((shape) => (shape.kind === 'text' ? [shape.text] : []));
    expect(texts(all)[0]).toBe('ZB-LAP-0007');
    expect(texts(all).at(-1)).toBe('S/N 5CD1234XYZ');
    expect(texts({ ...all, name: false, serial: false })).toEqual(['ZB-LAP-0007']);
  });

  it('cuts long names', () => {
    expect(fitText('Short', 40, 3, false, 2)).toEqual(['Short']);
    const lines = fitText('Ordinateur portable HP ProBook 450 G10 de la salle de formation', 35, 3, false, 2);
    expect(lines).toHaveLength(2);
    expect(lines[1]).toMatch(/\.\.\.$/);
  });

  it('starts at the chosen place of the sheet', () => {
    const pages = placeLabels(LAYOUTS['a4-3x8'], 3, 23);
    expect(pages.map((page) => page.map((place) => [place.index, place.x, place.y]))).toEqual([[[0, 140, 259.5]], [[1, 0, 0.5], [2, 70, 0.5]]]);
  });

  it('keeps names from adding markup to the print page', () => {
    const page = printPage(LAYOUTS['thermal-50x25'], [label('ZB-LAP-0001', { name: '<img src=x>&' })], all, 0);
    expect(page).toContain('@page{size:50mm 25mm;margin:0}');
    expect(page).not.toContain('<img');
    expect(page).toContain('&lt;img');
  });
});
