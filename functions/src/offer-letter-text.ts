/* eslint-disable max-len, require-jsdoc */
/**
 * The offer letter's wording for the PDF Zebron emails (offer-letter-pdf.ts).
 *
 * The same text as src/app/features/jobs/review/offer-letter-template.ts,
 * which the browser shows and prints: functions cannot import from src/app.
 * Change both together; tests/unit/offer-letter-email.test.ts compares them.
 */
import { OfferLetterInput } from "./offer-letters-core";

export type OfferLanguage = "en" | "fr";
export type OfferEmployeeType = "employee" | "contractor" | "intern" | "volunteer";
export type OfferLetterText = OfferLetterInput;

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
  en: { employee: "an employee", contractor: "an independent contractor", intern: "an intern", volunteer: "a volunteer" },
  fr: { employee: "salarié(e)", contractor: "prestataire indépendant(e)", intern: "stagiaire", volunteer: "bénévole" },
};

const PERIOD_TEXT: Record<OfferLanguage, Record<string, string>> = {
  en: { hour: "per hour", month: "per month", year: "per year" },
  fr: { hour: "par heure", month: "par mois", year: "par an" },
};

function locale(language: OfferLanguage): string {
  return language === "fr" ? "fr-FR" : "en-GB";
}

export function letterDate(millis: number, language: OfferLanguage): string {
  return new Intl.DateTimeFormat(locale(language), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(millis);
}

export function letterPay(pay: NonNullable<OfferLetterText["pay"]>, language: OfferLanguage): string {
  const amount = new Intl.NumberFormat(locale(language), { maximumFractionDigits: 2 }).format(pay.amount);
  const currency = pay.currency === "XAF" ? "FCFA" : language === "fr" ? "dollars US" : "US dollars";
  return `${amount} ${currency} ${PERIOD_TEXT[language][pay.period]}`;
}

/** The letter's wording. `today` is the date printed on the letter. */
export function offerLetterBlocks(letter: OfferLetterText, today = Date.now()): OfferLetterBlocks {
  const fr = letter.language === "fr";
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
  paragraphs.push(details.join(" "));
  if (letter.pay) {
    paragraphs.push(fr ? `Votre rémunération sera de ${letterPay(letter.pay, lang)}.` : `Your pay will be ${letterPay(letter.pay, lang)}.`);
  }
  paragraphs.push(
    fr
      ? `Merci de nous confirmer votre accord au plus tard le ${letterDate(letter.replyBy, lang)}, en signant ci-dessous et en nous retournant un exemplaire de cette lettre.`
      : `Please confirm your acceptance by ${letterDate(letter.replyBy, lang)} by signing below and returning a copy of this letter to us.`,
  );
  paragraphs.push(fr ? "Nous nous réjouissons de vous accueillir dans notre équipe." : "We look forward to welcoming you to the team.");
  return {
    title: fr ? "Lettre d’offre d’emploi" : "Offer letter",
    date: letterDate(today, lang),
    greeting: fr ? `Bonjour ${letter.candidateName},` : `Dear ${letter.candidateName},`,
    paragraphs,
    extraTerms: letter.extraTerms ? letter.extraTerms.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean) : [],
    closing: fr ? "Cordialement," : "Yours sincerely,",
    acceptanceTitle: fr ? "Acceptation" : "Acceptance",
    acceptanceText: fr
      ? `Je soussigné(e), ${letter.candidateName}, accepte l’offre décrite dans cette lettre.`
      : `I, ${letter.candidateName}, accept the offer set out in this letter.`,
    acceptanceFields: fr ? ["Signature", "Date"] : ["Signature", "Date"],
  };
}
