import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import {
  EMPLOYEE_DOCUMENT_TYPE_LABELS,
  EmployeeDocument,
  EmployeeDocumentType,
  EmployeesService,
  RESTRICTED_DOCUMENT_TYPES,
  dateInputMillis,
  dateInputValue,
  employeeFileProblem,
  openBlob,
} from './employees.service';

/**
 * Documents on an employee record (ZEB-PLT-ARC-004, phase 2): one callable
 * when the record opens (employeeAction 'documents'). Owners and
 * administrators add, replace and remove; managers see all but pay and ID
 * documents. Files open through Storage (getBlob), checked by storage.rules.
 */
@Component({
  selector: 'app-employee-documents-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, FormsModule, MatIconModule, TranslatePipe],
  template: `
    <section class="border-t border-slate-200 p-4 dark:border-slate-700" data-testid="employee-documents">
      <div class="flex flex-wrap items-center gap-2">
        <mat-icon aria-hidden="true" class="!text-brand">description</mat-icon>
        <h3 class="m-0 flex-1 text-sm font-semibold text-navy dark:text-slate-100">{{ 'Documents' | t }}</h3>
        @if (canManage() && !form()) {
          <button type="button" (click)="openForm(null)" class="inline-flex h-9 items-center gap-1 rounded-full border border-brand px-3 text-sm font-semibold text-brand" data-testid="employee-document-add">
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">upload_file</mat-icon>{{ 'Add document' | t }}
          </button>
        }
      </div>
      @if (!canManage() && !loading()) {
        <p class="mt-1 text-xs text-slate-500">{{ 'Pay and ID documents are shown to owners and administrators only.' | t }}</p>
      }

      @if (form(); as f) {
        <div class="mt-3 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800 sm:grid-cols-2" data-testid="employee-document-form">
          @if (f.replaces) {
            <p class="sm:col-span-2 text-xs font-semibold">{{ 'Replacing: {name}' | t: { name: f.replaces.name } }}</p>
          }
          <label class="flex flex-col gap-1 text-xs font-semibold">{{ 'Kind of document' | t }}
            <select [(ngModel)]="type" class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-600 dark:bg-slate-900">
              @for (option of types; track option) {
                <option [value]="option">{{ typeLabels[option] | t }}{{ restricted.includes(option) ? ' · ' + ('owners and administrators only' | t) : '' }}</option>
              }
            </select>
          </label>
          <label class="flex flex-col gap-1 text-xs font-semibold">{{ 'Name' | t }}
            <input [(ngModel)]="name" maxlength="120" [placeholder]="'For example: Employment contract 2027' | t" class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-600 dark:bg-slate-900" />
          </label>
          <label class="flex flex-col gap-1 text-xs font-semibold">{{ 'Date' | t }}
            <input type="date" [(ngModel)]="date" class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-600 dark:bg-slate-900" />
          </label>
          <label class="flex flex-col gap-1 text-xs font-semibold">{{ 'Expires (optional)' | t }}
            <input type="date" [(ngModel)]="expires" class="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-600 dark:bg-slate-900" />
          </label>
          <label class="sm:col-span-2 flex flex-col gap-1 text-xs font-semibold">{{ 'File (PDF or picture, up to 10 MB)' | t }}
            <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" (change)="choose($event)" class="text-sm" data-testid="employee-document-file" />
          </label>
          @if (formError()) {
            <p class="sm:col-span-2 text-sm text-red-700 dark:text-red-300" role="alert">{{ formError() }}</p>
          }
          <div class="sm:col-span-2 flex flex-wrap gap-2">
            <button type="button" (click)="save()" [disabled]="busy()" class="h-10 rounded-full bg-brand px-4 text-sm font-semibold text-white disabled:opacity-60" data-testid="employee-document-save">
              {{ (busy() ? 'Uploading…' : 'Save document') | t }}
            </button>
            <button type="button" (click)="form.set(null)" [disabled]="busy()" class="h-10 rounded-full border border-slate-300 px-4 text-sm font-semibold dark:border-slate-600">{{ 'Cancel' | t }}</button>
          </div>
        </div>
      }

      @if (loading()) {
        <div class="mt-3 h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" aria-hidden="true"></div>
      } @else if (error()) {
        <p class="mt-3 text-sm text-red-700 dark:text-red-300" role="alert">{{ error() }}</p>
      } @else if (!documents().length) {
        <p class="mt-3 text-sm text-slate-500">{{ 'No documents yet.' | t }}</p>
      } @else {
        <ul class="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
          @for (document of documents(); track document.id) {
            <li class="flex flex-wrap items-center gap-2 px-3 py-2 text-sm" data-testid="employee-document">
              <mat-icon aria-hidden="true" class="!text-slate-400">{{ document.contentType === 'application/pdf' ? 'picture_as_pdf' : 'image' }}</mat-icon>
              <div class="min-w-0 flex-1">
                <p class="m-0 font-semibold text-navy dark:text-slate-100">{{ document.name }}</p>
                <p class="m-0 text-xs text-slate-500">
                  {{ typeLabels[document.type] | t }} · {{ document.date | date: 'mediumDate' }}
                  @if (document.expiresAt) {
                    · <span [class.text-red-700]="expired(document)" [class.font-semibold]="expired(document)">
                      {{ (expired(document) ? 'Expired {date}' : 'Expires {date}') | t: { date: (document.expiresAt | date: 'mediumDate') ?? '' } }}
                    </span>
                  }
                </p>
              </div>
              <button type="button" (click)="open(document, false)" class="rounded-full p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800" [attr.aria-label]="'View' | t" [title]="'View' | t"><mat-icon>visibility</mat-icon></button>
              <button type="button" (click)="open(document, true)" class="rounded-full p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800" [attr.aria-label]="'Download' | t" [title]="'Download' | t"><mat-icon>download</mat-icon></button>
              @if (canManage()) {
                <button type="button" (click)="openForm(document)" class="rounded-full p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800" [attr.aria-label]="'Replace' | t" [title]="'Replace' | t"><mat-icon>swap_horiz</mat-icon></button>
                <button type="button" (click)="remove(document)" [disabled]="busy()" class="rounded-full p-1.5 text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950" [attr.aria-label]="'Delete' | t" [title]="'Delete' | t"><mat-icon>delete</mat-icon></button>
              }
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class EmployeeDocumentsPanelComponent {
  readonly organizationId = input.required<string>();
  readonly employeeId = input.required<string>();

  private readonly service = inject(EmployeesService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  protected readonly typeLabels = EMPLOYEE_DOCUMENT_TYPE_LABELS;
  protected readonly types = Object.keys(EMPLOYEE_DOCUMENT_TYPE_LABELS) as EmployeeDocumentType[];
  protected readonly restricted = RESTRICTED_DOCUMENT_TYPES;

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly documents = signal<EmployeeDocument[]>([]);
  protected readonly canManage = signal(false);
  protected readonly busy = signal(false);
  protected readonly form = signal<{ replaces: EmployeeDocument | null } | null>(null);
  protected readonly formError = signal('');
  protected type: EmployeeDocumentType = 'contract';
  protected name = '';
  protected date = dateInputValue(Date.now());
  protected expires = '';
  private file: File | null = null;

  constructor() {
    effect(() => void this.load(this.organizationId(), this.employeeId()));
  }

  private async load(organizationId: string, employeeId: string): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    this.form.set(null);
    try {
      const result = await this.service.documents(organizationId, employeeId);
      this.documents.set(result.documents);
      this.canManage.set(result.canManage);
    } catch {
      this.error.set(this.i18n.t('The documents could not be loaded. Try again (ZPLT-EMP-003).'));
    } finally {
      this.loading.set(false);
    }
  }

  protected expired(document: EmployeeDocument): boolean {
    return !!document.expiresAt && document.expiresAt < Date.now();
  }

  protected openForm(replaces: EmployeeDocument | null): void {
    this.type = replaces?.type ?? 'contract';
    this.name = replaces?.name ?? '';
    this.date = dateInputValue(Date.now());
    this.expires = replaces?.expiresAt ? dateInputValue(replaces.expiresAt) : '';
    this.file = null;
    this.formError.set('');
    this.form.set({ replaces });
  }

  protected choose(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.file = target.files?.[0] ?? null;
    this.formError.set('');
    if (this.file) {
      const problem = employeeFileProblem(this.file);
      if (problem) {
        this.formError.set(this.i18n.t(problem));
        this.file = null;
        target.value = '';
        return;
      }
      if (!this.name.trim()) this.name = this.file.name.replace(/\.[^.]+$/, '').slice(0, 120);
    }
  }

  protected async save(): Promise<void> {
    const form = this.form();
    if (!form || this.busy()) return;
    const date = dateInputMillis(this.date);
    const expiresAt = this.expires ? dateInputMillis(this.expires) : null;
    if (!this.file) return this.formError.set(this.i18n.t('Choose the file.'));
    if (this.name.trim().length < 2) return this.formError.set(this.i18n.t('Give the document a name.'));
    if (!Number.isFinite(date)) return this.formError.set(this.i18n.t("Choose the document's date."));
    this.busy.set(true);
    this.formError.set('');
    try {
      await this.service.addDocument(
        this.organizationId(),
        this.employeeId(),
        this.file,
        { type: this.type, name: this.name.trim(), date, expiresAt: expiresAt !== null && Number.isFinite(expiresAt) ? expiresAt : null },
        form.replaces?.id,
      );
      this.toast.success(this.i18n.t(form.replaces ? 'Document replaced.' : 'Document added.'));
      await this.load(this.organizationId(), this.employeeId());
    } catch (error) {
      this.formError.set(
        error instanceof Error && error.message && !/storage\//.test(error.message)
          ? this.i18n.t(error.message)
          : this.i18n.t('The document could not be saved. Try again (ZPLT-EMP-004).'),
      );
    } finally {
      this.busy.set(false);
    }
  }

  protected async open(document: EmployeeDocument, download: boolean): Promise<void> {
    try {
      openBlob(await this.service.fileBlob(document), document.fileName || document.name, download);
    } catch {
      this.toast.error(this.i18n.t('This file could not be opened (ZPLT-EMP-005).'));
    }
  }

  protected async remove(document: EmployeeDocument): Promise<void> {
    if (this.busy() || !confirm(this.i18n.t('Delete {name}? This cannot be undone.', { name: document.name }))) return;
    this.busy.set(true);
    try {
      await this.service.removeDocument(this.organizationId(), this.employeeId(), document.id);
      this.documents.update((list) => list.filter((d) => d.id !== document.id));
      this.toast.success(this.i18n.t('Document deleted.'));
    } catch (error) {
      this.toast.error(error instanceof Error && error.message ? this.i18n.t(error.message) : this.i18n.t('That didn’t work. Try again.'));
    } finally {
      this.busy.set(false);
    }
  }
}
