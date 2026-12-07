import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';

import { firstValueFrom } from 'rxjs';

import { HotToastService } from '@ngxpert/hot-toast';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';

import {
  ENGAGEMENT_TYPES,
  EngagementType,
  PARTNERSHIP_APPLICATIONS,
  PARTNERSHIP_CATEGORIES,
  PARTNERSHIP_TEMPLATES,
  applicationLabel,
} from './partnership-catalog';
import {
  PARTNERSHIP_AGREEMENT_STATUSES,
  PartnershipAgreement,
  daysUntilExpiry,
  needsRenewal,
  nextDocumentNumber,
} from './partnership-agreement.model';
import { PartnershipAgreementService } from './partnership-agreement.service';
import {
  COUNTERPARTY_LABELS,
  PartnershipGeneratorDialogComponent,
  PartnershipGeneratorDialogData,
  PartnershipGeneratorResult,
} from './partnership-generator-dialog.component';
import {
  PartnershipAgreementDialogComponent,
  PartnershipAgreementDialogData,
} from './partnership-agreement-dialog.component';

type View = 'engage' | 'templates' | 'agreements';

/**
 * Business Operations → Partnerships (Zebron's own business, /admin/business):
 * create an engagement from a template, browse the template library, and keep
 * the record of executed agreements.
 */
@Component({
  selector: 'app-partnerships-workspace',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    FormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTooltipModule,
    TranslatePipe,
  ],
  template: `
    <div class="space-y-5">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 class="text-lg font-semibold text-slate-900">{{ 'Partnerships & documents' | t }}</h2>
          <p class="text-sm text-slate-500">
            {{ 'Engage creators, interviewees, institutions, sponsors, contributors and technology partners the same professional way.' | t }}
          </p>
        </div>

        <mat-button-toggle-group [value]="view()" (change)="view.set($event.value)" [attr.aria-label]="'Partnerships sections' | t">
          <mat-button-toggle value="engage"><mat-icon class="mr-1">add_circle</mat-icon>{{ 'New engagement' | t }}</mat-button-toggle>
          <mat-button-toggle value="templates"><mat-icon class="mr-1">description</mat-icon>{{ 'Templates' | t }}</mat-button-toggle>
          <mat-button-toggle value="agreements">
            <mat-icon class="mr-1">inventory_2</mat-icon>{{ 'Agreements' | t }}
            @if (renewalCount()) { <span class="ml-1 rounded-full bg-amber-500 px-1.5 text-xs text-white">{{ renewalCount() }}</span> }
          </mat-button-toggle>
        </mat-button-toggle-group>
      </div>

      <p class="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="note">
        {{ 'Every template is a working draft for review by lawyers in the United States and Cameroon. Do not send a generated document for signature until its template is approved.' | t }}
      </p>

      <!-- ============ NEW ENGAGEMENT ============ -->
      @if (view() === 'engage') {
        <section [attr.aria-label]="'Create new engagement' | t">
          <h3 class="mb-3 text-base font-semibold text-slate-800">{{ 'Create new engagement' | t }}</h3>
          <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            @for (engagement of engagements; track engagement.key) {
              <button type="button" (click)="startEngagement(engagement)"
                      class="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-teal-600 hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">
                <mat-icon class="text-teal-700">{{ engagement.icon }}</mat-icon>
                <span>
                  <span class="block font-semibold text-slate-900">{{ engagement.title | t }}</span>
                  <span class="block text-sm text-slate-600">{{ engagement.description | t }}</span>
                </span>
              </button>
            }
          </div>
          <p class="mt-3 text-sm text-slate-500">
            {{ 'Any other document: open Templates and choose Use template.' | t }}
          </p>
        </section>
      }

      <!-- ============ TEMPLATES ============ -->
      @if (view() === 'templates') {
        <section [attr.aria-label]="'Template library' | t" class="space-y-5">
          <mat-form-field appearance="outline" class="w-full sm:max-w-sm zb-search" subscriptSizing="dynamic">
            <mat-label>{{ 'Search templates' | t }}</mat-label>
            <input matInput [ngModel]="templateSearch()" (ngModelChange)="templateSearch.set($event)" />
          </mat-form-field>

          @for (group of templateGroups(); track group.category.key) {
            <div>
              <h3 class="mb-2 flex items-center gap-2 text-base font-semibold text-slate-800">
                <mat-icon class="text-teal-700">{{ group.category.icon }}</mat-icon>{{ group.category.title | t }}
              </h3>
              <ul class="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                @for (template of group.templates; track template.key) {
                  <li class="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div class="min-w-0">
                      <p class="font-medium text-slate-900">{{ template.title }}</p>
                      <p class="text-sm text-slate-600">{{ template.usedFor }}</p>
                      <p class="text-xs text-slate-400">{{ template.id }} · {{ 'Version' | t }} {{ template.version }} · {{ template.status }}</p>
                    </div>
                    <button matButton="outlined" type="button" class="shrink-0" (click)="useTemplate(template.key)">
                      <mat-icon>edit_document</mat-icon>{{ 'Use template' | t }}
                    </button>
                  </li>
                }
              </ul>
            </div>
          } @empty {
            <p class="text-sm text-slate-500">{{ 'No template matches your search.' | t }}</p>
          }
        </section>
      }

      <!-- ============ AGREEMENTS ============ -->
      @if (view() === 'agreements') {
        <section [attr.aria-label]="'Executed agreements' | t" class="space-y-3">
          <div class="flex flex-col gap-3 md:flex-row md:items-center">
            <mat-form-field appearance="outline" class="w-full md:max-w-xs zb-search" subscriptSizing="dynamic">
              <mat-label>{{ 'Search agreements' | t }}</mat-label>
              <input matInput [ngModel]="agreementSearch()" (ngModelChange)="agreementSearch.set($event)" />
            </mat-form-field>
            <mat-form-field appearance="outline" class="w-full md:w-48 zb-field" subscriptSizing="dynamic">
              <mat-label>{{ 'Status' | t }}</mat-label>
              <mat-select [ngModel]="statusFilter()" (ngModelChange)="statusFilter.set($event)">
                <mat-option value="">{{ 'All' | t }}</mat-option>
                <mat-option value="renewal">{{ 'Renewal due (60 days)' | t }}</mat-option>
                @for (status of statuses; track status.key) {
                  <mat-option [value]="status.key">{{ status.label | t }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline" class="w-full md:w-48 zb-field" subscriptSizing="dynamic">
              <mat-label>{{ 'Application or project' | t }}</mat-label>
              <mat-select [ngModel]="applicationFilter()" (ngModelChange)="applicationFilter.set($event)">
                <mat-option value="">{{ 'All' | t }}</mat-option>
                @for (application of applications; track application.key) {
                  <mat-option [value]="application.key">{{ application.label | t }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <span class="flex-1"></span>
            <button matButton="filled" type="button" (click)="addAgreement()">
              <mat-icon>add</mat-icon>{{ 'Add agreement' | t }}
            </button>
          </div>

          @if (loading()) { <mat-progress-bar mode="indeterminate" /> }
          @if (loadError()) {
            <p class="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{{ loadError()! | t }}</p>
          }

          <ul class="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
            @for (agreement of filteredAgreements(); track agreement.id) {
              <li class="flex flex-col gap-2 p-3 lg:flex-row lg:items-center lg:justify-between">
                <div class="min-w-0">
                  <p class="flex flex-wrap items-center gap-2 font-medium text-slate-900">
                    @if (agreement.restricted) {
                      <mat-icon class="!h-4 !w-4 !text-base text-slate-500" [matTooltip]="'Restricted: only named people can see it' | t">lock</mat-icon>
                    }
                    {{ agreement.counterpartyName }}
                    @if (agreement.counterpartyOrganization) { <span class="text-slate-500">· {{ agreement.counterpartyOrganization }}</span> }
                    <span class="rounded-full px-2 py-0.5 text-xs" [class]="statusClass(agreement)">{{ statusLabel(agreement.status) | t }}</span>
                    @if (renewalDue(agreement)) {
                      <span class="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">{{ expiryText(agreement) }}</span>
                    }
                  </p>
                  <p class="text-sm text-slate-600">
                    {{ agreement.documentNumber }} · {{ agreement.agreementType }} · {{ appLabel(agreement.application) | t }}
                    @if (agreement.project) { · {{ agreement.project }} }
                  </p>
                  <p class="text-xs text-slate-500">
                    {{ 'Signed' | t }}: {{ agreement.signatureDate ? (agreement.signatureDate + 'T12:00:00' | date: 'mediumDate') : '—' }}
                    · {{ 'Effective' | t }}: {{ agreement.effectiveDate ? (agreement.effectiveDate + 'T12:00:00' | date: 'mediumDate') : '—' }}
                    · {{ 'Expires' | t }}: {{ agreement.expiryDate ? (agreement.expiryDate + 'T12:00:00' | date: 'mediumDate') : '—' }}
                  </p>
                </div>
                <div class="flex shrink-0 items-center gap-1">
                  @if (agreement.storagePath) {
                    <button matIconButton type="button" (click)="download(agreement)" [matTooltip]="'Download the signed file' | t" [attr.aria-label]="'Download the signed file' | t">
                      <mat-icon>download</mat-icon>
                    </button>
                  }
                  <button matIconButton type="button" (click)="editAgreement(agreement)" [matTooltip]="'Edit' | t" [attr.aria-label]="'Edit' | t">
                    <mat-icon>edit</mat-icon>
                  </button>
                  <button matIconButton type="button" (click)="deleteAgreement(agreement)" [matTooltip]="'Delete' | t" [attr.aria-label]="'Delete' | t">
                    <mat-icon>delete</mat-icon>
                  </button>
                </div>
              </li>
            } @empty {
              @if (!loading()) {
                <li class="p-4 text-sm text-slate-500">{{ 'No agreements yet. Create one from New engagement or Add agreement.' | t }}</li>
              }
            }
          </ul>
          <p class="text-xs text-slate-500">
            {{ 'Restricted agreements are listed only for the people named on them.' | t }}
          </p>
        </section>
      }
    </div>
  `,
})
export class PartnershipsWorkspaceComponent implements OnInit {
  private readonly dialog = inject(MatDialog);
  private readonly service = inject(PartnershipAgreementService);
  private readonly toast = inject(HotToastService);

  protected readonly engagements = ENGAGEMENT_TYPES;
  protected readonly applications = PARTNERSHIP_APPLICATIONS;
  protected readonly statuses = PARTNERSHIP_AGREEMENT_STATUSES;

  protected readonly view = signal<View>('engage');
  protected readonly templateSearch = signal('');
  protected readonly agreementSearch = signal('');
  protected readonly statusFilter = signal('');
  protected readonly applicationFilter = signal('');

  protected readonly agreements = signal<PartnershipAgreement[]>([]);
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);

  protected readonly templateGroups = computed(() => {
    const search = this.templateSearch().trim().toLowerCase();
    return PARTNERSHIP_CATEGORIES.map((category) => ({
      category,
      templates: PARTNERSHIP_TEMPLATES.filter(
        (template) =>
          template.category === category.key &&
          (!search || `${template.title} ${template.usedFor} ${template.id}`.toLowerCase().includes(search)),
      ),
    })).filter((group) => group.templates.length > 0);
  });

  protected readonly renewalCount = computed(() => this.agreements().filter((agreement) => needsRenewal(agreement)).length);

  protected readonly filteredAgreements = computed(() => {
    const search = this.agreementSearch().trim().toLowerCase();
    const status = this.statusFilter();
    const application = this.applicationFilter();
    return this.agreements().filter((agreement) => {
      if (status === 'renewal' ? !needsRenewal(agreement) : status && agreement.status !== status) return false;
      if (application && agreement.application !== application) return false;
      if (!search) return true;
      return [
        agreement.documentNumber, agreement.counterpartyName, agreement.counterpartyOrganization,
        agreement.agreementType, agreement.project, agreement.linkedContent,
      ].some((value) => value?.toLowerCase().includes(search));
    });
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  private async load(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);
    try {
      this.agreements.set(await this.service.list());
    } catch (error) {
      console.error(error);
      this.loadError.set('Could not load the agreements. Check your connection and that you are a platform administrator.');
    } finally {
      this.loading.set(false);
    }
  }

  protected appLabel(key: string): string {
    return applicationLabel(key);
  }

  protected statusLabel(status: string): string {
    return PARTNERSHIP_AGREEMENT_STATUSES.find((candidate) => candidate.key === status)?.label ?? status;
  }

  protected statusClass(agreement: PartnershipAgreement): string {
    switch (agreement.status) {
      case 'active':
      case 'signed':
        return 'bg-emerald-100 text-emerald-900';
      case 'sent':
        return 'bg-sky-100 text-sky-900';
      case 'expired':
      case 'terminated':
        return 'bg-red-100 text-red-900';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  }

  protected renewalDue(agreement: PartnershipAgreement): boolean {
    return needsRenewal(agreement);
  }

  protected expiryText(agreement: PartnershipAgreement): string {
    const days = daysUntilExpiry(agreement) ?? 0;
    return days < 0 ? `Expired ${-days} day(s) ago` : days === 0 ? 'Expires today' : `Expires in ${days} day(s)`;
  }

  protected startEngagement(engagement: EngagementType): void {
    this.openGenerator({ templateKey: engagement.templateKey, engagementKey: engagement.key });
  }

  protected useTemplate(templateKey: string): void {
    this.openGenerator({ templateKey });
  }

  private async openGenerator(data: PartnershipGeneratorDialogData): Promise<void> {
    const result = await firstValueFrom(
      this.dialog
        .open<PartnershipGeneratorDialogComponent, PartnershipGeneratorDialogData, PartnershipGeneratorResult>(
          PartnershipGeneratorDialogComponent,
          { data, width: '1100px', maxWidth: '96vw', autoFocus: 'first-tabbable' },
        )
        .afterClosed(),
    );
    if (!result) return;

    const name = COUNTERPARTY_LABELS.map((label) => result.values[label]?.trim()).find(Boolean) ?? '';
    const organization =
      ['Participant organization', 'Creator organization', 'Author organization']
        .map((label) => result.values[label]?.trim())
        .find(Boolean) ?? '';
    const applicationValue = result.values['Application or project'] ?? '';
    const application =
      PARTNERSHIP_APPLICATIONS.find((candidate) => candidate.label === applicationValue)?.key ?? 'platform';

    await this.openAgreementDialog({
      suggestedNumber: this.suggestedNumber(),
      fromTemplate: {
        template: result.template,
        draftText: result.draftText,
        counterpartyName: name,
        counterpartyOrganization: organization,
        application,
      },
    });
    this.view.set('agreements');
  }

  private suggestedNumber(): string {
    return nextDocumentNumber(
      this.agreements().map((agreement) => agreement.documentNumber),
      new Date().getFullYear(),
    );
  }

  protected addAgreement(): void {
    this.openAgreementDialog({ suggestedNumber: this.suggestedNumber() });
  }

  protected editAgreement(agreement: PartnershipAgreement): void {
    this.openAgreementDialog({ agreement, suggestedNumber: agreement.documentNumber });
  }

  private async openAgreementDialog(data: PartnershipAgreementDialogData): Promise<void> {
    const saved = await firstValueFrom(
      this.dialog
        .open(PartnershipAgreementDialogComponent, { data, width: '760px', maxWidth: '96vw' })
        .afterClosed(),
    );
    if (saved) await this.load();
  }

  protected async download(agreement: PartnershipAgreement): Promise<void> {
    try {
      const blob = await this.service.downloadSignedFile(agreement);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = agreement.fileName ?? `${agreement.documentNumber}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      console.error(error);
      this.toast.error('Could not download the signed file.');
    }
  }

  protected async deleteAgreement(agreement: PartnershipAgreement): Promise<void> {
    const confirmed = window.confirm(
      `Delete ${agreement.documentNumber} (${agreement.counterpartyName}) and its signed file? This can't be undone.`,
    );
    if (!confirmed) return;
    try {
      await this.service.delete(agreement);
      this.toast.success('Agreement deleted.');
      await this.load();
    } catch (error) {
      console.error(error);
      this.toast.error('Could not delete the agreement.');
    }
  }
}
