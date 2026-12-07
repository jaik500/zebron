import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import { HotToastService } from '@ngxpert/hot-toast';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { firebaseAuth } from '../../../core/services/firebase-config';

import { PARTNERSHIP_APPLICATIONS, PARTNERSHIP_CATEGORIES, PARTNERSHIP_TEMPLATES, SENSITIVE_TEMPLATE_KEYS } from './partnership-catalog';
import {
  PARTNERSHIP_AGREEMENT_STATUSES,
  PartnershipAgreement,
  PartnershipAgreementInput,
  PartnershipAgreementStatus,
} from './partnership-agreement.model';
import { PartnershipAdministrator, PartnershipAgreementService } from './partnership-agreement.service';
import { PartnershipTemplateSource } from './partnership-template.engine';

export interface PartnershipAgreementDialogData {
  agreement?: PartnershipAgreement;
  /** Next free number, for a new record. */
  suggestedNumber: string;
  /** Prefill from the generator. */
  fromTemplate?: { template: PartnershipTemplateSource; draftText: string; counterpartyName: string; counterpartyOrganization: string; application: string };
}

function textOrNull(value: string | null | undefined): string | null {
  const trimmed = (value ?? '').trim();
  return trimmed ? trimmed : null;
}

@Component({
  selector: 'app-partnership-agreement-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatProgressBarModule,
    TranslatePipe,
  ],
  template: `
    <h2 mat-dialog-title class="!text-lg">{{ (existing ? 'Agreement record' : 'New agreement record') | t }}</h2>

    <mat-dialog-content class="!max-h-[75vh]">
      @if (saving()) { <mat-progress-bar mode="indeterminate" class="mb-3" /> }

      <form #form="ngForm" class="grid gap-x-4 sm:grid-cols-2" (submit)="$event.preventDefault()">
        <mat-form-field appearance="outline" class="zb-field">
          <mat-label>{{ 'Document ID' | t }}</mat-label>
          <input matInput name="documentNumber" [(ngModel)]="model.documentNumber" required maxlength="80" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="zb-field">
          <mat-label>{{ 'Agreement type' | t }}</mat-label>
          <mat-select name="templateKey" [(ngModel)]="model.templateKey" (ngModelChange)="onTemplateChange($event)">
            @for (category of categories; track category.key) {
              <mat-optgroup [label]="category.title | t">
                @for (template of templatesOf(category.key); track template.key) {
                  <mat-option [value]="template.key">{{ template.title }}</mat-option>
                }
              </mat-optgroup>
            }
            <mat-option value="other">{{ 'Other agreement' | t }}</mat-option>
          </mat-select>
        </mat-form-field>

        @if (model.templateKey === 'other') {
          <mat-form-field appearance="outline" class="zb-field sm:col-span-2">
            <mat-label>{{ 'Describe the agreement type' | t }}</mat-label>
            <input matInput name="agreementType" [(ngModel)]="model.agreementType" required maxlength="200" />
          </mat-form-field>
        }

        <mat-form-field appearance="outline" class="zb-field">
          <mat-label>{{ 'Person or organization' | t }}</mat-label>
          <input matInput name="counterpartyName" [(ngModel)]="model.counterpartyName" required maxlength="200" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="zb-field">
          <mat-label>{{ 'Their organization (optional)' | t }}</mat-label>
          <input matInput name="counterpartyOrganization" [(ngModel)]="model.counterpartyOrganization" maxlength="200" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="zb-field">
          <mat-label>{{ 'Contact email (optional)' | t }}</mat-label>
          <input matInput type="email" name="counterpartyEmail" [(ngModel)]="model.counterpartyEmail" maxlength="200" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="zb-field">
          <mat-label>{{ 'Application or project' | t }}</mat-label>
          <mat-select name="application" [(ngModel)]="model.application" required>
            @for (application of applications; track application.key) {
              <mat-option [value]="application.key">{{ application.label | t }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="zb-field">
          <mat-label>{{ 'Project or series (optional)' | t }}</mat-label>
          <input matInput name="project" [(ngModel)]="model.project" maxlength="200" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="zb-field">
          <mat-label>{{ 'Status' | t }}</mat-label>
          <mat-select name="status" [(ngModel)]="model.status" required>
            @for (status of statuses; track status.key) {
              <mat-option [value]="status.key">{{ status.label | t }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="zb-field">
          <mat-label>{{ 'Signature date' | t }}</mat-label>
          <input matInput type="date" name="signatureDate" [(ngModel)]="model.signatureDate" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="zb-field">
          <mat-label>{{ 'Effective date' | t }}</mat-label>
          <input matInput type="date" name="effectiveDate" [(ngModel)]="model.effectiveDate" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="zb-field">
          <mat-label>{{ 'Expiry date' | t }}</mat-label>
          <input matInput type="date" name="expiryDate" [(ngModel)]="model.expiryDate" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="zb-field sm:col-span-2">
          <mat-label>{{ 'Linked content or partnership (link or description)' | t }}</mat-label>
          <input matInput name="linkedContent" [(ngModel)]="model.linkedContent" maxlength="500" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="zb-field sm:col-span-2">
          <mat-label>{{ 'Renewal requirements' | t }}</mat-label>
          <textarea matInput rows="2" name="renewalRequirements" [(ngModel)]="model.renewalRequirements" maxlength="4000"></textarea>
        </mat-form-field>

        <mat-form-field appearance="outline" class="zb-field sm:col-span-2">
          <mat-label>{{ 'Notes' | t }}</mat-label>
          <textarea matInput rows="2" name="notes" [(ngModel)]="model.notes" maxlength="4000"></textarea>
        </mat-form-field>

        <!-- Access -->
        <section class="rounded-md border border-slate-200 p-3 sm:col-span-2">
          <mat-slide-toggle name="restricted" [(ngModel)]="model.restricted">
            {{ 'Restricted: only the people named below can see it' | t }}
          </mat-slide-toggle>
          <p class="mt-1 text-xs text-slate-500">
            {{ 'Use for interview releases and other agreements with personal or sensitive details. Other platform administrators will not see the record or its file.' | t }}
          </p>
          @if (model.restricted) {
            <mat-form-field appearance="outline" class="zb-field mt-2 w-full">
              <mat-label>{{ 'People who can see it (you are always included)' | t }}</mat-label>
              <mat-select name="accessUids" multiple [(ngModel)]="model.accessUids">
                @for (admin of administrators(); track admin.uid) {
                  <mat-option [value]="admin.uid" [disabled]="admin.uid === myUid">
                    {{ admin.name }}{{ admin.email ? ' · ' + admin.email : '' }}
                  </mat-option>
                }
              </mat-select>
            </mat-form-field>
          }
        </section>

        <!-- Signed file -->
        <section class="mt-3 rounded-md border border-slate-200 p-3 sm:col-span-2">
          <h3 class="text-sm font-semibold text-slate-800">{{ 'Signed file' | t }}</h3>
          @if (existing?.fileName) {
            <p class="text-sm text-slate-600">{{ 'Current file: {0}' | t: [existing!.fileName] }}</p>
          }
          <input type="file" accept=".pdf,.doc,.docx,image/*" class="mt-2 block text-sm" (change)="onFile($event)"
                 [attr.aria-label]="'Choose the signed file' | t" />
          <p class="mt-1 text-xs text-slate-500">{{ 'PDF, Word or a photo, up to 25 MB. Stored privately; it has no public link.' | t }}</p>
        </section>

        @if (model.draftText) {
          <details class="mt-3 sm:col-span-2">
            <summary class="cursor-pointer text-sm text-slate-700">{{ 'Generated draft kept with this record' | t }}</summary>
            <pre class="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded bg-slate-50 p-2 font-sans text-xs">{{ model.draftText }}</pre>
          </details>
        }
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button matButton="outlined" type="button" mat-dialog-close [disabled]="saving()">{{ 'Cancel' | t }}</button>
      <button matButton="filled" type="button" (click)="save()" [disabled]="saving() || !form.valid">
        {{ 'Save' | t }}
      </button>
    </mat-dialog-actions>
  `,
})
export class PartnershipAgreementDialogComponent implements OnInit {
  private readonly data = inject<PartnershipAgreementDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<PartnershipAgreementDialogComponent, boolean>);
  private readonly service = inject(PartnershipAgreementService);
  private readonly toast = inject(HotToastService);

  protected readonly categories = PARTNERSHIP_CATEGORIES;
  protected readonly applications = PARTNERSHIP_APPLICATIONS;
  protected readonly statuses = PARTNERSHIP_AGREEMENT_STATUSES;
  protected readonly existing = this.data.agreement ?? null;
  protected readonly myUid = firebaseAuth.currentUser?.uid ?? '';

  protected readonly administrators = signal<PartnershipAdministrator[]>([]);
  protected readonly saving = signal(false);
  private file: File | null = null;

  protected readonly model = this.initialModel();

  private initialModel() {
    const agreement = this.data.agreement;
    const from = this.data.fromTemplate;
    const templateKey = agreement?.templateKey ?? from?.template.key ?? 'other';
    return {
      documentNumber: agreement?.documentNumber ?? this.data.suggestedNumber,
      templateKey,
      agreementType: agreement?.agreementType ?? from?.template.title ?? '',
      counterpartyName: agreement?.counterpartyName ?? from?.counterpartyName ?? '',
      counterpartyOrganization: agreement?.counterpartyOrganization ?? from?.counterpartyOrganization ?? '',
      counterpartyEmail: agreement?.counterpartyEmail ?? '',
      application: agreement?.application ?? from?.application ?? 'platform',
      project: agreement?.project ?? '',
      status: (agreement?.status ?? 'draft') as PartnershipAgreementStatus,
      signatureDate: agreement?.signatureDate ?? '',
      effectiveDate: agreement?.effectiveDate ?? '',
      expiryDate: agreement?.expiryDate ?? '',
      linkedContent: agreement?.linkedContent ?? '',
      renewalRequirements: agreement?.renewalRequirements ?? '',
      notes: agreement?.notes ?? '',
      draftText: agreement?.draftText ?? from?.draftText ?? '',
      restricted: agreement?.restricted ?? SENSITIVE_TEMPLATE_KEYS.includes(templateKey),
      accessUids: [...new Set([...(agreement?.accessUids ?? []), this.myUid].filter(Boolean))],
    };
  }

  async ngOnInit(): Promise<void> {
    try {
      this.administrators.set(await this.service.listAdministrators());
    } catch {
      this.administrators.set([]);
    }
  }

  protected templatesOf(category: string): PartnershipTemplateSource[] {
    return PARTNERSHIP_TEMPLATES.filter((template) => template.category === category);
  }

  protected onTemplateChange(key: string): void {
    const template = PARTNERSHIP_TEMPLATES.find((candidate) => candidate.key === key);
    if (template) this.model.agreementType = template.title;
    if (!this.existing && SENSITIVE_TEMPLATE_KEYS.includes(key)) this.model.restricted = true;
  }

  protected onFile(event: Event): void {
    this.file = (event.target as HTMLInputElement).files?.[0] ?? null;
  }

  protected async save(): Promise<void> {
    const template = PARTNERSHIP_TEMPLATES.find((candidate) => candidate.key === this.model.templateKey);
    const input: PartnershipAgreementInput = {
      documentNumber: this.model.documentNumber.trim(),
      title: null,
      templateKey: template?.key ?? null,
      templateId: template?.id ?? null,
      templateVersion: template?.version ?? null,
      category: template?.category ?? null,
      agreementType: (template?.title ?? this.model.agreementType).trim(),
      counterpartyName: this.model.counterpartyName.trim(),
      counterpartyOrganization: textOrNull(this.model.counterpartyOrganization),
      counterpartyEmail: textOrNull(this.model.counterpartyEmail),
      application: this.model.application,
      project: textOrNull(this.model.project),
      signatureDate: textOrNull(this.model.signatureDate),
      effectiveDate: textOrNull(this.model.effectiveDate),
      expiryDate: textOrNull(this.model.expiryDate),
      status: this.model.status,
      linkedContent: textOrNull(this.model.linkedContent),
      renewalRequirements: textOrNull(this.model.renewalRequirements),
      notes: textOrNull(this.model.notes),
      draftText: textOrNull(this.model.draftText),
      restricted: this.model.restricted,
      accessUids: this.model.restricted ? this.model.accessUids : [],
    };

    if (!input.documentNumber || !input.counterpartyName || !input.agreementType) {
      this.toast.error('Fill in the document ID, the agreement type and the person or organization.');
      return;
    }

    this.saving.set(true);
    try {
      const id = await this.service.save(input, this.existing);
      if (this.file) await this.service.attachSignedFile(id, this.file);
      this.toast.success('Agreement saved.');
      this.dialogRef.close(true);
    } catch (error) {
      console.error(error);
      this.toast.error('Could not save the agreement. Check that you are still named on it, then try again.');
    } finally {
      this.saving.set(false);
    }
  }
}
