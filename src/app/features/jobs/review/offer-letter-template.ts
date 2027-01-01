/**
 * Offer letters (ZEB-PLT-ARC-004 phase 3): the letter itself, in English or
 * French, whatever language the page is in. Pure functions, tested in
 * tests/unit/offer-letter-template.test.ts.
 *
 * The letter is a plain template: it makes no claim about legal review. The
 * page tells the organization to check it against local labour law.
 *
 * functions/src/offer-letter-text.ts holds the same wording for the PDF Zebron
 * emails: change both together (tests/unit/offer-letter-email.test.ts compares).
 */

export type OfferLanguage = 'en' | 'fr';
export type OfferEmployeeType = 'employee' | 'contractor' | 'intern' | 'volunteer';

export interface OfferLetter {
  language: OfferLanguage;
  candidateName: string;
  jobTitle: string;
  type: OfferEmployeeType;
  startDate: number;
  pay: { amount: number; currency: 'XAF' | 'USD'; period: 'hour' | 'month' | 'year' } | null;
  placeOfWork: string;
  manager: string;
  replyBy: number;
  extraTerms: string;
  signatoryName: string;
  signatoryTitle: string;
  employerName: string;
  employerAddress: string;
  employerLogoUrl: string;
  revision: number;
  updatedAt: number | null;
  updatedByName: string;
  sent: { at: number | null; byName: string; note: string; emailId?: string; notDelivered?: boolean } | null;
  /** Emails Zebron sent of this letter, newest first. */
  emails?: OfferLetterEmail[];
}

/** One email of a letter (functions/src/offer-letter-email-core.ts). */
export interface OfferLetterEmail {
  id: string;
  revision: number;
  at: number;
  byName: string;
  to: string;
  senderName: string;
  replyTo: string;
  status: 'sending' | 'sent' | 'test' | 'failed' | 'not_delivered';
}

/** What the "Send by email" step shows before anything is sent. */
export interface OfferEmailOptions {
  to: string;
  senders: Array<{ id: string; name: string; replyTo: string }>;
  defaultSender: string;
  left: number;
  /** Why no letter may go today, or "". */
  reason: string;
  subject: string;
  message: string;
  /** Staging: this address gets no email. */
  testOnly: boolean;
}

/** The letter in blocks, ready to show or print. */
export interface OfferLetterBlocks {
  title: string;
  date: string;
  greeting: string;
  paragraphs: string[];
  extraTerms: string[];
  closing: string;
  acceptanceTitle: string;
  acceptanceText: string;
  acceptanceFields: string[];
}

const TYPE_TEXT: Record<OfferLanguage, Record<OfferEmployeeType, string>> = {
  en: { employee: 'an employee', contractor: 'an independent contractor', intern: 'an intern', volunteer: 'a volunteer' },
  fr: { employee: 'salarié(e)', contractor: 'prestataire indépendant(e)', intern: 'stagiaire', volunteer: 'bénévole' },
};

const PERIOD_TEXT: Record<OfferLanguage, Record<string, string>> = {
  en: { hour: 'per hour', month: 'per month', year: 'per year' },
  fr: { hour: 'par heure', month: 'par mois', year: 'par an' },
};

function locale(language: OfferLanguage): string {
  return language === 'fr' ? 'fr-FR' : 'en-GB';
}

export function letterDate(millis: number, language: OfferLanguage): string {
  return new Intl.DateTimeFormat(locale(language), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(millis);
}

export function letterPay(pay: NonNullable<OfferLetter['pay']>, language: OfferLanguage): string {
  const amount = new Intl.NumberFormat(locale(language), { maximumFractionDigits: 2 }).format(pay.amount);
  const currency = pay.currency === 'XAF' ? 'FCFA' : language === 'fr' ? 'dollars US' : 'US dollars';
  return `${amount} ${currency} ${PERIOD_TEXT[language][pay.period]}`;
}

/** The letter's wording. `today` is the date printed on the letter. */
export function offerLetterBlocks(letter: OfferLetter, today = Date.now()): OfferLetterBlocks {
  const fr = letter.language === 'fr';
  const lang = letter.language;
  const paragraphs: string[] = [];
  paragraphs.push(
    fr
      ? `Nous avons le plaisir de vous proposer le poste de ${letter.jobTitle} au sein de ${letter.employerName}, en qualité de ${TYPE_TEXT.fr[letter.type]}.`
      : `We are pleased to offer you the position of ${letter.jobTitle} at ${letter.employerName}, as ${TYPE_TEXT.en[letter.type]}.`,
  );
  const details: string[] = [fr ? `Vous commencerez le ${letterDate(letter.startDate, lang)}.` : `Your start date will be ${letterDate(letter.startDate, lang)}.`];
  if (letter.placeOfWork) details.push(fr ? `Votre lieu de travail sera : ${letter.placeOfWork}.` : `Your place of work will be ${letter.placeOfWork}.`);
  if (letter.manager) details.push(fr ? `Vous serez placé(e) sous la responsabilité de ${letter.manager}.` : `You will report to ${letter.manager}.`);
  paragraphs.push(details.join(' '));
  if (letter.pay) {
    paragraphs.push(fr ? `Votre rémunération sera de ${letterPay(letter.pay, lang)}.` : `Your pay will be ${letterPay(letter.pay, lang)}.`);
  }
  paragraphs.push(
    fr
      ? `Merci de nous confirmer votre accord au plus tard le ${letterDate(letter.replyBy, lang)}, en signant ci-dessous et en nous retournant un exemplaire de cette lettre.`
      : `Please confirm your acceptance by ${letterDate(letter.replyBy, lang)} by signing below and returning a copy of this letter to us.`,
  );
  paragraphs.push(fr ? 'Nous nous réjouissons de vous accueillir dans notre équipe.' : 'We look forward to welcoming you to the team.');
  return {
    title: fr ? 'Lettre d’offre d’emploi' : 'Offer letter',
    date: letterDate(today, lang),
    greeting: fr ? `Bonjour ${letter.candidateName},` : `Dear ${letter.candidateName},`,
    paragraphs,
    extraTerms: letter.extraTerms ? letter.extraTerms.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean) : [],
    closing: fr ? 'Cordialement,' : 'Yours sincerely,',
    acceptanceTitle: fr ? 'Acceptation' : 'Acceptance',
    acceptanceText: fr
      ? `Je soussigné(e), ${letter.candidateName}, accepte l’offre décrite dans cette lettre.`
      : `I, ${letter.candidateName}, accept the offer set out in this letter.`,
    acceptanceFields: fr ? ['Signature', 'Date'] : ['Signature', 'Date'],
  };
}

function escape(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

/**
 * The letter as a standalone HTML page: printed (Print or save as PDF) or
 * downloaded as a .doc that Word and LibreOffice open. Every value is escaped.
 */
export function offerLetterHtml(letter: OfferLetter, today = Date.now()): string {
  const b = offerLetterBlocks(letter, today);
  const colon = letter.language === 'fr' ? ' :' : ':';
  const lines = (text: string) => escape(text).replace(/\n/g, '<br>');
  const logo = /^https:\/\//.test(letter.employerLogoUrl) ? `<img src="${escape(letter.employerLogoUrl)}" alt="" style="max-height:64px;max-width:200px">` : '';
  return `<!DOCTYPE html>
<html lang="${letter.language}"><head><meta charset="utf-8"><title>${escape(b.title)} - ${escape(letter.candidateName)}</title>
<style>
body{font-family:Georgia,'Times New Roman',serif;color:#111;max-width:680px;margin:32px auto;padding:0 24px;font-size:12pt;line-height:1.5}
header{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:1px solid #999;padding-bottom:12px;margin-bottom:24px}
.employer{font-weight:bold;font-size:14pt}.address{font-size:10pt;color:#444}
h1{font-size:15pt;margin:24px 0 16px}.date{text-align:right}
.sign{margin-top:32px}.accept{margin-top:40px;border-top:1px solid #999;padding-top:16px}
.field{margin-top:24px}
@media print{body{margin:0 auto}}
</style></head><body>
<header><div><div class="employer">${escape(letter.employerName)}</div>${letter.employerAddress ? `<div class="address">${lines(letter.employerAddress)}</div>` : ''}</div>${logo}</header>
<p class="date">${escape(b.date)}</p>
<p>${escape(letter.candidateName)}</p>
<h1>${escape(b.title)}${colon} ${escape(letter.jobTitle)}</h1>
<p>${escape(b.greeting)}</p>
${b.paragraphs.slice(0, -2).map((p) => `<p>${escape(p)}</p>`).join('\n')}
${b.extraTerms.map((p) => `<p>${lines(p)}</p>`).join('\n')}
${b.paragraphs.slice(-2).map((p) => `<p>${escape(p)}</p>`).join('\n')}
<p>${escape(b.closing)}</p>
<div class="sign"><p>${escape(letter.signatoryName)}${letter.signatoryTitle ? `<br>${escape(letter.signatoryTitle)}` : ''}<br>${escape(letter.employerName)}</p></div>
<div class="accept"><p><strong>${escape(b.acceptanceTitle)}</strong></p><p>${escape(b.acceptanceText)}</p>
${b.acceptanceFields.map((f) => `<p class="field">${escape(f)}${colon} ______________________________</p>`).join('\n')}</div>
</body></html>`;
}

/** A file name for the download, e.g. offer-letter-aicha-n-rev2.doc. */
export function offerLetterFileName(letter: OfferLetter): string {
  const slug = letter.candidateName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return `${letter.language === 'fr' ? 'lettre-offre' : 'offer-letter'}-${slug || 'candidate'}-rev${letter.revision || 1}.doc`;
}
