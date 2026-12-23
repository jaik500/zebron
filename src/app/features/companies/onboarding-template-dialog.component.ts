import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { EmployeesService, OnboardingStep } from './employees.service';

export interface OnboardingTemplateData {
  organizationId: string;
}

const MAX_STEPS = 30;

/**
 * Employees → Onboarding checklist (ZEB-PLT-ARC-004, phase 2): the
 * organization's template, copied onto each new employee. Owners and
 * administrators add, rename, reorder and remove steps, and mark those the
 * employee ticks themselves. Changing it does not change existing records.
 */
@Component({
  selector: 'app-onboarding-template-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatDialogModule, MatIconModule, TranslatePipe],
  template: `
    <div class="flex max-h-[90vh] flex-col" data-testid="onboarding-template">
      <div class="flex items-center gap-2 border-b border-slate-200 px-5 py-3 dark:border-slate-700">
        <mat-icon class="!text-brand" aria-hidden="true">checklist</mat-icon>
        <h2 class="m-0 flex-1 text-base font-semibold text-navy dark:text-slate-100">{{ 'Onboarding checklist' | t }}</h2>
        <button type="button" (click)="ref.close()" class="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" [attr.aria-label]="'Close' | t"><mat-icon>close</mat-icon></button>
      </div>
      <div class="min-h-0 flex-1 overflow-y-auto p-5 text-sm">
        <p class="m-0 text-slate-600 dark:text-slate-300">{{ 'Every new employee gets these steps. Changing them does not change the checklists employees already have.' | t }}</p>
        @if (isDefault()) {
          <p class="mt-2 text-xs text-slate-500">{{ 'These are Zebron’s suggested steps. Save to make them your own.' | t }}</p>
        }
        @if (loading()) {
          <div class="mt-3 h-40 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" aria-hidden="true"></div>
        } @else {
          <ol class="mt-3 space-y-2">
            @for (step of steps(); track step; let i = $index; let first = $first; let last = $last) {
              <li class="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-2 dark:border-slate-700" data-testid="onboarding-template-step">
                <span class="w-5 text-right text-xs font-semibold text-slate-500">{{ i + 1 }}</span>
                <input [(ngModel)]="step.text" maxlength="120" [attr.aria-label]="'Step {n}' | t: { n: i + 1 }"
                  class="h-9 min-w-[10rem] flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-600 dark:bg-slate-900" />
                <label class="inline-flex items-center gap-1 text-xs">
                  <input type="checkbox" [(ngModel)]="step.byEmployee" class="h-4 w-4 accent-brand" />{{ 'Employee does this' | t }}
                </label>
                <button type="button" (click)="move(i, -1)" [disabled]="first" class="rounded-full p-1 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800" [attr.aria-label]="'Move up' | t"><mat-icon>arrow_upward</mat-icon></button>
                <button type="button" (click)="move(i, 1)" [disabled]="last" class="rounded-full p-1 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800" [attr.aria-label]="'Move down' | t"><mat-icon>arrow_downward</mat-icon></button>
                <button type="button" (click)="remove(i)" class="rounded-full p-1 text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950" [attr.aria-label]="'Remove' | t"><mat-icon>delete</mat-icon></button>
              </li>
            }
          </ol>
          @if (steps().length < maxSteps) {
            <button type="button" (click)="add()" class="mt-3 inline-flex h-9 items-center gap-1 rounded-full border border-brand px-3 text-sm font-semibold text-brand" data-testid="onboarding-template-add">
              <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">add</mat-icon>{{ 'Add step' | t }}
            </button>
          }
          <p class="mt-3 text-xs text-slate-500">{{ '"Employee does this": the employee ticks the step themselves on My employment (when they have a Zebron account linked to their record).' | t }}</p>
        }
        @if (error()) {
          <p class="mt-3 text-sm text-red-700 dark:text-red-300" role="alert">{{ error() }}</p>
        }
      </div>
      <div class="flex justify-end gap-2 border-t border-slate-200 px-5 py-3 dark:border-slate-700">
        <button type="button" (click)="ref.close()" class="h-10 rounded-full border border-slate-300 px-4 text-sm font-semibold dark:border-slate-600">{{ 'Cancel' | t }}</button>
        <button type="button" (click)="save()" [disabled]="saving() || loading()" class="h-10 rounded-full bg-brand px-4 text-sm font-semibold text-white disabled:opacity-60" data-testid="onboarding-template-save">{{ 'Save checklist' | t }}</button>
      </div>
    </div>
  `,
})
export class OnboardingTemplateDialogComponent {
  protected readonly data = inject<OnboardingTemplateData>(MAT_DIALOG_DATA);
  protected readonly ref = inject(MatDialogRef<OnboardingTemplateDialogComponent>);
  private readonly service = inject(EmployeesService);
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  protected readonly maxSteps = MAX_STEPS;
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly isDefault = signal(false);
  protected readonly steps = signal<OnboardingStep[]>([]);

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const result = await this.service.template(this.data.organizationId);
      // Default steps are in English; show them in the reader's language before saving.
      this.steps.set(result.steps.map((step) => ({ ...step, text: result.isDefault ? this.i18n.t(step.text) : step.text })));
      this.isDefault.set(result.isDefault);
    } catch {
      this.error.set(this.i18n.t('The onboarding checklist could not be loaded. Try again (ZPLT-EMP-003).'));
    } finally {
      this.loading.set(false);
    }
  }

  protected add(): void {
    this.steps.update((steps) => [...steps, { id: '', text: '', byEmployee: false }]);
  }

  protected remove(index: number): void {
    this.steps.update((steps) => steps.filter((_, i) => i !== index));
  }

  protected move(index: number, by: number): void {
    this.steps.update((steps) => {
      const next = [...steps];
      const [step] = next.splice(index, 1);
      next.splice(index + by, 0, step);
      return next;
    });
  }

  protected async save(): Promise<void> {
    const steps = this.steps().map((step) => ({ ...step, text: step.text.trim() })).filter((step) => step.text);
    if (!steps.length) return this.error.set(this.i18n.t('Add at least one step.'));
    this.saving.set(true);
    this.error.set('');
    try {
      await this.service.saveTemplate(this.data.organizationId, steps);
      this.toast.success(this.i18n.t('Onboarding checklist saved.'));
      this.ref.close(true);
    } catch (error) {
      this.error.set(error instanceof Error && error.message ? this.i18n.t(error.message) : this.i18n.t('That didn’t work. Try again.'));
    } finally {
      this.saving.set(false);
    }
  }
}
