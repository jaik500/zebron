import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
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

/** What posDataDeletion returns (functions/src/organization-data-deletion.ts). */
interface DeletionState {
  status: 'none' | 'scheduled' | 'running' | 'deleted' | 'cancelled' | 'failed';
  requestedAt: string | null;
  requestedByName: string;
  deleteAfter: string | null;
  cancelledAt: string | null;
  deletedAt: string | null;
  documentsDeleted: number | null;
}

/**
 * "Your data" on Organization Management (owners and administrators):
 * exports the organization's Zebron POS data as a zip and downloads it;
 * owners can also ask for all of it to be deleted after 30 days, or cancel.
 * The function checks the role again; the zip in Storage can only be read
 * by the organization's owners and administrators (storage.rules).
 */
@Component({
  selector: 'app-organization-data-export',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, FormsModule, MatButtonModule, MatIconModule, TranslatePipe],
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

    <!-- Deleting the POS data (functions/src/organization-data-deletion.ts) -->
    <div class="border-t border-gray-100 px-5 py-5 text-sm text-gray-600 sm:px-6">
      <p class="font-semibold text-gray-900">{{ 'Delete the POS data' | t }}</p>
      @switch (deletion()?.status) {
        @case ('scheduled') {
          <div class="mt-2 rounded-lg border border-red-200 bg-red-50 p-3 text-red-900">
            <p>{{ 'All Zebron POS data will be deleted on {date}. The POS is switched off until then. Export the data before that date if you need it.' | t: { date: (deletion()!.deleteAfter | date: 'longDate') ?? '' } }}</p>
            @if (deletion()!.requestedByName) {
              <p class="mt-1 text-xs">{{ 'Requested by {name}.' | t: { name: deletion()!.requestedByName } }}</p>
            }
            @if (canDelete()) {
              <button mat-stroked-button type="button" class="mt-3" [disabled]="busy()" (click)="cancelDeletion()">
                <mat-icon>undo</mat-icon>{{ 'Cancel the deletion' | t }}
              </button>
            }
          </div>
        }
        @case ('failed') {
          <p class="mt-2 text-red-800">{{ 'The deletion stopped part way and will be tried again tomorrow. The POS stays switched off.' | t }}</p>
        }
        @case ('running') {
          <p class="mt-2 text-red-800">{{ 'The POS data is being deleted.' | t }}</p>
        }
        @case ('deleted') {
          <p class="mt-2">{{ 'The POS data was deleted on {date} ({records} records).' | t: { date: (deletion()!.deletedAt | date: 'longDate') ?? '', records: deletion()!.documentsDeleted ?? 0 } }}</p>
        }
      }
      @if (canRequest()) {
        <p class="mt-1">{{ 'Owners can ask Zebron to delete all the POS data, for example when you stop using it. The POS is switched off at once; the data is kept 30 days so you can export it or change your mind, then deleted for good, with any exports Zebron still keeps.' | t }}</p>
        <p class="mt-1">{{ 'If your organization uses Zebron Assets & Inventory, its products and stock history stay, because both applications share them. Sales, refunds and tills are deleted.' | t }}</p>
        @if (!confirming()) {
          <button mat-stroked-button type="button" class="mt-3 !border-red-300 !text-red-700" (click)="confirming.set(true)">
            <mat-icon>delete_forever</mat-icon>{{ 'Delete the POS data…' | t }}
          </button>
        } @else {
          <label class="mt-3 block">
            <span class="block text-gray-900">{{ 'Type the organization name, {name}, to confirm.' | t: { name: organizationName() } }}</span>
            <input class="mt-1 w-full max-w-md rounded-md border border-gray-300 px-3 py-2" [ngModel]="typedName()" (ngModelChange)="typedName.set($event)" [ngModelOptions]="{ standalone: true }" autocomplete="off" />
          </label>
          <div class="mt-3 flex flex-wrap gap-2">
            <button mat-flat-button type="button" [class]="busy() || !nameMatches() ? '!bg-gray-200 !text-gray-500' : '!bg-red-700 !text-white'" [disabled]="busy() || !nameMatches()" (click)="requestDeletion()">
              <mat-icon>delete_forever</mat-icon>{{ 'Delete in 30 days' | t }}
            </button>
            <button mat-button type="button" (click)="confirming.set(false); typedName.set('')">{{ 'Cancel' | t }}</button>
          </div>
        }
      } @else if (!canDelete() && !deletion()) {
        <p class="mt-1">{{ 'Only organization owners can ask for the POS data to be deleted.' | t }}</p>
      }
    </div>
  `,
})
export class OrganizationDataExportComponent {
  readonly organizationId = input.required<string>();
  readonly organizationName = input<string>('');
  /** Owners (and platform administrators) may ask for deletion or cancel it. */
  readonly canDelete = input(false);

  protected readonly deletion = signal<DeletionState | null>(null);
  protected readonly confirming = signal(false);
  protected readonly typedName = signal('');
  protected readonly busy = signal(false);
  protected readonly canRequest = computed(() => {
    const status = this.deletion()?.status;
    return this.canDelete() && status !== 'scheduled' && status !== 'running' && status !== 'failed';
  });
  /** Same rule as confirmsOrganizationName in the function. */
  protected readonly nameMatches = computed(() => {
    const clean = (value: string) => value.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('fr');
    return clean(this.organizationName()).length > 0 && clean(this.typedName()) === clean(this.organizationName());
  });

  private readonly loadDeletion = effect(() => {
    const organizationId = this.organizationId();
    void this.callDeletion({ organizationId, action: 'status' }).catch(() => this.deletion.set(null));
  });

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

  protected async requestDeletion(): Promise<void> {
    await this.changeDeletion('request', 'The POS is switched off. Its data will be deleted in 30 days.');
    this.confirming.set(false);
    this.typedName.set('');
  }

  protected async cancelDeletion(): Promise<void> {
    await this.changeDeletion('cancel', 'The deletion is cancelled.');
  }

  private async changeDeletion(action: 'request' | 'cancel', done: string): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await this.callDeletion({ organizationId: this.organizationId(), action, confirmName: this.typedName() });
      this.toast.success(this.i18n.t(done));
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      this.toast.error(message || this.i18n.t('Something went wrong. Please try again.'));
    } finally {
      this.busy.set(false);
    }
  }

  private async callDeletion(data: { organizationId: string; action: string; confirmName?: string }): Promise<void> {
    const result = await httpsCallable<typeof data, DeletionState>(firebaseFunctions, 'posDataDeletion')(data);
    this.deletion.set(result.data.status === 'none' ? null : result.data);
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
