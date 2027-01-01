/* eslint-disable max-len */
/**
 * The offer letter as a PDF, made on the server from the saved letter, so
 * what the candidate gets is exactly what was saved (ZEB-PLT-ARC-004 §12).
 *
 * jsPDF with the built-in Times font: small files and no outside service.
 * Times covers English and French. A letter with other characters (for
 * example ɛ or ŋ) is refused with ZPLT-OFR-006 rather than printed wrong;
 * the browser's "Print or save as PDF" shows every character.
 *
 * The logo is used when it is a PNG or JPEG in Zebron's own storage, read
 * through its public address (never another website, never with the
 * server's own rights, because the address comes from the browser).
 */
import { HttpsError } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import { OfferLetterText, offerLetterBlocks } from "./offer-letter-text";

const MAX_LOGO_BYTES = 500 * 1024;
const MAX_LOGO_SIDE = 3000;

/** The characters Times can show (Windows-1252), besides line breaks. */
// eslint-disable-next-line no-control-regex
const UNSUPPORTED = /[^\n\u0020-\u007e\u00a0-\u00ff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/u;

/** Text as the PDF can show it: composed accents, ordinary spaces, no tabs. */
export function pdfText(text: string): string {
  return text.normalize("NFC").replace(/\r\n?/g, "\n").replace(/[\t\u00a0\u2007\u2009\u202f]/g, " ").replace(/[\u00ad\u200b-\u200d\ufeff]/g, "").replace(/\u2011/g, "-");
}

/** The first character the PDF cannot show, or "". */
export function unsupportedCharacter(text: string): string {
  return pdfText(text).match(UNSUPPORTED)?.[0] ?? "";
}

export interface LetterLogo {
  format: "PNG" | "JPEG";
  data: Uint8Array;
  width: number;
  height: number;
}

/** Type and size in pixels of a PNG or JPEG, or null for anything else. */
export function readLogo(data: Uint8Array): LetterLogo | null {
  const bytes = Buffer.from(data);
  let size: { width: number; height: number } | null = null;
  let format: LetterLogo["format"] = "PNG";
  if (bytes.length > 24 && bytes.readUInt32BE(0) === 0x89504e47) {
    size = { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  } else if (bytes.length > 4 && bytes.readUInt16BE(0) === 0xffd8) {
    format = "JPEG";
    let at = 2;
    while (at + 9 < bytes.length && bytes[at] === 0xff) {
      const marker = bytes[at + 1];
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        size = { height: bytes.readUInt16BE(at + 5), width: bytes.readUInt16BE(at + 7) };
        break;
      }
      at += 2 + bytes.readUInt16BE(at + 2);
    }
  }
  if (!size || size.width < 1 || size.height < 1 || size.width > MAX_LOGO_SIDE || size.height > MAX_LOGO_SIDE) return null;
  return { format, data, ...size };
}

/** The letter's logo, or null (the PDF is then made without it). */
export async function loadLogo(url: string, bucketName: string): Promise<LetterLogo | null> {
  if (!bucketName || !url.startsWith(`https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/`)) return null;
  try {
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(5000) });
    if (!response.ok || Number(response.headers.get("content-length") ?? 0) > MAX_LOGO_BYTES) return null;
    const data = new Uint8Array(await response.arrayBuffer());
    return data.length > MAX_LOGO_BYTES ? null : readLogo(data);
  } catch (error) {
    logger.warn("The offer letter's logo could not be read; the PDF goes without it.", { error });
    return null;
  }
}

/** The PDF (A4). `today` is the date printed on the letter. */
export async function offerLetterPdf(letter: OfferLetterText, today: number, logo: LetterLogo | null = null): Promise<Buffer> {
  const blocks = offerLetterBlocks(letter, today);
  const everything = [letter.employerName, letter.employerAddress, letter.candidateName, letter.jobTitle, letter.signatoryName, letter.signatoryTitle,
    ...blocks.paragraphs, ...blocks.extraTerms].join("\n");
  const wrong = unsupportedCharacter(everything);
  if (wrong) {
    throw new HttpsError("failed-precondition", "The PDF can't show a character of this letter. Change it, or use Print or save as PDF and send the letter yourself (ZPLT-OFR-006).", { character: wrong });
  }

  // Loaded here, so other functions don't pay for it at start.
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "pt", format: "a4", compress: true });
  const fr = letter.language === "fr";
  const colon = fr ? " :" : ":";
  const left = 64;
  const right = pdf.internal.pageSize.getWidth() - 64;
  const bottom = pdf.internal.pageSize.getHeight() - 64;
  let y = 72;

  const room = (height: number) => {
    if (y + height > bottom) {
      pdf.addPage();
      y = 72;
    }
  };
  const write = (text: string, options: { size?: number; bold?: boolean; gap?: number; width?: number; align?: "right"; grey?: boolean } = {}) => {
    const { size = 11.5, bold = false, gap = 10, width = right - left, align, grey = false } = options;
    pdf.setFont("times", bold ? "bold" : "normal").setFontSize(size).setTextColor(grey ? 80 : 17);
    const leading = size * 1.4;
    for (const line of pdf.splitTextToSize(pdfText(text), width) as string[]) {
      room(leading);
      pdf.text(line, align ? right : left, y, align ? { align } : undefined);
      y += leading;
    }
    y += gap;
  };
  const rule = () => {
    pdf.setDrawColor(150).setLineWidth(0.7).line(left, y - 8, right, y - 8);
    y += 14;
  };

  pdf.setProperties({ title: pdfText(`${blocks.title} - ${letter.candidateName}`), author: pdfText(letter.employerName), creator: "Zebron" });
  pdf.setLanguage(fr ? "fr-FR" : "en-GB");

  let logoBottom = 0;
  if (logo) {
    const scale = Math.min(150 / logo.width, 48 / logo.height, 1);
    try {
      pdf.addImage(logo.data, logo.format, right - logo.width * scale, 54, logo.width * scale, logo.height * scale);
      logoBottom = 54 + logo.height * scale + 18;
    } catch (error) {
      logger.warn("The offer letter's logo could not be drawn; the PDF goes without it.", { error });
    }
  }
  const beside = right - left - (logoBottom ? 170 : 0);
  write(letter.employerName, { size: 14, bold: true, gap: 0, width: beside });
  if (letter.employerAddress) write(letter.employerAddress, { size: 10, gap: 0, width: beside, grey: true });
  y = Math.max(y + 6, logoBottom);
  rule();

  write(blocks.date, { align: "right" });
  write(letter.candidateName, { gap: 14 });
  write(`${blocks.title}${colon} ${letter.jobTitle}`, { size: 14, bold: true, gap: 12 });
  write(blocks.greeting);
  for (const paragraph of [...blocks.paragraphs.slice(0, -2), ...blocks.extraTerms, ...blocks.paragraphs.slice(-2)]) write(paragraph);

  // The signature stays with its closing words, and the acceptance in one piece.
  room(90);
  write(blocks.closing, { gap: 22 });
  write([letter.signatoryName, letter.signatoryTitle, letter.employerName].filter(Boolean).join("\n"), { gap: 30 });
  room(150);
  rule();
  write(blocks.acceptanceTitle, { bold: true, gap: 4 });
  write(blocks.acceptanceText, { gap: 18 });
  for (const field of blocks.acceptanceFields) write(`${field}${colon} ______________________________`, { gap: 14 });

  return Buffer.from(pdf.output("arraybuffer"));
}
