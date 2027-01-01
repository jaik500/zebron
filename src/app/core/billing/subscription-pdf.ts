import { PAYMENT_METHODS, SubscriptionInvoice, SubscriptionPayment, subscriptionMoney } from './subscription.model';

const MARGIN = 54;
const DARK: [number, number, number] = [3, 45, 66];
const BRAND: [number, number, number] = [0, 121, 121];
const TEXT: [number, number, number] = [31, 41, 55];
const MUTED: [number, number, number] = [107, 114, 128];
const RED: [number, number, number] = [185, 28, 28];

/** The PDF's own letters have no typographic spaces, quotes or dashes. */
const plain = (text: string): string =>
  text.replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014\u2212]/g, '-');

const longDay = (day: string, language: string): string =>
  new Intl.DateTimeFormat(language === 'fr' ? 'fr-FR' : 'en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

export interface SubscriptionPaper {
  title: string;
  parties: { heading: string; lines: string[] }[];
  facts: [string, string][];
  lines: [string, string][];
  totals: [string, string][];
  /** Printed in red: a cancelled paper must never pass for a good one. */
  cancelled: string;
  note: string;
}

/** Everything an invoice, or the receipt of its payment, says. Kept apart from the drawing, for the tests. */
export function subscriptionPaper(invoice: SubscriptionInvoice, payment: SubscriptionPayment | null, howToPay: { en: string; fr: string }, language: string): SubscriptionPaper {
  const fr = language === 'fr';
  const word = (en: string, french: string): string => (fr ? french : en);
  const amount = (value: number): string => subscriptionMoney(value, invoice.currency, language);
  const day = (value: string): string => longDay(value, language);
  const { seller, customer } = invoice;
  const method = PAYMENT_METHODS.find((item) => item.id === payment?.method)?.label ?? PAYMENT_METHODS[4].label;
  const period = payment ?? invoice;
  const cancelled = payment ? payment.status === 'cancelled' : invoice.status === 'cancelled';
  const reason = (payment ?? invoice).cancelReason;
  return {
    title: payment ? word(`Receipt ${payment.number}`, `Reçu ${payment.number}`) : word(`Invoice ${invoice.number}`, `Facture ${invoice.number}`),
    parties: [
      { heading: word('Seller', 'Vendeur'), lines: [seller.name, ...seller.address.split('\n'), seller.taxId ? `${word('Tax number', 'Numéro fiscal')}: ${seller.taxId}` : '', seller.email].filter(Boolean) },
      {
        heading: word('Customer', 'Client'),
        lines: [customer.name, customer.contact, ...customer.address.split('\n'), customer.niu ? `NIU: ${customer.niu}` : '', customer.rccm ? `RCCM: ${customer.rccm}` : ''].filter(Boolean),
      },
    ],
    facts: payment
      ? [
          [word('Payment received on', 'Paiement reçu le'), day(payment.receivedOn)],
          [word('Paid by', 'Moyen de paiement'), method[fr ? 'fr' : 'en']],
          [word('Payment reference', 'Référence du paiement'), payment.reference],
          [word('For invoice', 'Pour la facture'), invoice.number],
          [word('Period paid', 'Période payée'), word(`${day(period.from)} to ${day(period.to)}`, `du ${day(period.from)} au ${day(period.to)}`)],
        ]
      : [
          [word('Invoice date', 'Date de la facture'), day(invoice.issuedOn)],
          [word('Pay by', 'À payer au plus tard le'), day(invoice.dueOn)],
          [word('Period', 'Période'), word(`${day(period.from)} to ${day(period.to)}`, `du ${day(period.from)} au ${day(period.to)}`)],
          [word('Status', 'État'), invoice.status === 'paid' ? word(`Paid, receipt ${invoice.receiptNumber}`, `Payée, reçu ${invoice.receiptNumber}`) : cancelled ? word('Cancelled', 'Annulée') : word('To pay', 'À payer')],
        ],
    lines: invoice.lines.map((line) => [line.text[fr ? 'fr' : 'en'], amount(line.amount)]),
    totals: [
      ...(invoice.taxRate
        ? ([
            [word('Before tax', 'Montant hors taxe'), amount(invoice.net)],
            [`${word('VAT', 'TVA')} ${String(invoice.taxRate).replace('.', fr ? ',' : '.')}${fr ? ' ' : ''}%`, amount(invoice.tax)],
          ] as [string, string][])
        : []),
      [payment ? word('Total paid', 'Total payé') : word('Total to pay', 'Total à payer'), amount(invoice.total)],
    ],
    cancelled: cancelled ? `${word('CANCELLED', 'ANNULÉ')}${reason ? `: ${reason}` : ''}` : '',
    note: payment || invoice.status !== 'open' ? '' : howToPay[fr ? 'fr' : 'en'],
  };
}

/** Downloads the invoice, or the receipt when its payment is given. */
export async function downloadSubscriptionPaper(invoice: SubscriptionInvoice, payment: SubscriptionPayment | null, howToPay: { en: string; fr: string }, language: string): Promise<void> {
  const paper = subscriptionPaper(invoice, payment, howToPay, language);
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  const width = pdf.internal.pageSize.getWidth();
  const right = width - MARGIN;
  const write = (text: string, x: number, y: number, size: number, color: [number, number, number], bold = false, align: 'left' | 'right' = 'left', max = right - MARGIN): number => {
    pdf.setFont('helvetica', bold ? 'bold' : 'normal');
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
    const lines = pdf.splitTextToSize(plain(text), max) as string[];
    lines.forEach((line, index) => pdf.text(line, x, y + index * size * 1.4, { align }));
    return y + lines.length * size * 1.4;
  };

  pdf.setFillColor(...DARK);
  pdf.rect(0, 0, width, 76, 'F');
  pdf.setFillColor(...BRAND);
  pdf.rect(0, 76, width, 4, 'F');
  write(paper.title, MARGIN, 46, 18, [255, 255, 255], true);
  write('Zebron', right, 46, 12, [255, 255, 255], true, 'right');

  let y = 112;
  if (paper.cancelled) y = write(paper.cancelled, MARGIN, y, 13, RED, true) + 10;
  const column = (right - MARGIN) / 2;
  const ends = paper.parties.map((party, index) => {
    const x = MARGIN + index * column;
    let at = write(party.heading, x, y, 9, MUTED, true);
    party.lines.forEach((line, position) => (at = write(line, x, at + 3, 10, TEXT, position === 0, 'left', column - 16)));
    return at;
  });
  y = Math.max(...ends) + 18;
  for (const [label, value] of paper.facts) {
    write(label, MARGIN, y, 10, MUTED, true, 'left', 160);
    y = write(value, MARGIN + 170, y, 10, TEXT, false, 'left', right - MARGIN - 170) + 4;
  }
  y += 16;
  pdf.setDrawColor(209, 213, 219);
  for (const [label, value] of paper.lines) {
    pdf.line(MARGIN, y - 13, right, y - 13);
    write(value, right, y, 10, TEXT, false, 'right');
    y = write(label, MARGIN, y, 10, TEXT, false, 'left', right - MARGIN - 130) + 10;
  }
  pdf.line(MARGIN, y - 13, right, y - 13);
  paper.totals.forEach(([label, value], index) => {
    const last = index === paper.totals.length - 1;
    write(label, right - 140, y + 4, last ? 12 : 10, last ? DARK : MUTED, last, 'right');
    y = write(value, right, y + 4, last ? 12 : 10, last ? DARK : TEXT, last, 'right') + 4;
  });
  if (paper.note) write(paper.note, MARGIN, y + 24, 10, TEXT);
  pdf.save(`${(payment ?? invoice).number}.pdf`);
}
