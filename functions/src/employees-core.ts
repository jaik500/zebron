/* eslint-disable max-len */
/**
 * Employee records (ZEB-PLT-ARC-004, phase 1): checks and shapes, no
 * Firebase. Used by employeeAction (employees.ts) and unit-tested in
 * tests/unit/employees.test.ts.
 *
 * Owner decisions (22 December 2026): pay is seen and changed by owners and
 * administrators only (not managers); records are kept 5 years after
 * employment ends; Zebron's own hires go to the Zebron (internal)
 * organization.
 */

export const EMPLOYEE_TYPES = ["employee", "contractor", "intern", "volunteer"] as const;
export type EmployeeType = (typeof EMPLOYEE_TYPES)[number];

export const EMPLOYEE_STATUSES = ["onboarding", "active", "ended"] as const;
export type EmployeeStatus = (typeof EMPLOYEE_STATUSES)[number];

export const PAY_PERIODS = ["hour", "month", "year"] as const;
export const PAY_CURRENCIES = ["XAF", "USD"] as const;

/** Records are kept this long after employment ends (owner decision). */
export const RETENTION_YEARS = 5;

/** Organization role ranks: managers (3) and above manage employees; admins (4) see pay and end employment. */
export const MANAGE_RANK = 3;
export const PAY_RANK = 4;

export interface EmployeePay {
  amount: number;
  currency: (typeof PAY_CURRENCIES)[number];
  period: (typeof PAY_PERIODS)[number];
}

export interface EmployeeInput {
  name: string;
  email: string;
  phone: string;
  city: string;
  jobTitle: string;
  type: EmployeeType;
  /** Milliseconds, start of the first day. */
  startDate: number;
  manager: string;
  /** Undefined: leave as is (managers); null: no pay recorded. */
  pay?: EmployeePay | null;
}

const text = (value: unknown, max: number): string => (typeof value === "string" ? value.trim().slice(0, max) : "");
const DAY = 86400000;

/**
 * Checks what the employee form sends. `withPay` is true for owners and
 * administrators; for managers any pay sent is ignored.
 */
export function checkEmployeeInput(
  data: unknown,
  withPay: boolean,
  now = Date.now(),
): { ok: true; value: EmployeeInput } | { ok: false; error: string } {
  const input = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  const name = text(input["name"], 120);
  if (name.length < 2) return { ok: false, error: "Give the person's name." };
  const email = text(input["email"], 200).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Check the email address." };
  const jobTitle = text(input["jobTitle"], 120);
  if (jobTitle.length < 2) return { ok: false, error: "Give the job title." };
  const type = String(input["type"] ?? "") as EmployeeType;
  if (!EMPLOYEE_TYPES.includes(type)) return { ok: false, error: "Choose employee, contractor, intern or volunteer." };
  const startDate = typeof input["startDate"] === "number" ? Math.round(input["startDate"]) : NaN;
  if (!Number.isFinite(startDate) || startDate < now - 50 * 365 * DAY || startDate > now + 366 * DAY) {
    return { ok: false, error: "Choose a start date (up to a year ahead)." };
  }
  const value: EmployeeInput = {
    name,
    email,
    phone: text(input["phone"], 30),
    city: text(input["city"], 80),
    jobTitle,
    type,
    startDate,
    manager: text(input["manager"], 120),
  };
  if (withPay) {
    const pay = input["pay"];
    if (pay === null || pay === undefined || (typeof pay === "object" && (pay as Record<string, unknown>)["amount"] === null)) {
      value.pay = null;
    } else {
      const p = pay as Record<string, unknown>;
      const amount = typeof p["amount"] === "number" ? p["amount"] : NaN;
      if (!Number.isFinite(amount) || amount < 0 || amount > 1e10) return { ok: false, error: "Check the pay amount." };
      const currency = String(p["currency"] ?? "") as EmployeePay["currency"];
      const period = String(p["period"] ?? "") as EmployeePay["period"];
      if (!PAY_CURRENCIES.includes(currency) || !PAY_PERIODS.includes(period)) return { ok: false, error: "Choose the pay currency and period." };
      value.pay = { amount: Math.round(amount * 100) / 100, currency, period };
    }
  }
  return { ok: true, value };
}

/** Onboarding before the start date, active from it, ended once an end date is recorded. */
export function employeeStatus(startDate: number, endDate: number | null, now = Date.now()): EmployeeStatus {
  if (endDate !== null) return "ended";
  return startDate > now ? "onboarding" : "active";
}

/** When an ended record may be deleted (end date + 5 years). */
export function deleteAfter(endDate: number): number {
  const d = new Date(endDate);
  d.setUTCFullYear(d.getUTCFullYear() + RETENTION_YEARS);
  return d.getTime();
}

// ---------------------------------------------------------------------------
// Phase 2 (documents and onboarding)
// ---------------------------------------------------------------------------

/**
 * Document types. Pay and ID documents are for owners and administrators
 * only (owner decision 22 December 2026); managers see the others; the
 * employee sees their own contract. Keep in step with storage.rules
 * (EMPLOYEE DOCUMENTS).
 */
export const DOCUMENT_TYPES = ["contract", "id", "pay", "certificate", "other"] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];
export const RESTRICTED_DOCUMENT_TYPES: readonly DocumentType[] = ["id", "pay"];

/** PDF and pictures, up to 10 MB (storage.rules says the same). */
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
export const DOCUMENT_CONTENT_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"] as const;
export const MAX_DOCUMENTS_PER_EMPLOYEE = 50;

/** Whether someone of this organization rank (or the employee) may see a type. */
export function canSeeDocumentType(type: string, rank: number, isEmployee = false): boolean {
  if (!DOCUMENT_TYPES.includes(type as DocumentType)) return false;
  if (rank >= PAY_RANK) return true;
  if (rank >= MANAGE_RANK) return !RESTRICTED_DOCUMENT_TYPES.includes(type as DocumentType);
  return isEmployee && type === "contract";
}

export interface DocumentInput {
  type: DocumentType;
  name: string;
  /** Milliseconds: the document's date (signed, issued). */
  date: number;
  /** Milliseconds, or null: when it expires (an ID card, a certificate). */
  expiresAt: number | null;
  storagePath: string;
  fileName: string;
}

/** The Storage folder of one employee's documents. */
export function employeeDocumentFolder(organizationId: string, employeeId: string): string {
  return `organizations/${organizationId}/employees/${employeeId}/documents/`;
}

/**
 * Checks what the documents form sends after the browser uploaded the file
 * into organizations/{org}/employees/{employee}/documents/{type}/{file}.
 */
export function checkDocumentInput(
  data: unknown,
  organizationId: string,
  employeeId: string,
  now = Date.now(),
): { ok: true; value: DocumentInput } | { ok: false; error: string } {
  const input = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  const type = String(input["type"] ?? "") as DocumentType;
  if (!DOCUMENT_TYPES.includes(type)) return { ok: false, error: "Choose the kind of document." };
  const name = text(input["name"], 120);
  if (name.length < 2) return { ok: false, error: "Give the document a name." };
  const date = typeof input["date"] === "number" ? Math.round(input["date"]) : NaN;
  if (!Number.isFinite(date) || date < now - 80 * 365 * DAY || date > now + 366 * DAY) {
    return { ok: false, error: "Choose the document's date." };
  }
  let expiresAt: number | null = null;
  if (input["expiresAt"] !== null && input["expiresAt"] !== undefined && input["expiresAt"] !== "") {
    expiresAt = typeof input["expiresAt"] === "number" ? Math.round(input["expiresAt"]) : NaN;
    if (!Number.isFinite(expiresAt) || expiresAt < date || expiresAt > now + 100 * 365 * DAY) {
      return { ok: false, error: "Choose an expiry date after the document's date, or leave it empty." };
    }
  }
  const storagePath = typeof input["storagePath"] === "string" ? input["storagePath"] : "";
  const prefix = `${employeeDocumentFolder(organizationId, employeeId)}${type}/`;
  const file = storagePath.startsWith(prefix) ? storagePath.slice(prefix.length) : "";
  if (!/^[A-Za-z0-9._-]{1,120}$/.test(file) || file.startsWith(".")) {
    return { ok: false, error: "The file didn't finish uploading. Choose it again (ZPLT-EMP-001)." };
  }
  return { ok: true, value: { type, name, date, expiresAt, storagePath, fileName: text(input["fileName"], 200) || file } };
}

/** The uploaded file's size and type, checked again on the server. */
export function checkUploadedFile(size: number, contentType: string): string | null {
  if (!DOCUMENT_CONTENT_TYPES.includes(contentType as (typeof DOCUMENT_CONTENT_TYPES)[number])) {
    return "Choose a PDF or a picture (JPEG, PNG or WebP) (ZPLT-EMP-002).";
  }
  if (!(size > 0) || size > MAX_DOCUMENT_BYTES) return "This file is larger than 10 MB (ZPLT-EMP-002).";
  return null;
}

/** A step of an onboarding checklist template. */
export interface OnboardingStep {
  id: string;
  text: string;
  /** The employee ticks it themselves on My employment. */
  byEmployee: boolean;
}

/** A step copied onto an employee record, with who ticked it and when. */
export interface ChecklistItem extends OnboardingStep {
  done: boolean;
  doneBy: string | null;
  doneByName: string;
  /** Milliseconds, or null. */
  doneAt: number | null;
}

export const MAX_ONBOARDING_STEPS = 30;

/** The template an organization starts with until it saves its own. */
export const DEFAULT_ONBOARDING_STEPS: readonly OnboardingStep[] = [
  { id: "contract", text: "Contract signed", byEmployee: false },
  { id: "id", text: "ID document received", byEmployee: false },
  { id: "account", text: "Zebron account connected", byEmployee: false },
  { id: "policies", text: "Workplace rules read", byEmployee: true },
  { id: "training", text: "Training assigned", byEmployee: false },
  { id: "checkin", text: "First-week check-in", byEmployee: false },
];

/**
 * Steps Zebron ticks itself, known by their wording (English or French): a
 * step an organization rewrites is its own again, and people tick it.
 */
export type AutoStep = "account" | "training";
const AUTO_STEPS: Record<string, AutoStep> = {
  "Zebron account connected": "account",
  "Compte Zebron connecté": "account",
  "Training assigned": "training",
  "Formation attribuée": "training",
};

/** Earlier wordings, still on records and templates saved before 2027. */
const REWORDED: Record<string, string> = {
  "Zebron account created and linked": "Zebron account connected",
  "Compte Zebron créé et lié": "Compte Zebron connecté",
};
const presentText = (stepText: string): string => REWORDED[stepText] ?? stepText;

/** A checklist as pages get it: the account step follows the record's link to an account, so it is never stored. */
export function shownChecklist(checklist: readonly ChecklistItem[], hasAccount: boolean): (ChecklistItem & { auto: AutoStep | null })[] {
  return checklist.map((item) => {
    const auto = AUTO_STEPS[item.text] ?? null;
    return { ...item, auto, done: item.done || (auto === "account" && hasAccount) };
  });
}

/** The checklist with its training step ticked, or null when there is nothing to tick. */
export function tickTraining(checklist: readonly ChecklistItem[], by: { uid: string; name: string }, now = Date.now()): ChecklistItem[] | null {
  const open = (item: ChecklistItem): boolean => !item.done && AUTO_STEPS[item.text] === "training";
  if (!checklist.some(open)) return null;
  return checklist.map((item) => (open(item) ? { ...item, done: true, doneBy: by.uid || null, doneByName: by.name, doneAt: now } : item));
}

/** Checks a template the organization saves: 1 to 30 steps, each 2 to 120 characters. */
export function checkOnboardingTemplate(data: unknown): { ok: true; value: OnboardingStep[] } | { ok: false; error: string } {
  if (!Array.isArray(data) || data.length < 1) return { ok: false, error: "Add at least one step." };
  if (data.length > MAX_ONBOARDING_STEPS) return { ok: false, error: `Keep the checklist to ${MAX_ONBOARDING_STEPS} steps.` };
  const seen = new Set<string>();
  const steps: OnboardingStep[] = [];
  for (const [index, raw] of data.entries()) {
    const step = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const stepText = text(step["text"], 120);
    if (stepText.length < 2) return { ok: false, error: `Write step ${index + 1}, or remove it.` };
    let id = typeof step["id"] === "string" && /^[a-z0-9]{1,20}$/.test(step["id"]) ? step["id"] : "";
    if (!id || seen.has(id)) {
      let n = index + 1;
      while (seen.has(`s${n}`)) n++;
      id = `s${n}`;
    }
    seen.add(id);
    steps.push({ id, text: presentText(stepText), byEmployee: step["byEmployee"] === true });
  }
  return { ok: true, value: steps };
}

/** A fresh checklist for a new employee, from the template. */
export function checklistFromTemplate(steps: readonly OnboardingStep[]): ChecklistItem[] {
  return steps.map((step) => ({ ...step, done: false, doneBy: null, doneByName: "", doneAt: null }));
}

/** A stored checklist, tidied (old or odd records). */
export function readChecklist(value: unknown): ChecklistItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => item && typeof item === "object" && typeof item.id === "string" && typeof item.text === "string")
    .map((item) => ({
      id: item.id,
      text: presentText(item.text),
      byEmployee: item.byEmployee === true,
      done: item.done === true,
      doneBy: typeof item.doneBy === "string" ? item.doneBy : null,
      doneByName: typeof item.doneByName === "string" ? item.doneByName : "",
      doneAt: typeof item.doneAt === "number" ? item.doneAt : null,
    }));
}

/**
 * Ticks or unticks one step. Staff (managers and above) may tick any step;
 * the employee only steps marked byEmployee.
 */
export function tickChecklist(
  checklist: readonly ChecklistItem[],
  stepId: string,
  done: boolean,
  actor: { uid: string; name: string; isEmployee: boolean },
  now = Date.now(),
): { ok: true; value: ChecklistItem[] } | { ok: false; error: string } {
  const step = checklist.find((item) => item.id === stepId);
  if (!step) return { ok: false, error: "This step is no longer on the checklist. Reload the page." };
  if (actor.isEmployee && !step.byEmployee) return { ok: false, error: "Your employer ticks this step." };
  return {
    ok: true,
    value: checklist.map((item) =>
      item.id !== stepId
        ? item
        : done
          ? { ...item, done: true, doneBy: actor.uid, doneByName: actor.name, doneAt: now }
          : { ...item, done: false, doneBy: null, doneByName: "", doneAt: null },
    ),
  };
}

/** Steps done out of all steps (the Employees list shows it). */
export function checklistProgress(checklist: readonly ChecklistItem[]): { done: number; total: number } {
  return { done: checklist.filter((item) => item.done).length, total: checklist.length };
}

/** Whether a record is due for the retention clean-up (5 years after the end). */
export function retentionDue(record: { endDate: number | null; deleteAfter: number | null }, now = Date.now()): boolean {
  return record.endDate !== null && record.deleteAfter !== null && record.deleteAfter <= now;
}
