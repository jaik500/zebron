/**
 * Pure checks for functions/src/partnerships.ts (Business Operations →
 * Partnerships). Tested in tests/unit/partnership-templates.test.ts.
 */

export const AGREEMENT_STATUSES = [
  "draft", "sent", "signed", "active", "expired", "terminated", "archived",
];

export const MAX_ACCESS = 20;

/** What the app sends for an agreement (dates as YYYY-MM-DD or ""). */
export interface AgreementInput {
  documentNumber: string;
  title: string | null;
  templateKey: string | null;
  templateId: string | null;
  templateVersion: string | null;
  category: string | null;
  agreementType: string;
  counterpartyName: string;
  counterpartyOrganization: string | null;
  counterpartyEmail: string | null;
  application: string;
  project: string | null;
  signatureDate: string | null;
  effectiveDate: string | null;
  expiryDate: string | null;
  status: string;
  linkedContent: string | null;
  renewalRequirements: string | null;
  notes: string | null;
  draftText: string | null;
  restricted: boolean;
  accessUids: string[];
}

/**
 * Whether a person may see an agreement: not restricted, or named on it.
 * @param {object} data The stored agreement.
 * @param {string} uid The reader.
 * @return {boolean} True when they may see it.
 */
export function canSeeAgreement(
  data: {restricted?: unknown; accessUids?: unknown} | undefined,
  uid: string,
): boolean {
  if (!data) return false;
  if (data.restricted !== true) return true;
  return Array.isArray(data.accessUids) && data.accessUids.includes(uid);
}

/**
 * Text or null; throws when longer than max or required and empty.
 * @param {unknown} value The value.
 * @param {number} max Maximum length.
 * @param {string} name Field name for the message.
 * @param {boolean} required Whether it must have text.
 * @return {string|null} The trimmed text or null.
 */
function text(
  value: unknown, max: number, name: string, required = false,
): string | null {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (required && !trimmed) throw new Error(`${name} is required.`);
  if (trimmed.length > max) throw new Error(`${name} is too long.`);
  return trimmed || null;
}

/**
 * A YYYY-MM-DD date or null.
 * @param {unknown} value The value.
 * @param {string} name Field name for the message.
 * @return {string|null} The date or null.
 */
function date(value: unknown, name: string): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      Number.isNaN(Date.parse(`${value}T12:00:00Z`))) {
    throw new Error(`${name} is not a valid date.`);
  }
  return value;
}

/**
 * Checks and cleans an agreement sent by the app. The author is always
 * kept on a restricted agreement's list. Throws an Error with a message
 * people can read.
 * @param {unknown} raw What the app sent.
 * @param {string} uid The author.
 * @return {AgreementInput} The cleaned agreement.
 */
export function cleanAgreement(raw: unknown, uid: string): AgreementInput {
  const data = (raw ?? {}) as Record<string, unknown>;
  const status = String(data.status ?? "");
  if (!AGREEMENT_STATUSES.includes(status)) {
    throw new Error("Unknown status.");
  }
  if (typeof data.restricted !== "boolean") {
    throw new Error("Say whether the agreement is restricted.");
  }
  const restricted = data.restricted;
  const named = Array.isArray(data.accessUids) ?
    data.accessUids.filter((value): value is string =>
      typeof value === "string" && /^[\w-]{1,128}$/.test(value)) :
    [];
  const accessUids = restricted ? [...new Set([uid, ...named])] : [];
  if (accessUids.length > MAX_ACCESS) {
    throw new Error(`Name at most ${MAX_ACCESS} people.`);
  }

  return {
    documentNumber: text(data.documentNumber, 80, "Document ID", true)!,
    title: text(data.title, 200, "Title"),
    templateKey: text(data.templateKey, 80, "Template"),
    templateId: text(data.templateId, 40, "Template ID"),
    templateVersion: text(data.templateVersion, 20, "Template version"),
    category: text(data.category, 40, "Category"),
    agreementType: text(data.agreementType, 200, "Agreement type", true)!,
    counterpartyName:
      text(data.counterpartyName, 200, "Person or organization", true)!,
    counterpartyOrganization:
      text(data.counterpartyOrganization, 200, "Organization"),
    counterpartyEmail: text(data.counterpartyEmail, 200, "Email"),
    application: text(data.application, 80, "Application or project", true)!,
    project: text(data.project, 200, "Project"),
    signatureDate: date(data.signatureDate, "Signature date"),
    effectiveDate: date(data.effectiveDate, "Effective date"),
    expiryDate: date(data.expiryDate, "Expiry date"),
    status,
    linkedContent: text(data.linkedContent, 500, "Linked content"),
    renewalRequirements:
      text(data.renewalRequirements, 4000, "Renewal requirements"),
    notes: text(data.notes, 4000, "Notes"),
    draftText: text(data.draftText, 200000, "Draft"),
    restricted,
    accessUids,
  };
}

/**
 * Whether a Storage path is this agreement's own folder.
 * @param {unknown} path The path.
 * @param {string} agreementId The agreement.
 * @return {boolean} True when it is inside partnership-agreements/{id}/.
 */
export function isAgreementFilePath(
  path: unknown, agreementId: string,
): path is string {
  const folder = `partnership-agreements/${agreementId}/`;
  return typeof path === "string" &&
    path.startsWith(folder) &&
    path.length > folder.length &&
    !path.slice(folder.length).includes("/") &&
    path.length <= 400;
}
