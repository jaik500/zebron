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
