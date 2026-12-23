import qrcode from 'qrcode-generator';

import { QUIET_MODULES, code128 } from './code128';

/**
 * Tag labels (ZEB-INV-ARC-001, 8.3 and 8.4): one drawing in millimetres,
 * used for the preview, the print page (SVG) and the PDF, so all three are
 * the same. Pure: tests/unit/inventory-labels.test.ts reads the codes back.
 */

export type LayoutId = 'a4-3x8' | 'receipt-80' | 'thermal-50x25';

export interface Layout {
  id: LayoutId;
  name: string;
  page: { width: number; height: number };
  columns: number;
  rows: number;
  label: { width: number; height: number };
  margin: { x: number; y: number };
  /** Narrowest bar a printer of this kind draws well, and the step bars must fit (thermal: 203 dots per inch). */
  bar: { min: number; step: number; inset: number; height: number; gap: number };
  pad: { x: number; y: number };
  /** The QR code: at least 15 mm, so a phone reads it at arm's length. With a step, its squares are whole printer dots. */
  qr: { min: number; max: number; step: number; gap: number };
  text: { tag: number; small: number; logo: boolean };
}

export const LAYOUTS: Record<LayoutId, Layout> = {
  'a4-3x8': {
    id: 'a4-3x8',
    name: 'A4 sheet, 24 labels (70 × 37 mm)',
    page: { width: 210, height: 297 },
    columns: 3,
    rows: 8,
    label: { width: 70, height: 37 },
    margin: { x: 0, y: 0.5 },
    bar: { min: 0.19, step: 0, inset: 5, height: 8, gap: 1.5 },
    pad: { x: 5, y: 4 },
    qr: { min: 15, max: 22, step: 0, gap: 2.5 },
    text: { tag: 4.2, small: 2.8, logo: true },
  },
  // Epson TM-T20IV and similar: 203 dots per inch, prints 72 mm of an 80 mm roll, from 3 mm. One tag
  // per page, so the printer cuts after each. The page is square: a page wider than it is long gets
  // turned by many receipt printer drivers. The end stays blank, to fold behind or cut off.
  'receipt-80': {
    id: 'receipt-80',
    name: 'Receipt paper 80 mm (Epson TM-T20IV)',
    page: { width: 80, height: 80 },
    columns: 1,
    rows: 1,
    label: { width: 72, height: 48 },
    margin: { x: 3, y: 0 },
    bar: { min: 0.25, step: 0.125, inset: 0, height: 8, gap: 2 },
    pad: { x: 2, y: 2 },
    qr: { min: 25, max: 34, step: 0.125, gap: 3.5 },
    text: { tag: 5, small: 3.4, logo: false },
  },
  'thermal-50x25': {
    id: 'thermal-50x25',
    name: 'Thermal labels (50 × 25 mm)',
    page: { width: 50, height: 25 },
    columns: 1,
    rows: 1,
    label: { width: 50, height: 25 },
    margin: { x: 0, y: 0 },
    bar: { min: 0.25, step: 0.125, inset: 0, height: 5, gap: 1 },
    pad: { x: 2, y: 2 },
    qr: { min: 15, max: 20, step: 0, gap: 2.5 },
    text: { tag: 3.6, small: 2.6, logo: false },
  },
};

export const MAX_LABELS = 500;

export interface LabelContent {
  tag: string;
  /** The address in the QR code. */
  link: string;
  name: string;
  serial: string;
}

export interface LabelLogo {
  /** A PNG or JPEG data address. */
  data: string;
  width: number;
  height: number;
}

export interface LabelOptions {
  name: boolean;
  serial: boolean;
  barcode: boolean;
  logo: LabelLogo | null;
}

export type Shape =
  | { kind: 'rect'; x: number; y: number; width: number; height: number }
  /** `y` is the baseline; `size` the letter height (font size) in millimetres. */
  | { kind: 'text'; x: number; y: number; size: number; bold: boolean; text: string }
  | { kind: 'image'; x: number; y: number; width: number; height: number; data: string };

// Widths of Helvetica letters, in thousandths of the font size: enough to cut a text that is too long.
const NARROW = /[ijlItf.,:;|!'()[\] -]/;
const WIDE = /[mwMW@%]/;
export function textWidth(text: string, size: number, bold: boolean): number {
  let units = 0;
  for (const letter of text) units += NARROW.test(letter) ? 300 : WIDE.test(letter) ? 880 : /[A-Z0-9]/.test(letter) ? 680 : 560;
  return (units / 1000) * size * (bold ? 1.05 : 1);
}

/** Cuts a text into at most `lines` lines that fit; the last one ends in "..." when something is left out. */
export function fitText(text: string, width: number, size: number, bold: boolean, lines: number): string[] {
  const fits = (value: string) => textWidth(value, size, bold) <= width;
  const result: string[] = [];
  let rest = text.replace(/\s+/g, ' ').trim();
  while (rest && result.length < lines) {
    if (fits(rest)) return [...result, rest];
    let cut = rest.length;
    while (cut > 1 && !fits(rest.slice(0, cut))) cut--;
    if (result.length === lines - 1) {
      while (cut > 1 && !fits(`${rest.slice(0, cut).trimEnd()}...`)) cut--;
      return [...result, `${rest.slice(0, cut).trimEnd()}...`];
    }
    const space = rest.lastIndexOf(' ', cut);
    if (space > 2) cut = space;
    result.push(rest.slice(0, cut).trimEnd());
    rest = rest.slice(cut).trimStart();
  }
  return result;
}

/** The QR code (error correction M) as rectangles, `size` millimetres wide. */
export function qrShapes(text: string, x: number, y: number, size: number): Shape[] {
  const qr = qrcode(0, 'M');
  qr.addData(text, 'Byte');
  qr.make();
  const count = qr.getModuleCount();
  const module = size / count;
  const shapes: Shape[] = [];
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      if (!qr.isDark(row, column)) continue;
      const start = column;
      while (column + 1 < count && qr.isDark(row, column + 1)) column++;
      // A hair taller than the row, so no white line shows between rows.
      shapes.push({ kind: 'rect', x: x + start * module, y: y + row * module, width: (column - start + 1) * module, height: module * 1.02 });
    }
  }
  return shapes;
}

/** The side of a QR code on this layout: the smallest one with squares of whole dots, or as large as fits. */
function qrSize(text: string, layout: Layout, room: number): number {
  const { min, max, step } = layout.qr;
  if (!step) return Math.max(min, Math.min(room, max));
  const qr = qrcode(0, 'M');
  qr.addData(text, 'Byte');
  qr.make();
  const count = qr.getModuleCount();
  return Math.min(max, Math.ceil(min / count / step - 1e-9) * step * count);
}

/** The width of one bar module, or 0 when the barcode cannot be printed well in `width` millimetres. */
export function barModule(text: string, width: number, bar: Pick<Layout['bar'], 'min' | 'step'>): number {
  const modules = code128(text).width + 2 * QUIET_MODULES;
  let module = Math.min(width / modules, 0.4);
  if (bar.step) module = Math.floor(module / bar.step + 1e-9) * bar.step;
  return module >= bar.min ? module : 0;
}

/** The barcode, centred in the given box; nothing when it does not fit. */
export function barcodeShapes(text: string, x: number, y: number, width: number, height: number, bar: Layout['bar']): Shape[] {
  const module = barModule(text, width, bar);
  if (!module) return [];
  const { bars, width: modules } = code128(text);
  let left = x + (width - modules * module) / 2;
  if (bar.step) left = Math.round(left / bar.step) * bar.step;
  return bars.map((item) => ({ kind: 'rect', x: left + item.x * module, y, width: item.width * module, height }));
}

const LINE = 1.2;

/** One label, from its top left corner. */
export function drawLabel(layout: Layout, content: LabelContent, options: LabelOptions): Shape[] {
  const shapes: Shape[] = [];
  const { width, height } = layout.label;
  const { pad, bar, text: letters } = layout;
  const inner = height - 2 * pad.y;
  const bars = options.barcode ? barcodeShapes(content.tag, bar.inset, height - pad.y - bar.height, width - 2 * bar.inset, bar.height, bar) : [];
  const upper = bars.length ? inner - bar.height - bar.gap : inner;
  const qr = qrSize(content.link, layout, upper);
  shapes.push(...qrShapes(content.link, pad.x, pad.y, qr));

  const left = pad.x + qr + layout.qr.gap;
  const room = width - pad.x - left;
  let y = pad.y;
  if (options.logo && letters.logo) {
    const scale = Math.min(room / options.logo.width, 6 / options.logo.height);
    const size = { width: options.logo.width * scale, height: options.logo.height * scale };
    shapes.push({ kind: 'image', x: left, y, ...size, data: options.logo.data });
    y += size.height + 1;
  }
  const write = (text: string, size: number, bold: boolean, lines: number) => {
    for (const line of fitText(text, room, size, bold, lines)) {
      if (y + size > pad.y + upper + 0.3) return;
      shapes.push({ kind: 'text', x: left, y: y + size * 0.8, size, bold, text: line });
      y += size * LINE;
    }
  };
  // The tag is never cut: smaller letters when it is long.
  let tagSize = letters.tag;
  while (tagSize > 1.6 && textWidth(content.tag, tagSize, true) > room) tagSize -= 0.1;
  shapes.push({ kind: 'text', x: left, y: y + tagSize * 0.8, size: tagSize, bold: true, text: content.tag });
  y += tagSize * LINE + 0.4;
  const small = letters.small;
  if (options.name) write(content.name, small, false, options.logo && letters.logo ? 1 : 2);
  if (options.serial && content.serial) write(`S/N ${content.serial}`, small - 0.2, false, 1);
  shapes.push(...bars);
  return shapes;
}

/** Where each label goes: pages of places, starting at place `start` (0 is the first) of the first page. */
export function placeLabels(layout: Layout, count: number, start: number): { index: number; x: number; y: number }[][] {
  const perPage = layout.columns * layout.rows;
  const first = perPage > 1 ? Math.min(Math.max(0, Math.floor(start)), perPage - 1) : 0;
  const pages: { index: number; x: number; y: number }[][] = [];
  for (let index = 0; index < count; index++) {
    const position = first + index;
    const page = Math.floor(position / perPage);
    const place = position % perPage;
    (pages[page] ??= []).push({
      index,
      x: layout.margin.x + (place % layout.columns) * layout.label.width,
      y: layout.margin.y + Math.floor(place / layout.columns) * layout.label.height,
    });
  }
  return pages;
}

const round = (value: number) => Math.round(value * 1000) / 1000;
const escape = (text: string) => text.replace(/[&<>"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character]!);

/** The shapes as SVG, moved by x and y. */
export function shapesSvg(shapes: Shape[], x = 0, y = 0): string {
  let path = '';
  let rest = '';
  for (const shape of shapes) {
    if (shape.kind === 'rect') path += `M${round(x + shape.x)} ${round(y + shape.y)}h${round(shape.width)}v${round(shape.height)}h${round(-shape.width)}z`;
    else if (shape.kind === 'text') {
      rest += `<text x="${round(x + shape.x)}" y="${round(y + shape.y)}" font-family="Helvetica,Arial,sans-serif" font-size="${round(shape.size)}"${shape.bold ? ' font-weight="700"' : ''}>${escape(shape.text)}</text>`;
    } else if (/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(shape.data)) {
      rest += `<image x="${round(x + shape.x)}" y="${round(y + shape.y)}" width="${round(shape.width)}" height="${round(shape.height)}" href="${shape.data}"/>`;
    }
  }
  return `<path d="${path}"/>${rest}`;
}

export function svg(width: number, height: number, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}mm" height="${height}mm"><rect width="${width}" height="${height}" fill="#fff"/><g fill="#000">${body}</g></svg>`;
}
