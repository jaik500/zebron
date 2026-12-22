import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import {
  EMPLOYEE_TYPE_LABELS,
  EmployeeInput,
  EmployeePay,
  EmployeeType,
  dateInputMillis,
  dateInputValue,
} from './employees.service';

/** What the employee form opens with. */
export interface EmployeeFormData {
  title: string;
  /** Prefilled values (from a record, or from a Hired application). */
  employee: Partial<EmployeeInput>;
  /** Owners and administrators: pay fields are shown and sent. */
  canSeePay: boolean;
  /** Called with the form's values; resolves when saved, or throws (message shown in the form). */
  save: (employee: EmployeeInput) => Promise<void>;
}

/**
 * The employee form (ZEB-PLT-ARC-004, phase 1), used by the Employees page
 * (Add employee, Edit) and by Create employee on a Hired application. Pay is
 * only shown to owners and administrators; the server drops it for managers.
 */
@Component({
  selector: 'app-employee-form-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatDialogModule, MatIconModule, TranslatePipe],
  template: `
    <form (ngSubmit)="submit()" class="flex max-h-[90vh] flex-col" data-testid="employee-form">
      <div class="flex items-center gap-2 border-b border-slate-200 px-5 py-3 dark:border-slate-700">
        <mat-icon class="!text-brand" aria-hidden="true">badge</mat-icon>
        <h2 class="m-0 flex-1 text-base font-semibold text-navy dark:text-slate-100">{{ data.title | t }}</h2>
        <button type="button" (click)="close()" [disabled]="saving()" class="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" [attr.aria-label]="'Close' | t">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <div class="grid min-h-0 flex-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2">
        <label class="field">{{ 'Name' | t }}
          <input name="name" [(ngModel)]="name" required maxlength="120" data-testid="employee-name" />
        </label>
        <label class="field">{{ 'Job title' | t }}
          <input name="jobTitle" [(ngModel)]="jobTitle" required maxlength="120" />
        </label>
        <label class="field">{{ 'Type' | t }}
          <select name="type" [(ngModel)]="type">
            @for (option of types; track option) {
              <option [value]="option">{{ typeLabels[option] | t }}</option>
            }
          </select>
        </label>
        <label class="field">{{ 'Start date' | t }}
          <input type="date" name="startDate" [(ngModel)]="startDate" required />
        </label>
        <label class="field">{{ 'Email' | t }}
          <input type="email" name="email" [(ngModel)]="email" maxlength="200" />
        </label>
        <label class="field">{{ 'Phone' | t }}
          <input type="tel" name="phone" [(ngModel)]="phone" maxlength="30" />
        </label>
        <label class="field">{{ 'City' | t }}
          <input name="city" [(ngModel)]="city" maxlength="80" />
        </label>
        <label class="field">{{ 'Manager' | t }}
          <input name="manager" [(ngModel)]="manager" maxlength="120" [placeholder]="'Who they report to' | t" />
        </label>

        @if (data.canSeePay) {
          <fieldset class="rounded-xl border border-slate-200 p-3 sm:col-span-2 dark:border-slate-700">
            <legend class="px-1 text-xs font-semibold text-slate-600 dark:text-slate-300">{{ 'Pay (owners and administrators only)' | t }}</legend>
            <div class="grid gap-3 sm:grid-cols-3">
              <label class="field">{{ 'Amount' | t }}
                <input type="number" name="payAmount" [(ngModel)]="payAmount" min="0" step="any" [placeholder]="'Leave empty for none' | t" />
              </label>
              <label class="field">{{ 'Currency' | t }}
                <select name="payCurrency" [(ngModel)]="payCurrency">
                  <option value="XAF">{{ 'FCFA (XAF)' | t }}</option>
                  <option value="USD">{{ 'US dollars (USD)' | t }}</option>
                </select>
              </label>
              <label class="field">{{ 'Per' | t }}
                <select name="payPeriod" [(ngModel)]="payPeriod">
                  <option value="month">{{ 'Month' | t }}</option>
                  <option value="hour">{{ 'Hour' | t }}</option>
                  <option value="year">{{ 'Year' | t }}</option>
                </select>
              </label>
            </div>
          </fieldset>
        }
      </div>

      <div class="flex flex-wrap items-center gap-2 border-t border-slate-200 px-5 py-3 dark:border-slate-700">
        @if (error()) {
          <p class="m-0 w-full text-sm text-red-600 dark:text-red-400" role="alert">{{ error() }}</p>
        }
        <span class="flex-1"></span>
        <button type="button" (click)="close()" [disabled]="saving()" class="h-10 rounded-full border border-slate-300 px-4 text-sm font-semibold text-navy dark:border-slate-600 dark:text-slate-100">{{ 'Cancel' | t }}</button>
        <button type="submit" [disabled]="saving()" data-testid="employee-save" class="h-10 rounded-full bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
          {{ (saving() ? 'Saving…' : 'Save') | t }}
        </button>
      </div>
    </form>
  `,
  styles: [
    `.field { display: flex; flex-direction: column; gap: 4px; font-size: 0.8125rem; font-weight: 600; }
     .field input, .field select { height: 2.5rem; border-radius: 0.5rem; border: 1px solid var(--zb-line-color, rgb(203 213 225)); padding: 0 0.75rem; font-size: 0.875rem; font-weight: 400; background: var(--zb-card-color, white); color: inherit; }`,
  ],
})
export class EmployeeFormDialogComponent {
  protected readonly data = inject<EmployeeFormData>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<EmployeeFormDialogComponent, boolean>);
  private readonly i18n = inject(I18nService);

  protected readonly types = Object.keys(EMPLOYEE_TYPE_LABELS) as EmployeeType[];
  protected readonly typeLabels = EMPLOYEE_TYPE_LABELS;
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  protected name = this.data.employee.name ?? '';
  protected jobTitle = this.data.employee.jobTitle ?? '';
  protected type: EmployeeType = this.data.employee.type ?? 'employee';
  protected startDate = dateInputValue(this.data.employee.startDate ?? Date.now());
  protected email = this.data.employee.email ?? '';
  protected phone = this.data.employee.phone ?? '';
  protected city = this.data.employee.city ?? '';
  protected manager = this.data.employee.manager ?? '';
  protected payAmount: number | null = this.data.employee.pay?.amount ?? null;
  protected payCurrency: EmployeePay['currency'] = this.data.employee.pay?.currency ?? 'XAF';
  protected payPeriod: EmployeePay['period'] = this.data.employee.pay?.period ?? 'month';

  protected close(): void {
    if (!this.saving()) this.ref.close(false);
  }

  protected async submit(): Promise<void> {
    if (this.saving()) return;
    const start = dateInputMillis(this.startDate);
    if (this.name.trim().length < 2) return this.error.set(this.i18n.t("Give the person's name."));
    if (this.jobTitle.trim().length < 2) return this.error.set(this.i18n.t('Give the job title.'));
    if (!Number.isFinite(start)) return this.error.set(this.i18n.t('Choose a start date (up to a year ahead).'));
    const employee: EmployeeInput = {
      name: this.name.trim(),
      jobTitle: this.jobTitle.trim(),
      type: this.type,
      startDate: start,
      email: this.email.trim(),
      phone: this.phone.trim(),
      city: this.city.trim(),
      manager: this.manager.trim(),
    };
    if (this.data.canSeePay) {
      const amount = this.payAmount === null || (this.payAmount as unknown) === '' ? null : Number(this.payAmount);
      employee.pay = amount === null || !Number.isFinite(amount) ? null : { amount, currency: this.payCurrency, period: this.payPeriod };
    }
    this.error.set('');
    this.saving.set(true);
    try {
      await this.data.save(employee);
      this.ref.close(true);
    } catch (e) {
      this.error.set(e instanceof Error && e.message ? e.message : this.i18n.t('The employee record could not be saved. Try again.'));
    } finally {
      this.saving.set(false);
    }
  }
}
