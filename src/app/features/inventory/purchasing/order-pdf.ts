import type { jsPDF } from 'jspdf';

import { isDemoPage } from '../../../core/demo/demo-page';
import type { LabelLogo } from '../labels/label-drawing';
import { money } from '../inventory-model';
import { quantity } from '../stock/stock-model';
import { PurchaseOrder, countedIn } from './purchase-model';

/**
 * A purchase order as an A4 PDF, in English or French whatever the language
 * of the person: the supplier's counts. Made on the device from the issued
 * order, which no longer changes, so it is the same each time. Loaded only
 * when somebody asks for it.
 */
export type OrderLanguage = 'en' | 'fr';

const WORDS = {
  en: {
    title: 'PURCHASE ORDER', number: 'Number', date: 'Date', from: 'Ordered by', to: 'Supplier', deliver: 'Deliver to', expected: 'Expected on', terms: 'Payment terms', request: 'Request',
    item: 'Item', qty: 'Quantity', price: 'Unit price', amount: 'Amount', total: 'Total', conditions: 'Conditions and notes', signed: 'For {name}', by: 'Issued by {name}', page: 'Page {page} of {pages}',
    cancelled: 'CANCELLED', carton: 'carton', niu: 'Tax ID', rccm: 'Trade register', contact: 'Contact', quote: 'Please write the number {number} on your delivery note and invoice.',
  },
  fr: {
    title: 'BON DE COMMANDE', number: 'Numéro', date: 'Date', from: 'Commandé par', to: 'Fournisseur', deliver: 'Livrer à', expected: 'Attendu le', terms: 'Conditions de paiement', request: 'Demande',
    item: 'Article', qty: 'Quantité', price: 'Prix unitaire', amount: 'Montant', total: 'Total', conditions: 'Conditions et remarques', signed: 'Pour {name}', by: 'Émis par {name}', page: 'Page {page} sur {pages}',
    cancelled: 'ANNULÉ', carton: 'carton', niu: 'NIU', rccm: 'RCCM', contact: 'Contact', quote: 'Merci d\'indiquer le numéro {number} sur votre bon de livraison et votre facture.',
  },
} as const;

/** The PDF's own font knows the letters of English and French, but not narrow spaces or curly quotes. */
const plain = (text: string): string => text.replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014\u2212]/g, '-');
const fill = (text: string, values: Record<string, string | number>): string => text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));

const LEFT = 15;
const RIGHT = 195;
const BOTTOM = 277;

export interface OrderBrand {
  /** The organization's accent color, #rrggbb. */
  color: string;
  logo: LabelLogo | null;
}

export async function orderPdf(order: PurchaseOrder, language: OrderLanguage, brand: OrderBrand, compress = true): Promise<jsPDF> {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress });
  const words = WORDS[language];
  const amount = (value: number) => plain(money(value, order.currency, language));
  const day = (date: string) => (date ? plain(new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))) : '');
  const font = (size: number, bold = false, color = '#1e293b') => {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(size);
    pdf.setTextColor(color);
  };
  const wrap = (text: string, width: number): string[] => pdf.splitTextToSize(plain(text), width) as string[];
  const buyer = order.buyer?.name ?? '';

  // Head: logo and name, then the title and number on the right.
  let y = 15;
  let x = LEFT;
  if (brand.logo) {
    const scale = Math.min(32 / brand.logo.width, 20 / brand.logo.height);
    pdf.addImage(brand.logo.data, 'PNG', LEFT, y, brand.logo.width * scale, brand.logo.height * scale);
    x += brand.logo.width * scale + 4;
  }
  font(13, true);
  pdf.text(wrap(buyer, 105 - x).slice(0, 2), x, y + 6);
  font(17, true, brand.color);
  pdf.text(isDemoPage() ? `DEMO - ${words.title}` : words.title, RIGHT, y + 6, { align: 'right' });
  font(11, true);
  pdf.text(plain(order.number), RIGHT, y + 13, { align: 'right' });
  font(9);
  pdf.text(day(order.issuedOn), RIGHT, y + 18, { align: 'right' });
  y += 24;
  pdf.setDrawColor(brand.color);
  pdf.setLineWidth(0.8);
  pdf.line(LEFT, y, RIGHT, y);
  y += 7;

  // Who orders, who delivers, and where.
  const { supplier } = order;
  const block = (title: string, name: string, lines: string[], left: number): number => {
    font(8, true, brand.color);
    pdf.text(title, left, y);
    font(10, true);
    const first = wrap(name, 55);
    pdf.text(first, left, y + 5);
    font(9);
    const rest = lines.filter(Boolean).flatMap((line) => wrap(line, 55));
    if (rest.length) pdf.text(rest, left, y + 5 + first.length * 4.5);
    return 5 + first.length * 4.5 + rest.length * 3.9;
  };
  const heights = [
    block(words.from, buyer, [order.buyer?.address ?? '', order.buyer?.niu ? `${words.niu}: ${order.buyer.niu}` : '', order.buyer?.rccm ? `${words.rccm}: ${order.buyer.rccm}` : ''], LEFT),
    block(words.to, supplier.name, [supplier.contact ? `${words.contact}: ${supplier.contact}` : '', supplier.address, supplier.phone, supplier.email, supplier.niu ? `${words.niu}: ${supplier.niu}` : ''], 77),
    block(words.deliver, order.storeName, [order.storeAddress, order.expectedAt ? `${words.expected}: ${day(order.expectedAt)}` : ''], 139),
  ];
  y += Math.max(...heights) + 4;

  // The lines.
  const columns = { qty: 122, price: 158, amount: RIGHT - 2 };
  const head = () => {
    pdf.setFillColor(brand.color);
    pdf.rect(LEFT, y, RIGHT - LEFT, 7, 'F');
    font(9, true, '#ffffff');
    pdf.text(words.item, LEFT + 2, y + 4.8);
    pdf.text(words.qty, columns.qty, y + 4.8, { align: 'right' });
    pdf.text(words.price, columns.price, y + 4.8, { align: 'right' });
    pdf.text(words.amount, columns.amount, y + 4.8, { align: 'right' });
    y += 7;
  };
  /** Room for something this high, on a new page when needed. */
  const room = (height: number, table = false) => {
    if (y + height <= BOTTOM) return;
    pdf.addPage();
    y = 15;
    if (table) head();
  };
  head();
  pdf.setLineWidth(0.1);
  pdf.setDrawColor('#cbd5e1');
  for (const line of order.lines) {
    font(9);
    const name = wrap(line.name, 82);
    const pack = line.per ? plain(`${line.perName || words.carton} x ${quantity(line.per, line.unit, language)}`) : '';
    const height = Math.max(name.length + (pack ? 1 : 0), 1) * 4 + 3;
    room(height, true);
    font(9);
    pdf.text(name, LEFT + 2, y + 4.5);
    if (pack) {
      font(8, false, '#64748b');
      pdf.text(pack, LEFT + 2, y + 4.5 + name.length * 4);
      font(9);
    }
    pdf.text(plain(quantity(line.qty, countedIn(line), language)), columns.qty, y + 4.5, { align: 'right' });
    pdf.text(amount(line.unitPrice), columns.price, y + 4.5, { align: 'right' });
    pdf.text(amount(line.total), columns.amount, y + 4.5, { align: 'right' });
    y += height;
    pdf.line(LEFT, y, RIGHT, y);
  }
  room(12);
  font(11, true);
  pdf.text(words.total, columns.price, y + 7, { align: 'right' });
  pdf.text(amount(order.total), columns.amount, y + 7, { align: 'right' });
  y += 15;

  const paragraph = (title: string, text: string) => {
    if (!text) return;
    font(9);
    const lines = text.split('\n').flatMap((part) => wrap(part, RIGHT - LEFT));
    room(9);
    font(9, true, brand.color);
    pdf.text(title, LEFT, y);
    y += 4.5;
    font(9);
    for (const line of lines) {
      room(4);
      pdf.text(line, LEFT, y);
      y += 4;
    }
    y += 3;
  };
  paragraph(words.terms, supplier.paymentTerms);
  paragraph(words.conditions, order.note);
  room(34);
  font(9);
  pdf.text(wrap(fill(words.quote, { number: order.number }), RIGHT - LEFT), LEFT, y);
  y += 9;
  pdf.text(wrap(fill(words.signed, { name: buyer }), 70), 125, y);
  pdf.setDrawColor('#94a3b8');
  pdf.line(125, y + 18, RIGHT, y + 18);
  font(8, false, '#64748b');
  pdf.text(plain(fill(words.by, { name: order.issuedByName })), 125, y + 22);

  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    pdf.setPage(page);
    font(8, false, '#64748b');
    pdf.text(plain(`${order.number}${order.requestNumber ? ` · ${words.request} ${order.requestNumber}` : ''}`), LEFT, 288);
    pdf.text(fill(words.page, { page, pages }), RIGHT, 288, { align: 'right' });
    if (order.status === 'cancelled') {
      font(60, true, '#fca5a5');
      pdf.text(words.cancelled, 105, 170, { align: 'center', angle: 35 });
    }
  }
  pdf.setProperties({ title: `${words.title} ${order.number}`, author: plain(buyer) });
  return pdf;
}
