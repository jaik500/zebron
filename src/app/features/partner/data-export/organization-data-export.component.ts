import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';
import { httpsCallable } from 'firebase/functions';
import { getBlob, ref } from 'firebase/storage';
import { firebaseFunctions, firebaseStorage } from '../../../core/services/firebase-config';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/** What exportOrganizationData returns (functions/src/organization-data-export.ts). */
export interface OrganizationExport {
  exportId: string;
  path: string;
  fileName: string;
  size: number;
  documents: number;
  expiresAt: string;
}

/**
 * "Your data" on Organization Management (owners and administrators):
 * exports the organization's Zebron POS data as a zip and downloads it.
 * The function checks the role again; the zip in Storage can only be read
 * by the organization's owners and administrators (storage.rules).
 */
@Component({
  selector: 'app-organization-data-export',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, TranslatePipe],
  template: `
    <div class="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
      <div class="min-w-0 text-sm text-gray-600">
        <p class="font-semibold text-gray-900">{{ 'Zebron POS' | t }}</p>
        <p class="mt-1">{{ 'All your POS records (stores, products, sales, stock movements, day closes and till events) in a zip file: one JSON file with everything, and one CSV file per kind of record for a spreadsheet.' | t }}</p>
        <p class="mt-2">{{ 'The file contains personal data (staff and customers): keep it safe. Each export is recorded in the audit log, and the file is deleted from Zebron after 7 days.' | t }}</p>
        @if (lastExport(); as done) {
          <p class="mt-2 text-emerald-700">
            {{ 'Ready: {records} records.' | t: { records: done.documents } }}
            <button type="button" class="ml-1 font-semibold underline" (click)="download(done)">{{ 'Download again' | t }}</button>
          </p>
        }
      </div>
      <button
        mat-flat-button
        type="button"
        class="shrink-0"
        [disabled]="exporting()"
        (click)="exportPos()"
      >
        <mat-icon>{{ exporting() ? 'sync' : 'download' }}</mat-icon>
        {{ exporting() ? ('Preparing the export...' | t) : ('Export POS data' | t) }}
      </button>
    </div>
  `,
})
export class OrganizationDataExportComponent {
  readonly organizationId = input.required<string>();

  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  protected readonly exporting = signal(false);
  protected readonly lastExport = signal<OrganizationExport | null>(null);

  protected async exportPos(): Promise<void> {
    if (this.exporting()) return;
    this.exporting.set(true);
    try {
      const result = await httpsCallable<{ organizationId: string; application: string }, OrganizationExport>(
        firebaseFunctions,
        'exportOrganizationData',
        { timeout: 540_000 },
      )({ organizationId: this.organizationId(), application: 'pos' });
      this.lastExport.set(result.data);
      await this.download(result.data);
      this.toast.success(this.i18n.t('Ready: {records} records.', { records: result.data.documents }));
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      this.toast.error(message || this.i18n.t('We could not prepare the export. Please try again.'));
    } finally {
      this.exporting.set(false);
    }
  }

  protected async download(done: OrganizationExport): Promise<void> {
    const blob = await getBlob(ref(firebaseStorage, done.path));
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = done.fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}
