import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PageTitleService } from '../../core/services/page-title.service';
import { firebaseAuth } from '../../core/services/firebase-config';
import { PageBarComponent } from '../../shared/components/page-bar/page-bar.component';
import { CompanyPage, CompanyPageService } from './company-page.service';
import { reviewableOrganization } from './company-posters';
import { EmployeeFormDialogComponent, EmployeeFormData } from './employee-form-dialog.component';
import { EmployeeChecklistComponent } from './employee-checklist.component';
import { EmployeeDocumentsPanelComponent } from './employee-documents-panel.component';
import { EmployeeEquipmentComponent } from '../inventory/employee-equipment.component';
import { OnboardingTemplateDialogComponent, OnboardingTemplateData } from './onboarding-template-dialog.component';
import {
  EMPLOYEE_STATUS_LABELS,
  EMPLOYEE_TYPE_LABELS,
  ChecklistItem,
  Employee,
  EmployeeStatus,
  EmployeesService,
  dateInputMillis,
  dateInputValue,
} from './employees.service';

type Filter = EmployeeStatus | 'all';

/**
 * /companies/:key/employees (ZEB-PLT-ARC-004, phase 1): the organization's
 * employee records for its owners, administrators and managers. One
 * callable on open (employeeAction 'list'); pay is only sent to owners and
 * administrators, who alone can end or restore employment.
 *
 * Phase 2: the onboarding checklist on each record (managers and above
 * tick steps; progress in the list), Onboarding checklist (the template,
 * owners and administrators) and Documents (EmployeeDocumentsPanelComponent).
 */
@Component({
  selector: 'app-company-employees',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink, MatIconModule, TranslatePipe, PageBarComponent, EmployeeChecklistComponent, EmployeeDocumentsPanelComponent, EmployeeEquipmentComponent],
  template: `
    <div class="mt-16">
      <app-page-bar icon="badge" [title]="'Employees' | t" [text]="(company()?.name ? company()!.name + ' · ' : '') + ('Employees' | t)">
        @if (organizationId() && canEnd()) {
          <button type="button" class="zb-bar-action" (click)="editTemplate()" data-testid="onboarding-template-open">
            <mat-icon aria-hidden="true">checklist</mat-icon><span>{{ 'Onboarding checklist' | t }}</span>
          </button>
        }
        @if (organizationId()) {
          <button type="button" class="zb-bar-action-primary" (click)="add()" data-testid="employee-add" [attr.aria-label]="'Add employee' | t" [title]="'Add employee' | t">
            <mat-icon aria-hidden="true">person_add</mat-icon><span class="hidden sm:inline">{{ 'Add employee' | t }}</span>
          </button>
        }
      </app-page-bar>

      <div class="mx-auto w-full max-w-5xl px-3 py-4 sm:px-6 sm:py-6">
        <div class="flex flex-wrap gap-3 text-sm">
          <a [routerLink]="['/companies', key(), 'jobs', 'applications']" class="font-semibold text-brand hover:underline">{{ 'Applications' | t }}</a>
          <a [routerLink]="['/companies', key(), 'jobs']" class="font-semibold text-brand hover:underline">{{ 'Manage jobs' | t }}</a>
        </div>

        @if (loading()) {
          <div class="mt-4 h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" aria-hidden="true"></div>
        } @else if (!organizationId()) {
          <p class="mt-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            {{ "Only the organization's owners, administrators and managers can see its employees." | t }}
          </p>
        } @else if (error()) {
          <p class="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-200" role="alert">{{ error() }}</p>
        } @else {
          <div class="mt-4 flex flex-wrap items-center gap-2">
            <input type="search" [(ngModel)]="search" [placeholder]="'Search by name or job title' | t" [attr.aria-label]="'Search by name or job title' | t"
              class="h-10 w-full grow basis-full rounded-full border border-slate-300 bg-white px-4 text-sm sm:w-auto sm:basis-48 dark:border-slate-600 dark:bg-slate-900" />
            @for (f of filters; track f) {
              <button type="button" (click)="filter.set(f)" [attr.aria-pressed]="filter() === f"
                class="h-9 rounded-full border px-3 text-sm font-semibold"
                [class]="filter() === f ? 'border-brand bg-brand text-white' : 'border-slate-300 text-navy dark:border-slate-600 dark:text-slate-100'">
                {{ (f === 'all' ? 'All' : statusLabels[f]) | t }} {{ counts()[f] }}
              </button>
            }
          </div>

          @if (!employees().length) {
            <div class="mt-4 rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-600 dark:border-slate-600 dark:text-slate-300">
              <p class="font-semibold text-navy dark:text-slate-100">{{ 'No employees yet' | t }}</p>
              <p class="mt-1">{{ 'Add someone with Add employee, or press Create employee on an application marked Hired.' | t }}</p>
            </div>
          } @else {
            <div class="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
              <table class="w-full min-w-[36rem] text-left text-sm">
                <thead class="text-xs text-slate-500 dark:text-slate-400">
                  <tr>
                    <th class="px-4 py-2 font-semibold">{{ 'Name' | t }}</th>
                    <th class="px-4 py-2 font-semibold">{{ 'Role' | t }}</th>
                    <th class="px-4 py-2 font-semibold">{{ 'Type' | t }}</th>
                    <th class="px-4 py-2 font-semibold">{{ 'Start' | t }}</th>
                    <th class="px-4 py-2 font-semibold">{{ 'Onboarding' | t }}</th>
                    <th class="px-4 py-2 font-semibold">{{ 'Status' | t }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (employee of shown(); track employee.id) {
                    <tr class="cursor-pointer border-t border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                      (click)="select(employee)" [class.bg-brand-soft]="selected()?.id === employee.id" data-testid="employee-row">
                      <td class="px-4 py-2.5 font-semibold text-navy dark:text-slate-100">
                        <button type="button" class="text-left hover:underline" (click)="select(employee); $event.stopPropagation()">{{ employee.name }}</button>
                      </td>
                      <td class="px-4 py-2.5">{{ employee.jobTitle }}</td>
                      <td class="px-4 py-2.5">{{ typeLabels[employee.type] | t }}</td>
                      <td class="px-4 py-2.5">{{ employee.startDate | date: 'mediumDate' }}</td>
                      <td class="px-4 py-2.5" data-testid="employee-progress">
                        @if (employee.progress.total) {
                          <span class="inline-flex items-center gap-1.5 text-xs font-semibold" [class.text-emerald-700]="employee.progress.done === employee.progress.total">
                            <span class="inline-block h-1.5 w-12 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><span class="block h-full bg-emerald-500" [style.width.%]="(employee.progress.done * 100) / employee.progress.total"></span></span>
                            {{ employee.progress.done }}/{{ employee.progress.total }}
                          </span>
                        } @else { <span class="text-slate-400">—</span> }
                      </td>
                      <td class="px-4 py-2.5"><span [class]="statusClass(employee.status)">{{ statusLabels[employee.status] | t }}</span></td>
                    </tr>
                  } @empty {
                    <tr><td colspan="6" class="px-4 py-6 text-center text-slate-500">{{ 'No one matches.' | t }}</td></tr>
                  }
                </tbody>
              </table>
            </div>
          }

          @if (selected(); as employee) {
            <section class="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900" data-testid="employee-record" aria-live="polite">
              <div class="flex flex-wrap items-center gap-2 bg-brand px-4 py-3 text-white">
                <mat-icon aria-hidden="true">badge</mat-icon>
                <h2 class="m-0 flex-1 text-base font-semibold">{{ employee.name }}</h2>
                <span class="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-brand-dark">{{ statusLabels[employee.status] | t }}</span>
                <button type="button" (click)="selected.set(null)" class="rounded-full p-1 hover:bg-white/15" [attr.aria-label]="'Close' | t"><mat-icon>close</mat-icon></button>
              </div>
              <dl class="grid gap-3 p-4 text-sm sm:grid-cols-3">
                <div><dt class="text-xs text-slate-500">{{ 'Job title' | t }}</dt><dd class="font-semibold">{{ employee.jobTitle }}</dd></div>
                <div><dt class="text-xs text-slate-500">{{ 'Type' | t }}</dt><dd class="font-semibold">{{ typeLabels[employee.type] | t }}</dd></div>
                <div><dt class="text-xs text-slate-500">{{ 'Start date' | t }}</dt><dd class="font-semibold">{{ employee.startDate | date: 'longDate' }}</dd></div>
                <div><dt class="text-xs text-slate-500">{{ 'Manager' | t }}</dt><dd class="font-semibold">{{ employee.manager || '—' }}</dd></div>
                <div><dt class="text-xs text-slate-500">{{ 'Contact' | t }}</dt>
                  <dd class="font-semibold break-words">
                    @if (employee.phone) { <a [href]="'tel:' + employee.phone" class="text-brand hover:underline">{{ employee.phone }}</a><br /> }
                    @if (employee.email) { <a [href]="'mailto:' + employee.email" class="text-brand hover:underline">{{ employee.email }}</a><br /> }
                    {{ employee.city }}
                    @if (!employee.phone && !employee.email && !employee.city) { — }
                  </dd>
                </div>
                @if (canSeePay()) {
                  <div><dt class="text-xs text-slate-500">{{ 'Pay (owners and administrators only)' | t }}</dt>
                    <dd class="font-semibold">
                      @if (employee.pay; as pay) { {{ pay.amount | number }} {{ pay.currency === 'XAF' ? 'FCFA' : 'USD' }} / {{ periodLabels[pay.period] | t }} } @else { — }
                    </dd>
                  </div>
                }
                @if (employee.endDate) {
                  <div class="sm:col-span-3"><dt class="text-xs text-slate-500">{{ 'Ended' | t }}</dt>
                    <dd class="font-semibold">{{ employee.endDate | date: 'longDate' }}@if (employee.endReason) { · {{ employee.endReason }} }</dd>
                  </div>
                }
                @if (employee.applicationId) {
                  <div class="sm:col-span-3 text-xs text-slate-500">
                    <mat-icon aria-hidden="true" class="!h-4 !w-4 align-middle !text-[16px]">link</mat-icon>
                    {{ 'From application: {job}' | t: { job: employee.jobTitleApplied || employee.jobTitle } }}
                  </div>
                }
              </dl>

              <section class="border-t border-slate-200 p-4 dark:border-slate-700" data-testid="employee-checklist">
                <div class="flex items-center gap-2">
                  <mat-icon aria-hidden="true" class="!text-brand">checklist</mat-icon>
                  <h3 class="m-0 flex-1 text-sm font-semibold text-navy dark:text-slate-100">{{ 'Onboarding' | t }}</h3>
                </div>
                @if (employee.checklist.length) {
                  <div class="mt-2"><app-employee-checklist [items]="employee.checklist" [busy]="busy()" [trainingLink]="employee.status === 'ended' ? null : ['/partner/org', organizationId()!, 'courses', 'manage']" [hasCourses]="hasCourses()" [employeeName]="employee.name" (toggle)="tick(employee, $event)" /></div>
                } @else {
                  <p class="mt-2 text-sm text-slate-500">{{ 'No checklist on this record yet.' | t }}</p>
                  <button type="button" (click)="applyTemplate(employee)" [disabled]="busy()" class="mt-2 h-9 rounded-full border border-brand px-3 text-sm font-semibold text-brand" data-testid="employee-checklist-apply">{{ 'Add the onboarding checklist' | t }}</button>
                }
              </section>

              @defer (on viewport) {
                <app-employee-documents-panel [organizationId]="organizationId()!" [employeeId]="employee.id" />
                <app-employee-equipment [organizationId]="organizationId()!" [employeeId]="employee.id" [ended]="!!employee.endDate" />
              } @placeholder {
                <div class="h-16 border-t border-slate-200 dark:border-slate-700"></div>
              }

              @if (ending()) {
                <div class="border-t border-slate-200 p-4 dark:border-slate-700">
                  <div class="flex flex-wrap items-end gap-3">
                    <label class="flex flex-col gap-1 text-xs font-semibold">{{ 'Last day' | t }}
                      <input type="date" [(ngModel)]="endDate" class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-600 dark:bg-slate-900" />
                    </label>
                    <label class="flex min-w-[12rem] flex-1 flex-col gap-1 text-xs font-semibold">{{ 'Reason (optional)' | t }}
                      <input [(ngModel)]="endReason" maxlength="300" class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-600 dark:bg-slate-900" />
                    </label>
                    <button type="button" (click)="confirmEnd(employee)" [disabled]="busy()" class="h-10 rounded-full bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">{{ 'End employment' | t }}</button>
                    <button type="button" (click)="ending.set(false)" class="h-10 rounded-full border border-slate-300 px-4 text-sm font-semibold dark:border-slate-600">{{ 'Cancel' | t }}</button>
                  </div>
                  <p class="mt-2 text-xs text-slate-500">{{ 'The record is kept for 5 years after the last day, then deleted.' | t }}</p>
                </div>
              }

              <div class="flex flex-wrap gap-2 border-t border-slate-200 px-4 py-3 dark:border-slate-700">
                <button type="button" (click)="edit(employee)" class="inline-flex h-9 items-center gap-1 rounded-full border border-slate-300 px-3 text-sm font-semibold dark:border-slate-600" data-testid="employee-edit">
                  <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">edit</mat-icon>{{ 'Edit' | t }}
                </button>
                <span class="flex-1"></span>
                @if (canEnd()) {
                  @if (employee.status === 'ended') {
                    <button type="button" (click)="restore(employee)" [disabled]="busy()" class="h-9 rounded-full border border-brand px-3 text-sm font-semibold text-brand">{{ 'Restore employment' | t }}</button>
                  } @else if (!ending()) {
                    <button type="button" (click)="startEnd()" class="inline-flex h-9 items-center gap-1 rounded-full border border-red-300 px-3 text-sm font-semibold text-red-700 dark:border-red-800 dark:text-red-300" data-testid="employee-end">
                      <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">logout</mat-icon>{{ 'End employment' | t }}
                    </button>
                  }
                }
              </div>
            </section>
          }
        }
      </div>
    </div>
  `,
})
export class CompanyEmployeesComponent {
  readonly key = input.required<string>();

  private readonly pages = inject(CompanyPageService);
  private readonly service = inject(EmployeesService);
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);
  private readonly pageTitle = inject(PageTitleService);

  protected readonly typeLabels = EMPLOYEE_TYPE_LABELS;
  protected readonly statusLabels = EMPLOYEE_STATUS_LABELS;
  protected readonly periodLabels: Record<string, string> = { hour: 'hour', month: 'month', year: 'year' };
  protected readonly filters: Filter[] = ['active', 'onboarding', 'ended', 'all'];

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly company = signal<CompanyPage | null>(null);
  protected readonly organizationId = signal<string | null>(null);
  protected readonly employees = signal<Employee[]>([]);
  protected readonly canSeePay = signal(false);
  protected readonly canEnd = signal(false);
  /** The organization uses Courses, so training can be assigned. */
  protected readonly hasCourses = signal(true);
  protected readonly filter = signal<Filter>('active');
  protected readonly selected = signal<Employee | null>(null);
  protected readonly ending = signal(false);
  protected readonly busy = signal(false);
  protected search = '';
  protected endDate = dateInputValue(Date.now());
  protected endReason = '';

  protected readonly counts = computed(() => {
    const list = this.employees();
    return {
      all: list.length,
      active: list.filter((e) => e.status === 'active').length,
      onboarding: list.filter((e) => e.status === 'onboarding').length,
      ended: list.filter((e) => e.status === 'ended').length,
    } as Record<Filter, number>;
  });

  constructor() {
    effect(() => void this.load(this.key()));
  }

  protected shown(): Employee[] {
    const text = this.search.trim().toLowerCase();
    return this.employees().filter(
      (e) =>
        (this.filter() === 'all' || e.status === this.filter()) &&
        (!text || e.name.toLowerCase().includes(text) || e.jobTitle.toLowerCase().includes(text)),
    );
  }

  protected statusClass(status: EmployeeStatus): string {
    const base = 'rounded-full px-2 py-0.5 text-xs font-semibold ';
    if (status === 'active') return base + 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200';
    if (status === 'onboarding') return base + 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200';
    return base + 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
  }

  protected select(employee: Employee): void {
    this.selected.set(employee);
    this.ending.set(false);
  }

  private async load(key: string): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const [company, token] = await Promise.all([
        this.pages.find(key).catch(() => null),
        firebaseAuth.currentUser?.getIdTokenResult() ?? Promise.resolve(null),
      ]);
      this.company.set(company);
      const organizationId = token
        ? reviewableOrganization(token.claims, key, company?.organizationIds ?? []) ?? (token.claims['zpa'] === true ? this.organizationOf(key, company?.organizationIds ?? []) : null)
        : null;
      this.organizationId.set(organizationId);
      this.pageTitle.setDocumentTitle(`${company?.name ? company.name + ' · ' : ''}${this.i18n.t('Employees')}`);
      if (organizationId) await this.refresh();
    } catch (error) {
      this.error.set(error instanceof Error && error.message ? error.message : this.i18n.t('The employees could not be loaded. Try again.'));
    } finally {
      this.loading.set(false);
    }
  }

  /** Platform administrators: the address may hold the company's page name instead of the organization's id. */
  private organizationOf(key: string, ids: string[]): string {
    return ids.includes(key) ? key : (ids[0] ?? key);
  }

  private async refresh(): Promise<void> {
    const organizationId = this.organizationId();
    if (!organizationId) return;
    const result = await this.service.list(organizationId);
    this.employees.set(result.employees);
    this.canSeePay.set(result.canSeePay);
    this.canEnd.set(result.canEnd);
    this.hasCourses.set(result.hasCourses !== false);
    const current = this.selected();
    this.selected.set(current ? (result.employees.find((e) => e.id === current.id) ?? null) : null);
  }

  protected add(): void {
    const organizationId = this.organizationId();
    if (!organizationId) return;
    this.openForm('Add employee', { type: 'employee', startDate: Date.now() }, async (employee) => {
      await this.service.create(employee, { organizationId });
      this.toast.success(this.i18n.t('Employee record created.'));
      await this.refresh();
    });
  }

  protected edit(employee: Employee): void {
    const organizationId = this.organizationId();
    if (!organizationId) return;
    this.openForm('Edit employee', employee, async (changes) => {
      await this.service.update(organizationId, employee.id, changes);
      this.toast.success(this.i18n.t('Saved.'));
      await this.refresh();
    });
  }

  private openForm(title: string, employee: EmployeeFormData['employee'], save: EmployeeFormData['save']): void {
    this.dialog.open<EmployeeFormDialogComponent, EmployeeFormData>(EmployeeFormDialogComponent, {
      width: '720px',
      maxWidth: '96vw',
      autoFocus: 'first-tabbable',
      data: { title, employee, canSeePay: this.canSeePay(), save },
    });
  }

  protected editTemplate(): void {
    const organizationId = this.organizationId();
    if (!organizationId) return;
    this.dialog.open<OnboardingTemplateDialogComponent, OnboardingTemplateData>(OnboardingTemplateDialogComponent, {
      width: '720px',
      maxWidth: '96vw',
      data: { organizationId },
    });
  }

  /** Puts a changed checklist on the record in the list and the open record. */
  private setChecklist(employeeId: string, checklist: ChecklistItem[]): void {
    const progress = { done: checklist.filter((item) => item.done).length, total: checklist.length };
    this.employees.update((list) => list.map((e) => (e.id === employeeId ? { ...e, checklist, progress } : e)));
    const current = this.selected();
    if (current?.id === employeeId) this.selected.set({ ...current, checklist, progress });
  }

  protected async tick(employee: Employee, change: { item: ChecklistItem; done: boolean }): Promise<void> {
    const organizationId = this.organizationId();
    if (!organizationId || this.busy()) return;
    this.busy.set(true);
    try {
      const result = await this.service.tick(organizationId, employee.id, change.item.id, change.done);
      this.setChecklist(employee.id, result.checklist);
    } catch (error) {
      this.toast.error(error instanceof Error && error.message ? error.message : this.i18n.t('That didn’t work. Try again.'));
      this.setChecklist(employee.id, [...employee.checklist]);
    } finally {
      this.busy.set(false);
    }
  }

  protected async applyTemplate(employee: Employee): Promise<void> {
    const organizationId = this.organizationId();
    if (!organizationId || this.busy()) return;
    this.busy.set(true);
    try {
      const result = await this.service.applyTemplate(organizationId, employee.id);
      this.setChecklist(employee.id, result.checklist);
    } catch (error) {
      this.toast.error(error instanceof Error && error.message ? error.message : this.i18n.t('That didn’t work. Try again.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected startEnd(): void {
    this.endDate = dateInputValue(Date.now());
    this.endReason = '';
    this.ending.set(true);
  }

  protected async confirmEnd(employee: Employee): Promise<void> {
    const organizationId = this.organizationId();
    const endDate = dateInputMillis(this.endDate);
    if (!organizationId || !Number.isFinite(endDate) || this.busy()) return;
    this.busy.set(true);
    try {
      const { assetsToReturn: count = 0 } = await this.service.end(organizationId, employee.id, endDate, this.endReason.trim());
      this.toast.success(
        !count
          ? this.i18n.t('Employment ended.')
          : count === 1
            ? this.i18n.t('Employment ended. 1 item to take back is listed under Equipment to return.')
            : this.i18n.t('Employment ended. {count} items to take back are listed under Equipment to return.', { count }),
      );
      this.ending.set(false);
      await this.refresh();
    } catch (error) {
      this.toast.error(error instanceof Error && error.message ? error.message : this.i18n.t('That didn’t work. Try again.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected async restore(employee: Employee): Promise<void> {
    const organizationId = this.organizationId();
    if (!organizationId || this.busy()) return;
    this.busy.set(true);
    try {
      await this.service.reopen(organizationId, employee.id);
      this.toast.success(this.i18n.t('Employment restored.'));
      await this.refresh();
    } catch (error) {
      this.toast.error(error instanceof Error && error.message ? error.message : this.i18n.t('That didn’t work. Try again.'));
    } finally {
      this.busy.set(false);
    }
  }
}
