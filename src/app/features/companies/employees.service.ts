import { Injectable } from '@angular/core';
import { httpsCallable } from 'firebase/functions';
import { firebaseFunctions } from '../../core/services/firebase-config';

/**
 * Employee records (ZEB-PLT-ARC-004, phase 1), all through the employeeAction
 * callable (functions/src/employees.ts): browsers never read the records
 * directly, so pay stays with owners and administrators.
 */

export type EmployeeType = 'employee' | 'contractor' | 'intern' | 'volunteer';
export type EmployeeStatus = 'onboarding' | 'active' | 'ended';

export const EMPLOYEE_TYPE_LABELS: Record<EmployeeType, string> = {
  employee: 'Employee',
  contractor: 'Independent contractor',
  intern: 'Intern',
  volunteer: 'Volunteer',
};

export const EMPLOYEE_STATUS_LABELS: Record<EmployeeStatus, string> = {
  onboarding: 'Starting soon',
  active: 'Active',
  ended: 'Ended',
};

export interface EmployeePay {
  amount: number;
  currency: 'XAF' | 'USD';
  period: 'hour' | 'month' | 'year';
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  jobTitle: string;
  type: EmployeeType;
  startDate: number;
  endDate: number | null;
  endReason: string;
  status: EmployeeStatus;
  manager: string;
  /** Undefined for managers (not shown to them). */
  pay?: EmployeePay | null;
  applicationId: string | null;
  jobTitleApplied: string;
  createdAt: number | null;
  updatedAt: number | null;
}

export interface EmployeeInput {
  name: string;
  email: string;
  phone: string;
  city: string;
  jobTitle: string;
  type: EmployeeType;
  startDate: number;
  manager: string;
  pay?: EmployeePay | null;
}

@Injectable({ providedIn: 'root' })
export class EmployeesService {
  private call<T>(data: Record<string, unknown>): Promise<T> {
    return httpsCallable<Record<string, unknown>, T>(firebaseFunctions, 'employeeAction')(data).then((result) => result.data);
  }

  list(organizationId: string): Promise<{ employees: Employee[]; canSeePay: boolean; canEnd: boolean }> {
    return this.call({ action: 'list', organizationId });
  }

  /** By hand (organizationId) or from a Hired application (applicationId; the organization follows from the job). */
  create(employee: EmployeeInput, target: { organizationId?: string; applicationId?: string }): Promise<{ employeeId: string; organizationId: string }> {
    return this.call({ action: 'create', employee, ...target });
  }

  update(organizationId: string, employeeId: string, employee: EmployeeInput): Promise<{ employee: Employee }> {
    return this.call({ action: 'update', organizationId, employeeId, employee });
  }

  end(organizationId: string, employeeId: string, endDate: number, endReason: string): Promise<{ ok: true }> {
    return this.call({ action: 'end', organizationId, employeeId, endDate, endReason });
  }

  reopen(organizationId: string, employeeId: string): Promise<{ ok: true }> {
    return this.call({ action: 'reopen', organizationId, employeeId });
  }
}

/** 'YYYY-MM-DD' (local) for a date input. */
export function dateInputValue(millis: number | null): string {
  if (!millis) return '';
  const d = new Date(millis);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Local midnight of a 'YYYY-MM-DD' value, or NaN. */
export function dateInputMillis(value: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime() : NaN;
}
