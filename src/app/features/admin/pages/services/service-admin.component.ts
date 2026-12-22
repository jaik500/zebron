import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { ConfirmationService } from '../../../../core/services/confirmation.service';
import { ServiceListing, categoryOf, reportReasonLabel } from '../../../services/service-listing.model';
import { ServiceListingService, ServiceReport } from '../../../services/service-listing.service';

/**
 * Admin → Services (/admin/services, platform administrators): services
 * members reported, and those Zebron hid. Restore, Hide, Dismiss reports or
 * Delete, through the callable moderateServiceListing.
 */
@Component({
  selector: 'app-service-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, MatButtonModule, MatIconModule],
  template: `
    <div class="min-h-screen bg-gray-50 pt-16">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]">
        <div class="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 min-h-8 py-1">
          <div>
            <h1 class="sr-only">Services</h1>
            <p class="truncate text-[13px] font-medium text-white">Reported and hidden services in the marketplace. Hidden services are not shown to buyers.</p>
          </div>
          <a mat-stroked-button class="zb-back-nav !border-white/40 !text-white" routerLink="/admin">
            <mat-icon>arrow_back</mat-icon>
            Admin
          </a>
        </div>
      </header>

      <main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        @if (loading()) {
          <p class="text-sm text-gray-500">Loading…</p>
        } @else if (!listings().length) {
          <p class="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500" data-testid="services-admin-empty">No reported or hidden services.</p>
        } @else {
          <ul class="space-y-3" data-testid="services-admin-list">
            @for (listing of listings(); track listing.id) {
              <li class="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div class="min-w-0">
                    <a [routerLink]="['/services', listing.id]" class="font-semibold text-[#032D42] hover:underline">{{ listing.title }}</a>
                    <p class="text-sm text-gray-500">
                      {{ categoryOf(listing.category).label }} · {{ listing.sellerName }}
                      @if (listing.sellerUnder18) { · <span class="font-semibold text-red-700">seller under 18</span> }
                    </p>
                    <p class="mt-1 text-sm">
                      <span class="rounded-full px-2 py-0.5 text-xs font-semibold" [class]="listing.status === 'hidden' ? 'bg-red-50 text-red-800' : 'bg-gray-100 text-gray-700'">{{ listing.status }}</span>
                      <span class="ml-2 text-gray-600">{{ listing.reportCount }} open report{{ listing.reportCount === 1 ? '' : 's' }}</span>
                    </p>
                  </div>
                  <div class="flex flex-wrap gap-2">
                    <button mat-stroked-button type="button" [disabled]="busy()" (click)="toggleReports(listing.id)">{{ open() === listing.id ? 'Hide reports' : 'Reports' }}</button>
                    @if (listing.status === 'hidden') {
                      <button mat-flat-button type="button" [disabled]="busy()" (click)="act(listing, 'restore')">Restore</button>
                    } @else {
                      <button mat-flat-button type="button" [disabled]="busy()" (click)="act(listing, 'hide')">Hide</button>
                      @if (listing.reportCount) {
                        <button mat-stroked-button type="button" [disabled]="busy()" (click)="act(listing, 'dismiss')">Dismiss reports</button>
                      }
                    }
                    <button mat-stroked-button type="button" class="!text-red-700" [disabled]="busy()" (click)="act(listing, 'delete')">Delete</button>
                  </div>
                </div>
                @if (open() === listing.id) {
                  <ul class="mt-3 space-y-2 border-t border-gray-100 pt-3 text-sm">
                    @for (report of reports(); track report.id) {
                      <li>
                        <span class="font-semibold">{{ reasonLabel(report.reason) }}</span>
                        <span class="text-gray-500"> · {{ report.createdAt | date: 'medium' }}</span>
                        @if (report.details) { <p class="whitespace-pre-line text-gray-700">{{ report.details }}</p> }
                      </li>
                    } @empty {
                      <li class="text-gray-500">No open reports.</li>
                    }
                  </ul>
                }
              </li>
            }
          </ul>
        }
      </main>
    </div>
  `,
})
export class ServiceAdminComponent {
  private readonly service = inject(ServiceListingService);
  private readonly toast = inject(HotToastService);
  private readonly confirmation = inject(ConfirmationService);

  protected readonly categoryOf = categoryOf;
  protected readonly reasonLabel = reportReasonLabel;
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly listings = signal<ServiceListing[]>([]);
  protected readonly open = signal('');
  protected readonly reports = signal<ServiceReport[]>([]);

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      this.listings.set(await this.service.forReview());
    } catch (error) {
      console.error('[Admin services] Load failed:', error);
      this.toast.error('The services could not be loaded.');
    } finally {
      this.loading.set(false);
    }
  }

  protected async toggleReports(id: string): Promise<void> {
    if (this.open() === id) {
      this.open.set('');
      return;
    }
    this.reports.set([]);
    this.open.set(id);
    this.reports.set(await this.service.reports(id).catch(() => []));
  }

  protected async act(listing: ServiceListing, action: 'hide' | 'restore' | 'dismiss' | 'delete'): Promise<void> {
    if (action === 'delete') {
      const ok = await this.confirmation.confirm({
        title: 'Delete this service?',
        message: `"${listing.title}" will be deleted for good and its reports closed. The seller is not told.`,
        confirmText: 'Delete',
        destructive: true,
      });
      if (!ok) return;
    }
    this.busy.set(true);
    try {
      await this.service.moderate(listing.id, action);
      this.toast.success({ hide: 'Service hidden.', restore: 'Service restored.', dismiss: 'Reports dismissed.', delete: 'Service deleted.' }[action]);
      if (this.open() === listing.id) this.open.set('');
      await this.load();
    } catch (error) {
      this.toast.error((error instanceof Error && error.message) || 'That did not work. Please try again.');
    } finally {
      this.busy.set(false);
    }
  }
}
