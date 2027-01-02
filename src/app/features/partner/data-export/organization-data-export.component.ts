import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';
import { httpsCallable } from 'firebase/functions';
import { getBlob, ref } from 'firebase/storage';
import { firebaseFunctions } from '../../../core/services/firebase-config';
import { firebaseStorage } from '../../../core/services/firebase-storage';
import { DATA_TEXTS, DataApplicationId } from './organization-data-texts';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocalDatePipe } from '../../../core/i18n/local-date.pipe';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/** What exportOrganizationData returns (functions/src/organization-data-export.ts). */
export interface OrganizationExport {
  exportId: string;
  path: string;
  fileName: string;
  size: number;
  documents: number;
  photosLeftOut?: number;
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
 * "Your data" on Organization Management (owners and administrators), once
 * for each application: exports the organization's Zebron POS or Assets &
 * Inventory data as a zip and downloads it;
 * owners can also ask for all of it to be deleted after 30 days, or cancel.
 * The function checks the role again; the zip in Storage can only be read
 * by the organization's owners and administrators (storage.rules).
 */
@Component({
  selector: 'app-organization-data-export',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LocalDatePipe, FormsModule, MatButtonModule, MatIconModule, TranslatePipe],
  template: `
    <div class="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
      <div class="min-w-0 text-sm text-gray-600">
        <p class="font-semibold text-gray-900">{{ texts().name | t }}</p>
        <p class="mt-1">{{ texts().contents | t }}</p>
        <p class="mt-2">{{ 'The file contains personal data (staff and customers): keep it safe. Each export is recorded in the audit log, and the file is deleted from Zebron after 7 days.' | t }}</p>
        @if (lastExport(); as done) {
          <p class="mt-2 text-emerald-700">
            {{ 'Ready: {records} records.' | t: { records: done.documents } }}
            <button type="button" class="ml-1 font-semibold underline" (click)="download(done)">{{ 'Download again' | t }}</button>
          </p>
          @if (done.photosLeftOut) {
            <p class="mt-1 text-amber-800">{{ '{count} photos did not fit in the file. Ask Zebron for them: the README file lists them.' | t: { count: done.photosLeftOut } }}</p>
          }
        }
      </div>
      <button
        mat-flat-button
        type="button"
        class="shrink-0"
        [disabled]="exporting()"
        (click)="exportData()"
      >
        <mat-icon>{{ exporting() ? 'sync' : 'download' }}</mat-icon>
        {{ exporting() ? ('Preparing the export...' | t) : (texts().exportButton | t) }}
      </button>
    </div>

    <!-- Deleting the data (functions/src/organization-data-deletion.ts) -->
    <div class="border-t border-gray-100 px-5 py-5 text-sm text-gray-600 sm:px-6">
      <p class="font-semibold text-gray-900">{{ texts().deleteTitle | t }}</p>
      @switch (deletion()?.status) {
        @case ('scheduled') {
          <div class="mt-2 rounded-lg border border-red-200 bg-red-50 p-3 text-red-900">
            <p>{{ texts().scheduled | t: { date: (deletion()!.deleteAfter | date: 'longDate') ?? '' } }}</p>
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
          <p class="mt-2 text-red-800">{{ texts().failed | t }}</p>
        }
        @case ('running') {
          <p class="mt-2 text-red-800">{{ texts().running | t }}</p>
        }
        @case ('deleted') {
          <p class="mt-2">{{ texts().deleted | t: { date: (deletion()!.deletedAt | date: 'longDate') ?? '', records: deletion()!.documentsDeleted ?? 0 } }}</p>
        }
      }
      @if (canRequest()) {
        <p class="mt-1">{{ texts().offer | t }}</p>
        <p class="mt-1">{{ texts().shared | t }}</p>
        @if (!confirming()) {
          <button mat-stroked-button type="button" class="mt-3 !border-red-300 !text-red-700" (click)="confirming.set(true)">
            <mat-icon>delete_forever</mat-icon>{{ texts().deleteButton | t }}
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
        <p class="mt-1">{{ texts().ownersOnly | t }}</p>
      }
    </div>
  `,
})
export class OrganizationDataExportComponent {
  readonly organizationId = input.required<string>();
  readonly organizationName = input<string>('');
  /** Whose data. */
  readonly application = input<DataApplicationId>('pos');
  protected readonly texts = computed(() => DATA_TEXTS[this.application()]);
  /** Owners (and platform administrators) may ask for deletion or cancel it. */
  readonly canDelete = input(false);

  /** The page loaded with a deletion planned, running or failed: the card must not stay closed on it. */
  readonly deletionPending = output<void>();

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
    void this.callDeletion({ organizationId, application: this.application(), action: 'status' })
      .then(() => {
        const status = this.deletion()?.status;
        if (status === 'scheduled' || status === 'running' || status === 'failed') this.deletionPending.emit();
      })
      .catch(() => this.deletion.set(null));
  });

  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  protected readonly exporting = signal(false);
  protected readonly lastExport = signal<OrganizationExport | null>(null);

  protected async exportData(): Promise<void> {
    if (this.exporting()) return;
    this.exporting.set(true);
    try {
      const result = await httpsCallable<{ organizationId: string; application: string }, OrganizationExport>(
        firebaseFunctions,
        'exportOrganizationData',
        { timeout: 540_000 },
      )({ organizationId: this.organizationId(), application: this.application() });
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
    await this.changeDeletion('request', this.texts().requested);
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
      await this.callDeletion({ organizationId: this.organizationId(), application: this.application(), action, confirmName: this.typedName() });
      this.toast.success(this.i18n.t(done));
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      this.toast.error(message || this.i18n.t('Something went wrong. Please try again.'));
    } finally {
      this.busy.set(false);
    }
  }

  private async callDeletion(data: { organizationId: string; application: DataApplicationId; action: string; confirmName?: string }): Promise<void> {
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
