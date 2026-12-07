import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';

import { HotToastService } from '@ngxpert/hot-toast';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';

import {
  ENGAGEMENT_TYPES,
  EngagementType,
  PARTNERSHIP_APPLICATIONS,
  choiceQuestion,
  choiceValueLabel,
  findTemplate,
} from './partnership-catalog';
import {
  PartnershipTemplateSource,
  applyChoices,
  generateDraft,
  templateChoices,
  templatePlaceholders,
} from './partnership-template.engine';

export interface PartnershipGeneratorDialogData {
  templateKey: string;
  /** A guided start (Create new engagement), if the dialog was opened from one. */
  engagementKey?: string;
}

/** What the dialog returns when the person chooses "Save as agreement record". */
export interface PartnershipGeneratorResult {
  template: PartnershipTemplateSource;
  draftText: string;
  values: Record<string, string>;
}

/** Placeholders that name the other party, in order of preference. */
export const COUNTERPARTY_LABELS = [
  'Participant name', 'Creator name', 'Partner organization', 'Sponsor name', 'Advertiser name',
  'Contributor name', 'Author name', 'Photographer name', 'Volunteer name', 'Submitter name',
  'Rights holder name', 'Brand owner name', 'Provider name', 'Processor name', 'Other party name',
  'Person name', 'Partner name',
];

@Component({
  selector: 'app-partnership-generator-dialog',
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
    MatTooltipModule,
    TranslatePipe,
  ],
  template: `
    <h2 mat-dialog-title class="!text-lg">
      {{ engagement() ? (('New engagement' | t) + ': ' + (engagement()!.title | t)) : (template().title) }}
    </h2>

    <mat-dialog-content class="!max-h-[75vh]">
      <p class="mb-3 text-sm text-slate-600">
        <span class="font-mono text-xs">{{ template().id }}</span> · {{ template().title }} ·
        {{ 'Version' | t }} {{ template().version }} ({{ template().status }})
      </p>

      @if (template().status !== 'Approved') {
        <p class="mb-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="note">
          <mat-icon class="!h-4 !w-4 align-middle !text-base">gavel</mat-icon>
          {{ 'This template is a working draft for the lawyers\\' review (United States and Cameroon). Do not send the result for signature until the template is approved.' | t }}
        </p>
      }

      @if (relatedTemplates().length) {
        <div class="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <span class="text-slate-600">{{ 'Same answers, other document:' | t }}</span>
          @for (related of relatedTemplates(); track related.key) {
            <button matButton="outlined" type="button" class="!h-8" (click)="switchTemplate(related.key)"
                    [class.!bg-teal-50]="related.key === template().key">
              {{ related.title }}
            </button>
          }
        </div>
      }

      <div class="grid gap-6 lg:grid-cols-2">
        <!-- Questions -->
        <form class="space-y-1" (submit)="$event.preventDefault()">
          @for (choice of choices(); track choice.key) {
            <mat-form-field appearance="outline" class="w-full zb-field">
              <mat-label>{{ questionFor(choice.key) | t }}</mat-label>
              <mat-select [ngModel]="choiceValue(choice.key)" (ngModelChange)="setChoice(choice.key, $event)" [name]="'choice-' + choice.key">
                <mat-option value="">{{ 'Not decided yet (keep every option)' | t }}</mat-option>
                @for (value of choice.values; track value) {
                  <mat-option [value]="value">{{ valueLabel(choice.key, value) | t }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          }

          @for (label of primaryFields(); track label) {
            <mat-form-field appearance="outline" class="w-full zb-field">
              <mat-label>{{ label }}</mat-label>
              @if (label === 'Application or project') {
                <mat-select [ngModel]="valueOf(label)" (ngModelChange)="setValue(label, $event)" [name]="'field-' + label">
                  @for (application of applications; track application.key) {
                    <mat-option [value]="application.label">{{ application.label | t }}</mat-option>
                  }
                </mat-select>
              } @else {
                <input matInput [ngModel]="valueOf(label)" (ngModelChange)="setValue(label, $event)" [name]="'field-' + label" />
              }
            </mat-form-field>
          }

          @if (otherFields().length) {
            <button matButton type="button" (click)="showOther.set(!showOther())" [attr.aria-expanded]="showOther()">
              <mat-icon>{{ showOther() ? 'expand_less' : 'expand_more' }}</mat-icon>
              {{ 'More details' | t }} ({{ otherFields().length }})
            </button>
            @if (showOther()) {
              <p class="mb-2 text-xs text-slate-500">{{ 'Anything left empty stays in [brackets] in the draft.' | t }}</p>
              @for (label of otherFields(); track label) {
                <mat-form-field appearance="outline" class="w-full zb-field">
                  <mat-label>{{ label }}</mat-label>
                  <input matInput [ngModel]="valueOf(label)" (ngModelChange)="setValue(label, $event)" [name]="'other-' + label" />
                </mat-form-field>
              }
            }
          }
        </form>

        <!-- Draft -->
        <section [attr.aria-label]="'Draft' | t">
          <div class="mb-2 flex items-center justify-between">
            <h3 class="text-sm font-semibold text-slate-800">{{ 'Draft' | t }}</h3>
            <span class="text-xs text-slate-500">
              {{ '{0} item(s) still in [brackets]' | t: [draft().missing.length] }}
            </span>
          </div>
          <pre class="max-h-[60vh] overflow-auto whitespace-pre-wrap rounded-md border border-slate-200 bg-white p-3 font-sans text-[13px] leading-relaxed text-slate-800">{{ draft().text }}</pre>
        </section>
      </div>

      <p class="mt-4 text-xs text-slate-500">
        {{ 'Electronic signatures and signature tracking are planned for a later phase. For now, send the approved document, then attach the signed file to the agreement record.' | t }}
      </p>
    </mat-dialog-content>

    <mat-dialog-actions align="end" class="flex-wrap gap-2">
      <button matButton type="button" (click)="copy()"><mat-icon>content_copy</mat-icon>{{ 'Copy' | t }}</button>
      <button matButton type="button" (click)="downloadMarkdown()"><mat-icon>download</mat-icon>{{ 'Download (.md)' | t }}</button>
      <button matButton type="button" (click)="downloadPdf()"><mat-icon>picture_as_pdf</mat-icon>{{ 'Download PDF' | t }}</button>
      <button matButton="outlined" type="button" mat-dialog-close>{{ 'Close' | t }}</button>
      <button matButton="filled" type="button" (click)="saveAsRecord()">
        <mat-icon>save</mat-icon>{{ 'Save as agreement record' | t }}
      </button>
    </mat-dialog-actions>
  `,
})
export class PartnershipGeneratorDialogComponent {
  private readonly data = inject<PartnershipGeneratorDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<PartnershipGeneratorDialogComponent, PartnershipGeneratorResult>);
  private readonly toast = inject(HotToastService);

  protected readonly applications = PARTNERSHIP_APPLICATIONS;

  protected readonly engagement = signal<EngagementType | undefined>(
    ENGAGEMENT_TYPES.find((type) => type.key === this.data.engagementKey),
  );

  protected readonly template = signal<PartnershipTemplateSource>(findTemplate(this.data.templateKey)!);

  /** Answers are kept by placeholder label, so they carry over to related templates. */
  protected readonly values = signal<Record<string, string>>({});
  protected readonly choiceValues = signal<Record<string, string>>({});
  protected readonly showOther = signal(false);

  private readonly today = new Date().toISOString().slice(0, 10);

  protected readonly choices = computed(() => templateChoices(this.template().body));

  /** Placeholders after the choices are applied (fields inside removed options are not asked). */
  private readonly placeholders = computed(() =>
    templatePlaceholders(applyChoices(this.template().body, this.choiceValues())),
  );

  protected readonly primaryFields = computed(() => {
    const present = this.placeholders();
    const wanted = this.engagement()?.questions ?? present.slice(0, 8);
    return wanted.filter((label) => present.includes(label));
  });

  protected readonly otherFields = computed(() => {
    const primary = this.primaryFields();
    return this.placeholders().filter((label) => !primary.includes(label));
  });

  protected readonly draft = computed(() =>
    generateDraft(this.template(), this.choiceValues(), this.values(), this.today),
  );

  protected readonly relatedTemplates = computed(() => {
    const engagement = this.engagement();
    if (!engagement) return [];
    return [engagement.templateKey, ...engagement.related]
      .map((key) => findTemplate(key))
      .filter((template): template is PartnershipTemplateSource => !!template);
  });

  protected questionFor(key: string): string {
    return choiceQuestion(key);
  }

  protected valueLabel(key: string, value: string): string {
    return choiceValueLabel(key, value);
  }

  protected valueOf(label: string): string {
    return this.values()[label] ?? '';
  }

  protected choiceValue(key: string): string {
    return this.choiceValues()[key] ?? '';
  }

  protected setValue(label: string, value: string): void {
    this.values.update((current) => ({ ...current, [label]: value }));
  }

  protected setChoice(key: string, value: string): void {
    this.choiceValues.update((current) => ({ ...current, [key]: value }));
  }

  protected switchTemplate(key: string): void {
    const next = findTemplate(key);
    if (next) this.template.set(next);
  }

  private fileBase(): string {
    const party = COUNTERPARTY_LABELS.map((label) => this.values()[label]?.trim()).find(Boolean) ?? 'draft';
    return `${this.template().id}-${party}`.replace(/[^\w\-]+/g, '-').replace(/-+/g, '-').slice(0, 100);
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.draft().text);
      this.toast.success('Draft copied.');
    } catch {
      this.toast.error('Could not copy. Select the text and copy it instead.');
    }
  }

  protected downloadMarkdown(): void {
    const blob = new Blob([this.draft().text], { type: 'text/markdown;charset=utf-8' });
    this.saveBlob(blob, `${this.fileBase()}.md`);
  }

  protected async downloadPdf(): Promise<void> {
    const { jsPDF } = await import('jspdf');
    const pdf = new jsPDF({ unit: 'pt', format: 'letter' });
    const margin = 54;
    const width = pdf.internal.pageSize.getWidth() - margin * 2;
    const bottom = pdf.internal.pageSize.getHeight() - margin;
    let y = margin;

    // Plain text: markdown markers are removed, headings are bold.
    for (const raw of this.draft().text.split('\n')) {
      const heading = /^#{1,3}\s+/.test(raw);
      const line = raw
        .replace(/^#{1,3}\s+/, '')
        .replace(/^>\s?/, '')
        .replace(/\*\*(.*?)\*\*/g, '$1')
        .replace(/\*(\[Option:[^\]]*\])\*/g, '$1')
        .replace(/^\|\s*-{3}.*$/, '');
      pdf.setFont('helvetica', heading ? 'bold' : 'normal');
      pdf.setFontSize(heading ? 12 : 10);
      const wrapped: string[] = line.trim() ? pdf.splitTextToSize(line, width) : [''];
      for (const part of wrapped) {
        if (y > bottom) {
          pdf.addPage();
          y = margin;
        }
        pdf.text(part, margin, y);
        y += heading ? 16 : 13;
      }
    }
    pdf.save(`${this.fileBase()}.pdf`);
  }

  private saveBlob(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  protected saveAsRecord(): void {
    this.dialogRef.close({ template: this.template(), draftText: this.draft().text, values: this.values() });
  }
}
