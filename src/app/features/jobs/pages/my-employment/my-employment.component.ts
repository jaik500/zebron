import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { EmployeeChecklistComponent } from '../../../companies/employee-checklist.component';
import {
  EMPLOYEE_STATUS_LABELS,
  EMPLOYEE_TYPE_LABELS,
  ChecklistItem,
  EmployeeDocument,
  EmployeesService,
  MyEmploymentRecord,
  openBlob,
} from '../../../companies/employees.service';

/**
 * My employment (/jobs/employment, ZEB-PLT-ARC-004 phase 2): the signed-in
 * person's employee records at organizations on Zebron (linked by account,
 * or by their verified email): job, dates, their contract and their
 * onboarding checklist. Read-only, except steps marked "Employee does
 * this". No pay, no other documents. One callable on open
 * (employeeAction 'mine').
 */
@Component({
  selector: 'app-my-employment',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, MatIconModule, TranslatePipe, EmployeeChecklistComponent],
  template: `
    <main class="min-h-screen bg-gray-50 dark:bg-slate-950">
      <div class="bg-gradient-to-r from-brand via-brand-via to-brand-end text-white shadow-sm">
        <div class="mx-auto max-w-3xl px-4 py-2 sm:px-6">
          <h1 class="text-lg font-bold">{{ 'My employment' | t }}</h1>
        </div>
      </div>

      <div class="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        <a routerLink="/jobs/my" class="text-sm font-semibold text-brand hover:underline">← {{ 'My jobs' | t }}</a>

        @if (loading()) {
          <div class="mt-4 h-32 animate-pulse rounded-2xl bg-gray-100 dark:bg-slate-800" aria-hidden="true"></div>
        } @else if (error()) {
          <p class="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-200" role="alert">{{ error() }}</p>
        } @else if (!records().length) {
          <section class="mt-4 rounded-xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300" data-testid="my-employment-empty">
            <p class="font-semibold text-navy dark:text-slate-100">{{ 'No employment recorded for you yet' | t }}</p>
            <p class="mt-1">{{ 'When an employer on Zebron records you as an employee, with your Zebron account or the email address you sign in with, your contract and onboarding checklist show here.' | t }}</p>
          </section>
        } @else {
          @for (record of records(); track record.employeeId) {
            <section class="mt-4 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900" data-testid="my-employment-record">
              <div class="flex flex-wrap items-center gap-2 border-b border-gray-100 px-4 py-3 dark:border-slate-800">
                <mat-icon aria-hidden="true" class="!text-brand">badge</mat-icon>
                <div class="min-w-0 flex-1">
                  <h2 class="m-0 text-base font-semibold text-navy dark:text-slate-100">{{ record.jobTitle }}</h2>
                  <p class="m-0 text-sm text-gray-600 dark:text-slate-300">{{ record.organizationName }}</p>
                </div>
                <span class="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700 dark:bg-slate-800 dark:text-slate-200">{{ statusLabels[record.status] | t }}</span>
              </div>
              <dl class="grid gap-3 p-4 text-sm sm:grid-cols-3">
                <div><dt class="text-xs text-gray-500">{{ 'Type' | t }}</dt><dd class="font-semibold">{{ typeLabels[record.type] | t }}</dd></div>
                <div><dt class="text-xs text-gray-500">{{ 'Start date' | t }}</dt><dd class="font-semibold">{{ record.startDate | date: 'longDate' }}</dd></div>
                <div><dt class="text-xs text-gray-500">{{ 'Manager' | t }}</dt><dd class="font-semibold">{{ record.manager || '—' }}</dd></div>
                @if (record.endDate) {
                  <div><dt class="text-xs text-gray-500">{{ 'Ended' | t }}</dt><dd class="font-semibold">{{ record.endDate | date: 'longDate' }}</dd></div>
                }
              </dl>

              <div class="border-t border-gray-100 p-4 dark:border-slate-800">
                <h3 class="m-0 text-sm font-semibold text-navy dark:text-slate-100">{{ 'Contract' | t }}</h3>
                @if (!record.documents.length) {
                  <p class="mt-1 text-sm text-gray-500">{{ 'Your employer has not added your contract yet.' | t }}</p>
                } @else {
                  <ul class="mt-2 space-y-1">
                    @for (document of record.documents; track document.id) {
                      <li class="flex flex-wrap items-center gap-2 text-sm" data-testid="my-employment-contract">
                        <mat-icon aria-hidden="true" class="!text-gray-400">description</mat-icon>
                        <span class="min-w-0 flex-1 font-semibold">{{ document.name }} <span class="font-normal text-gray-500">· {{ document.date | date: 'mediumDate' }}</span></span>
                        <button type="button" (click)="open(document, false)" class="rounded-full px-3 py-1 text-sm font-semibold text-brand hover:bg-brand-soft">{{ 'View' | t }}</button>
                        <button type="button" (click)="open(document, true)" class="rounded-full px-3 py-1 text-sm font-semibold text-brand hover:bg-brand-soft">{{ 'Download' | t }}</button>
                      </li>
                    }
                  </ul>
                }
              </div>

              <div class="border-t border-gray-100 p-4 dark:border-slate-800">
                <h3 class="m-0 text-sm font-semibold text-navy dark:text-slate-100">{{ 'Onboarding' | t }}</h3>
                @if (record.checklist.length) {
                  <div class="mt-2"><app-employee-checklist [items]="record.checklist" [employeeView]="true" [busy]="busy()" (toggle)="tick(record, $event)" /></div>
                  <p class="mt-2 text-xs text-gray-500">{{ 'Your employer ticks the other steps.' | t }}</p>
                } @else {
                  <p class="mt-1 text-sm text-gray-500">{{ 'No onboarding checklist.' | t }}</p>
                }
              </div>
            </section>
          }
          <p class="mt-4 text-xs text-gray-500">{{ 'Something wrong here? Ask your employer to correct your record.' | t }}</p>
        }
      </div>
    </main>
  `,
})
export class MyEmploymentComponent {
  private readonly service = inject(EmployeesService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  protected readonly typeLabels = EMPLOYEE_TYPE_LABELS;
  protected readonly statusLabels = EMPLOYEE_STATUS_LABELS;
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly records = signal<MyEmploymentRecord[]>([]);

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      this.records.set((await this.service.mine()).records);
    } catch {
      this.error.set(this.i18n.t('Your employment details could not be loaded. Try again (ZPLT-EMP-006).'));
    } finally {
      this.loading.set(false);
    }
  }

  protected async open(document: EmployeeDocument, download: boolean): Promise<void> {
    try {
      openBlob(await this.service.fileBlob(document), document.fileName || document.name, download);
    } catch {
      this.toast.error(this.i18n.t('This file could not be opened (ZPLT-EMP-005).'));
    }
  }

  protected async tick(record: MyEmploymentRecord, change: { item: ChecklistItem; done: boolean }): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      const { checklist } = await this.service.tickMine(record.organizationId, record.employeeId, change.item.id, change.done);
      this.records.update((list) => list.map((r) => (r.employeeId === record.employeeId ? { ...r, checklist } : r)));
    } catch (error) {
      this.toast.error(error instanceof Error && error.message ? this.i18n.t(error.message) : this.i18n.t('That didn’t work. Try again.'));
    } finally {
      this.busy.set(false);
    }
  }
}
