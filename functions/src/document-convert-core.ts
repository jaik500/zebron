/* eslint-disable max-len */
/**
 * PowerPoint files in My documents: the checks around the conversion to PDF.
 * Pure functions, tested in tests/unit/document-convert-core.test.ts.
 */
export type PresentationKind = "ppt" | "pptx";

export const PRESENTATION_LIMITS = {
  /** Also in document-formats.ts, storage.rules and services/office-converter. */
  inputBytes: 30 * 1024 * 1024,
  outputBytes: 50 * 1024 * 1024,
  totalBytes: 500 * 1024 * 1024,
  documents: 100,
  perDay: 30,
} as const;

/**
 * @param {string} fileName The stored file name.
 * @return {PresentationKind | null} ppt or pptx; null for anything else or an unsafe name.
 */
export function presentationKind(fileName: string): PresentationKind | null {
  if (!fileName || fileName.length > 160 || /[/\\]/.test(fileName) || fileName.includes("..")) return null;
  const extension = /.\.([a-z]+)$/i.exec(fileName)?.[1].toLowerCase();
  return extension === "ppt" || extension === "pptx" ? extension : null;
}

/**
 * Whether the bytes are what the name says: a .pptx is a zip, a .ppt an OLE
 * file. A .pptx with a password is an OLE file too, and cannot be converted.
 *
 * @param {Uint8Array} bytes The file.
 * @param {PresentationKind} kind What the name says it is.
 * @return {string} "ok", or the reason it cannot be converted.
 */
export function checkPresentation(bytes: Uint8Array, kind: PresentationKind): "ok" | "password" | "unreadable" {
  const starts = (...values: number[]) => values.every((value, index) => bytes[index] === value);
  const zip = starts(0x50, 0x4b, 0x03, 0x04);
  const ole = starts(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1);
  if (kind === "pptx") return zip ? "ok" : ole ? "password" : "unreadable";
  return ole ? "ok" : "unreadable";
}

/**
 * @param {string} fileName "Lesson-1.pptx"
 * @return {string} "Lesson-1.pdf"
 */
export function pdfFileName(fileName: string): string {
  return `${fileName.replace(/\.[a-z]+$/i, "")}.pdf`;
}

/**
 * @param {object | undefined} stored The person's counter: day and count.
 * @param {string} today Today, YYYY-MM-DD.
 * @return {number | null} The count after one more conversion, or null when today's are used up.
 */
export function nextDailyCount(stored: { day?: unknown; count?: unknown } | undefined, today: string): number | null {
  const count = stored?.day === today && typeof stored.count === "number" ? stored.count : 0;
  return count >= PRESENTATION_LIMITS.perDay ? null : count + 1;
}
