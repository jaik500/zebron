/**
 * An executed (or draft) partnership agreement:
 * partnershipAgreements/{agreementId}, Zebron's own Business Operations
 * (/admin/business → Partnerships). Server only: read and written through
 * the callables in functions/src/partnerships.ts (platform administrators;
 * a restricted record only for the administrators named in accessUids).
 */
export type PartnershipAgreementStatus =
  | 'draft'
  | 'sent'
  | 'signed'
  | 'active'
  | 'expired'
  | 'terminated'
  | 'archived';

export const PARTNERSHIP_AGREEMENT_STATUSES: readonly { key: PartnershipAgreementStatus; label: string }[] = [
  { key: 'draft', label: 'Draft' },
  { key: 'sent', label: 'Sent for signature' },
  { key: 'signed', label: 'Signed' },
  { key: 'active', label: 'Active' },
  { key: 'expired', label: 'Expired' },
  { key: 'terminated', label: 'Terminated' },
  { key: 'archived', label: 'Archived' },
];

export interface PartnershipAgreement {
  id: string;
  /** Zebron's reference, e.g. ZEB-PA-2026-0007. */
  documentNumber: string;
  title: string | null;
  /** The template it came from, if any. */
  templateKey: string | null;
  templateId: string | null;
  templateVersion: string | null;
  category: string | null;
  agreementType: string;
  counterpartyName: string;
  counterpartyOrganization: string | null;
  counterpartyEmail: string | null;
  /** Application or project key (PARTNERSHIP_APPLICATIONS). */
  application: string;
  project: string | null;
  /** Dates as YYYY-MM-DD. */
  signatureDate: string | null;
  effectiveDate: string | null;
  expiryDate: string | null;
  status: PartnershipAgreementStatus;
  /** The content or partnership it covers: a link or a description. */
  linkedContent: string | null;
  renewalRequirements: string | null;
  notes: string | null;
  /** The generated draft, kept with the record. */
  draftText: string | null;
  restricted: boolean;
  accessUids: string[];
  fileName?: string | null;
  mimeType?: string | null;
  sizeBytes?: number | null;
  storagePath?: string | null;
  createdBy: string;
  /** Milliseconds. */
  createdAt: number | null;
  updatedAt: number | null;
  updatedBy: string;
}

export type PartnershipAgreementInput = Omit<
  PartnershipAgreement,
  'id' | 'createdBy' | 'createdAt' | 'updatedAt' | 'updatedBy' | 'fileName' | 'mimeType' | 'sizeBytes' | 'storagePath'
>;

/** Days until the expiry date (negative once expired), or null. */
export function daysUntilExpiry(agreement: Pick<PartnershipAgreement, 'expiryDate'>, now = new Date()): number | null {
  if (!agreement.expiryDate) return null;
  const [year, month, day] = agreement.expiryDate.split('-').map(Number);
  const expiry = new Date(year, month - 1, day);
  const startOfToday = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfExpiry = Date.UTC(expiry.getFullYear(), expiry.getMonth(), expiry.getDate());
  return Math.round((startOfExpiry - startOfToday) / 86_400_000);
}

/** Needs attention: expires within `withinDays` (or has expired) while still active or signed. */
export function needsRenewal(
  agreement: Pick<PartnershipAgreement, 'expiryDate' | 'status'>,
  withinDays = 60,
  now = new Date(),
): boolean {
  if (!['signed', 'active'].includes(agreement.status)) return false;
  const days = daysUntilExpiry(agreement, now);
  return days !== null && days <= withinDays;
}

/** Next document number in the form ZEB-PA-YYYY-NNNN, after the highest one used this year. */
export function nextDocumentNumber(existing: readonly string[], year: number): string {
  const prefix = `ZEB-PA-${year}-`;
  const highest = existing
    .filter((value) => value.startsWith(prefix))
    .map((value) => Number.parseInt(value.slice(prefix.length), 10))
    .filter((value) => Number.isFinite(value))
    .reduce((max, value) => Math.max(max, value), 0);
  return `${prefix}${String(highest + 1).padStart(4, '0')}`;
}
