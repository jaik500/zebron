import type { jsPDF } from 'jspdf';

import { LabelContent, LabelOptions, Layout, Shape, drawLabel, placeLabels, shapesSvg, svg } from './label-drawing';

/** Labels as a PDF or a print page. Loaded only when somebody prints. */

const POINTS_PER_MM = 72 / 25.4;

function drawInPdf(pdf: jsPDF, shapes: Shape[], x: number, y: number): void {
  for (const shape of shapes) {
    if (shape.kind === 'rect') pdf.rect(x + shape.x, y + shape.y, shape.width, shape.height, 'F');
    else if (shape.kind === 'text') {
      pdf.setFont('helvetica', shape.bold ? 'bold' : 'normal');
      pdf.setFontSize(shape.size * POINTS_PER_MM);
      pdf.text(shape.text, x + shape.x, y + shape.y);
    } else pdf.addImage(shape.data, shape.data.startsWith('data:image/png') ? 'PNG' : 'JPEG', x + shape.x, y + shape.y, shape.width, shape.height, 'logo');
  }
}

export async function labelsPdf(layout: Layout, labels: LabelContent[], options: LabelOptions, start: number): Promise<jsPDF> {
  const { jsPDF } = await import('jspdf');
  const { width, height } = layout.page;
  const orientation = width > height ? 'landscape' : 'portrait';
  const pdf = new jsPDF({ unit: 'mm', format: [width, height], orientation, compress: true });
  pdf.setFillColor(0, 0, 0);
  pdf.setTextColor(0, 0, 0);
  // The page fills the paper: no "fit to page" shrinking in the reader's print dialog.
  pdf.viewerPreferences({ PrintScaling: 'None' });
  placeLabels(layout, labels.length, start).forEach((page, index) => {
    if (index) pdf.addPage([width, height], orientation);
    for (const place of page ?? []) drawInPdf(pdf, drawLabel(layout, labels[place.index], options), place.x, place.y);
  });
  return pdf;
}

/** A page for the browser's print dialog, one sheet per page, at the exact size. */
export function printPage(layout: Layout, labels: LabelContent[], options: LabelOptions, start: number): string {
  const { width, height } = layout.page;
  const pages = placeLabels(layout, labels.length, start).map((page) =>
    svg(width, height, (page ?? []).map((place) => shapesSvg(drawLabel(layout, labels[place.index], options), place.x, place.y)).join('')),
  );
  return `<!doctype html><html><head><meta charset="utf-8"><title>Tags</title><style>@page{size:${width}mm ${height}mm;margin:0}html,body{margin:0;padding:0;background:#fff}svg{display:block;break-after:page;break-inside:avoid}svg:last-child{break-after:auto}</style></head><body>${pages.join('')}</body></html>`;
}

/** Opens the browser's print dialog for the page, in a hidden frame. */
export function printHtml(html: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    frame.onload = () => {
      const view = frame.contentWindow;
      if (!view) return reject(new Error('No print frame.'));
      const remove = () => setTimeout(() => frame.remove(), 500);
      view.addEventListener('afterprint', remove);
      // Some phones never say that printing ended.
      setTimeout(() => frame.remove(), 300_000);
      view.focus();
      view.print();
      resolve();
    };
    frame.srcdoc = html;
    document.body.appendChild(frame);
  });
}
