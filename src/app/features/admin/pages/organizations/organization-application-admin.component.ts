import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { AdminViewToolbarComponent, adminViewState } from '../../shared/admin-view';

import {
  OrganizationApplicationRequest,
  OrganizationApplicationRequestStatus,
} from '../../../../core/models/organization-application-request.model';

import { OrganizationApplicationRequestService } from '../../../../core/services/organization-application-request.service';
import { AuthService } from '../../../../core/services/auth.service';
import { OrganizationProvisioningService } from '../../../../core/services/organization-provisioning.service';
import { Timestamp } from 'firebase/firestore';
import { readPackageWish, readWantedApplications } from '../../../../core/pricing/package-wish';
import { pricedApplicationName } from '../../../../core/pricing/pricing-core';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
@Component({
  selector: 'app-organization-application-admin',
  standalone: true,
  imports: [AdminViewToolbarComponent, CommonModule, DatePipe, MatFormFieldModule, MatInputModule],
  template: `
    <main class="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8 mt-10">
      <div class="mx-auto max-w-7xl">
        <!-- Header -->
        <div class="mb-8">
          <p class="text-sm font-medium text-slate-500">Administration</p>

          <div class="mt-1 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 class="text-3xl font-bold text-slate-900">Organization Applications</h1>

              <p class="mt-2 text-slate-600">Review and manage organization onboarding requests.</p>
            </div>

            <button
              type="button"
              (click)="loadApplications()"
              [disabled]="loading()"
              class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {{ loading() ? 'Refreshing...' : 'Refresh' }}
            </button>
          </div>
        </div>

        <!-- Error -->
        @if (errorMessage()) {
          <div class="mb-6 rounded-xl border border-red-200 bg-red-50 p-5">
            <p class="text-sm text-red-800">
              {{ errorMessage() }}
            </p>
          </div>
        }

        @if (recoveryMessage()) {
          <div class="mb-6 rounded-xl border border-green-200 bg-green-50 p-5">
            <p class="text-sm font-medium text-green-800">
              {{ recoveryMessage() }}
            </p>
          </div>
        }

        <!-- Filters -->
        <section class="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div class="mb-3">
            <app-admin-view-toolbar
              [state]="viewState"
              [allowSplit]="false"
              placeholder="Search by organization, applicant or email"
              [shown]="filteredApplications().length"
              [total]="applications().length"
            />
          </div>
          <div class="flex flex-wrap gap-2">
            @for (filter of filters; track filter.status) {
              <button
                type="button"
                (click)="selectFilter(filter.status)"
                class="rounded-lg px-4 py-2 text-sm font-medium transition"
                [class.bg-slate-900]="selectedFilter() === filter.status"
                [class.text-white]="selectedFilter() === filter.status"
                [class.bg-slate-100]="selectedFilter() !== filter.status"
                [class.text-slate-700]="selectedFilter() !== filter.status"
              >
                {{ filter.label }}

                @if (filter.status !== 'all') {
                  <span class="ml-1 text-xs opacity-70">
                    {{ filterCount(filter.status) }}
                  </span>
                }
              </button>
            }
          </div>
        </section>

        <!-- Loading -->
        @if (loading()) {
          <section class="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <p class="text-slate-600">Loading organization applications...</p>
          </section>
        }

        <!-- Empty -->
        @if (!loading() && filteredApplications().length === 0) {
          <section class="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <div class="mx-auto max-w-md">
              <h2 class="text-lg font-semibold text-slate-900">No applications found</h2>

              <p class="mt-2 text-sm text-slate-500">
                There are no organization applications matching the selected status.
              </p>
            </div>
          </section>
        }

        <!-- Application cards (display preference) -->
        @if (!loading() && filteredApplications().length > 0 && viewState.layout() === 'cards') {
          <section class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            @for (application of filteredApplications(); track application.id) {
              <article class="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <p class="truncate font-semibold text-slate-900">{{ application.organizationName }}</p>
                    @if (application.organizationType) {
                      <p class="mt-0.5 text-xs text-slate-500">{{ application.organizationType }}</p>
                    }
                  </div>
                  <span [class]="'inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ' + statusClass(application.status)">
                    {{ statusLabel(application.status) }}
                  </span>
                </div>
                <p class="mt-3 text-sm font-medium text-slate-900">{{ application.contactName }}</p>
                <p class="text-sm text-slate-500">{{ application.contactEmail }}</p>
                <div class="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <span class="text-xs text-slate-500">
                    @if (application.submittedAt) {
                      {{ formatTimestamp(application.submittedAt) | date: 'mediumDate' }}
                    } @else {
                      Not submitted
                    }
                  </span>
                  <button
                    type="button"
                    (click)="selectApplication(application)"
                    class="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    Review
                  </button>
                </div>
              </article>
            }
          </section>
        }

        <!-- Application list -->
        @if (!loading() && filteredApplications().length > 0 && viewState.layout() !== 'cards') {
          <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div class="overflow-x-auto">
              <table class="min-w-full divide-y divide-slate-200">
                <thead class="bg-slate-50">
                  <tr>
                    <th
                      class="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      Organization
                    </th>

                    <th
                      class="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      Applicant
                    </th>

                    <th
                      class="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      Status
                    </th>

                    <th
                      class="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      Submitted
                    </th>

                    <th
                      class="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody class="divide-y divide-slate-200">
                  @for (application of filteredApplications(); track application.id) {
                    <tr class="hover:bg-slate-50">
                      <!-- Organization -->
                      <td class="px-6 py-5">
                        <div>
                          <p class="font-semibold text-slate-900">
                            {{ application.organizationName }}
                          </p>

                          @if (application.organizationType) {
                            <p class="mt-1 text-xs text-slate-500">
                              {{ application.organizationType }}
                            </p>
                          }
                        </div>
                      </td>

                      <!-- Applicant -->
                      <td class="px-6 py-5">
                        <p class="text-sm font-medium text-slate-900">
                          {{ application.contactName }}
                        </p>

                        <p class="mt-1 text-sm text-slate-500">
                          {{ application.contactEmail }}
                        </p>
                      </td>

                      <!-- Status -->
                      <td class="px-6 py-5">
                        <span
                          class="inline-flex rounded-full px-3 py-1 text-xs font-semibold"
                          [class.bg-blue-100]="application.status === 'submitted'"
                          [class.text-blue-800]="application.status === 'submitted'"
                          [class.bg-amber-100]="
                            application.status === 'under_review' ||
                            application.status === 'provisioning'
                          "
                          [class.text-amber-800]="
                            application.status === 'under_review' ||
                            application.status === 'provisioning'
                          "
                          [class.bg-green-100]="
                            application.status === 'approved' || application.status === 'active'
                          "
                          [class.text-green-800]="
                            application.status === 'approved' || application.status === 'active'
                          "
                          [class.bg-teal-100]="application.status === 'onboarding'"
                          [class.text-teal-800]="application.status === 'onboarding'"
                          [class.bg-red-100]="application.status === 'rejected'"
                          [class.text-red-800]="application.status === 'rejected'"
                          [class.bg-slate-100]="
                            application.status === 'draft' || application.status === 'cancelled'
                          "
                          [class.text-slate-700]="
                            application.status === 'draft' || application.status === 'cancelled'
                          "
                        >
                          {{ statusLabel(application.status) }}
                        </span>
                      </td>

                      <!-- Submitted -->
                      <td class="px-6 py-5 text-sm text-slate-600">
                        @if (application.submittedAt) {
                          {{ formatTimestamp(application.submittedAt) | date: 'medium' }}
                        } @else {
                          —
                        }
                      </td>

                      <!-- Action -->
                      <td class="px-6 py-5 text-right">
                        <button
                          type="button"
                          (click)="selectApplication(application)"
                          class="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        }

        <!-- Detail panel -->
        @if (selectedApplication()) {
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Application details"
            class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-2 sm:p-3"
            (click)="closeApplication()"
          >
            <section
              class="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
              (click)="$event.stopPropagation()"
            >
              <!-- Fixed detail header -->
              <header
                class="sticky top-0 z-20 flex shrink-0 items-start justify-between gap-3 border-b border-teal-200 px-4 py-2 sm:px-5"
                style="background-color: #007979;"
              >
                <div class="min-w-0">
                  <p class="text-sm font-medium text-white/80">Organization Application</p>

                  <h2 class="mt-1 text-2xl font-bold text-slate-950">
                    {{ selectedApplication()!.organizationName }}
                  </h2>

                  <p class="mt-1 break-all font-mono text-xs text-white/80">
                    {{ selectedApplication()!.id }}
                  </p>
                </div>

                <button
                  type="button"
                  (click)="closeApplication()"
                  class="shrink-0 rounded-lg p-3 text-white transition hover:bg-black/10 hover:text-white cursor-pointer"
                  aria-label="Close application"
                >
                  ✕
                </button>
              </header>

              <div class="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-5 sm:px-5">
                <!-- Organization -->
                <section>
                  <h3 class="text-lg font-semibold text-slate-900">Organization Information</h3>

                  <div class="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Organization Name
                      </p>

                      <p class="mt-1 text-sm text-slate-900">
                        {{ selectedApplication()!.organizationName }}
                      </p>
                    </div>

                    @if (selectedApplication()!.organizationSlug) {
                      <div>
                        <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Organization Slug
                        </p>

                        <p class="mt-1 font-mono text-sm text-slate-900">
                          {{ selectedApplication()!.organizationSlug }}
                        </p>
                      </div>
                    }

                    @if (selectedApplication()!.organizationType) {
                      <div>
                        <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Organization Type
                        </p>

                        <p class="mt-1 text-sm text-slate-900">
                          {{ selectedApplication()!.organizationType }}
                        </p>
                      </div>
                    }

                    @if (selectedApplication()!.companyNumber) {
                      <div>
                        <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Company Number
                        </p>

                        <p class="mt-1 text-sm text-slate-900">
                          {{ selectedApplication()!.companyNumber }}
                        </p>
                      </div>
                    }

                    @if (selectedApplication()!.website) {
                      <div>
                        <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Website
                        </p>

                        <p class="mt-1 break-all text-sm text-slate-900">
                          {{ selectedApplication()!.website }}
                        </p>
                      </div>
                    }

                    @if (
                      selectedApplication()!.city ||
                      selectedApplication()!.state ||
                      selectedApplication()!.country
                    ) {
                      <div>
                        <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Location
                        </p>

                        <p class="mt-1 text-sm text-slate-900">
                          {{ getLocation(selectedApplication()!) }}
                        </p>
                      </div>
                    }
                  </div>

                  @if (selectedApplication()!.description) {
                    <div class="mt-4">
                      <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Description
                      </p>

                      <p class="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                        {{ selectedApplication()!.description }}
                      </p>
                    </div>
                  }
                </section>

                <!-- Applicant -->
                <section class="border-t border-slate-200 pt-6">
                  <h3 class="text-lg font-semibold text-slate-900">Applicant</h3>

                  <div class="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <p class="text-xs font-medium uppercase tracking-wide text-slate-500">Name</p>

                      <p class="mt-1 text-sm text-slate-900">
                        {{ selectedApplication()!.contactName }}
                      </p>
                    </div>

                    <div>
                      <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Email
                      </p>

                      <p class="mt-1 text-sm text-slate-900">
                        {{ selectedApplication()!.contactEmail }}
                      </p>
                    </div>

                    @if (selectedApplication()!.contactPhone) {
                      <div>
                        <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
                          Phone
                        </p>

                        <p class="mt-1 text-sm text-slate-900">
                          {{ selectedApplication()!.contactPhone }}
                        </p>
                      </div>
                    }

                    <div>
                      <p class="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Applicant User ID
                      </p>

                      <p class="mt-1 break-all font-mono text-xs text-slate-600">
                        {{ selectedApplication()!.applicantUserId }}
                      </p>
                    </div>
                  </div>
                </section>

                <!-- Requested applications -->
                <section class="border-t border-slate-200 pt-6">
                  <h3 class="text-lg font-semibold text-slate-900">Requested Applications</h3>

                  <div class="mt-4 flex flex-wrap gap-2">
                    @for (
                      application of selectedApplication()!.requestedApplications;
                      track application
                    ) {
                      <span
                        class="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700"
                      >
                        {{ applicationLabel(application) }}
                      </span>
                    } @empty {
                      <span class="text-sm text-slate-500">None</span>
                    }
                  </div>
                </section>

                <!-- Wanted, not switched on by approval -->
                @if (wanted(); as wish) {
                  <section class="rounded-lg border border-amber-200 bg-amber-50 p-4" data-testid="wanted">
                    <h3 class="text-sm font-semibold text-amber-900">Wanted: agree this with the applicant</h3>
                    @if (wish.package) {
                      <p class="mt-2 break-words text-sm text-slate-900">Package: <strong>{{ wish.package }}</strong></p>
                    }
                    @if (wish.packageApplications) {
                      <p class="mt-1 text-sm text-slate-700">In the package: {{ wish.packageApplications }}</p>
                    }
                    @if (wish.applications) {
                      <p class="mt-2 text-sm text-slate-900">Applications: <strong>{{ wish.applications }}</strong></p>
                    }
                    <p class="mt-2 text-sm text-amber-900">
                      Approving does not switch these on. After approval, the owner requests them in Contract &amp; Billing.
                    </p>
                  </section>
                }

                <!-- Review information -->
                <section class="border-t border-slate-200 pt-6">
                  <h3 class="text-lg font-semibold text-slate-900">Review Information</h3>

                  <div class="mt-4 space-y-3 text-sm">
                    <div class="flex justify-between gap-4">
                      <span class="text-slate-500"> Status </span>

                      <span class="font-medium text-slate-900">
                        {{ statusLabel(selectedApplication()!.status) }}
                      </span>
                    </div>

                    @if (selectedApplication()!.createdAt) {
                      <div class="flex justify-between gap-4">
                        <span class="text-slate-500"> Created </span>

                        <span class="text-right text-slate-900">
                          {{ formatTimestamp(selectedApplication()!.createdAt) | date: 'medium' }}
                        </span>
                      </div>
                    }

                    @if (selectedApplication()!.submittedAt) {
                      <div class="flex justify-between gap-4">
                        <span class="text-slate-500"> Submitted </span>

                        <span class="text-right text-slate-900">
                          {{ formatTimestamp(selectedApplication()!.submittedAt) | date: 'medium' }}
                        </span>
                      </div>
                    }

                    @if (selectedApplication()!.reviewedBy) {
                      <div class="flex justify-between gap-4">
                        <span class="text-slate-500"> Reviewed By </span>

                        <span class="break-all font-mono text-xs text-slate-900">
                          {{ selectedApplication()!.reviewedBy }}
                        </span>
                      </div>
                    }

                    @if (selectedApplication()!.reviewedAt) {
                      <div class="flex justify-between gap-4">
                        <span class="text-slate-500"> Reviewed </span>

                        <span class="text-right text-slate-900">
                          {{ formatTimestamp(selectedApplication()!.reviewedAt) | date: 'medium' }}
                        </span>
                      </div>
                    }

                    @if (selectedApplication()!.approvedAt) {
                      <div class="flex justify-between gap-4">
                        <span class="text-slate-500"> Approved </span>

                        <span class="text-right text-slate-900">
                          {{ formatTimestamp(selectedApplication()!.approvedAt) | date: 'medium' }}
                        </span>
                      </div>
                    }

                    @if (selectedApplication()!.rejectionReason) {
                      <div class="rounded-lg border border-red-200 bg-red-50 p-4">
                        <p class="text-xs font-semibold uppercase tracking-wide text-red-700">
                          Rejection Reason
                        </p>

                        <p class="mt-2 whitespace-pre-wrap text-sm text-red-800">
                          {{ selectedApplication()!.rejectionReason }}
                        </p>
                      </div>
                    }
                  </div>
                </section>

                <!-- Rejection reason -->
                @if (selectedApplication()!.status === 'under_review') {
                  <section class="border-t border-slate-200 pt-6">

                    <p class="mt-1 text-xs text-slate-500">
                      Required when rejecting an application.
                    </p>

                    <mat-form-field appearance="outline" class="zb-field">
                      <mat-label>Rejection Reason</mat-label>
                      <textarea matInput
                      id="rejectionReason"
                      rows="4"
                      [value]="rejectionReason()"
                      (input)="rejectionReason.set($any($event.target).value)"
                      placeholder="Provide a clear reason if the application needs to be rejected."
                    ></textarea>
                    </mat-form-field>
                  </section>
                }

                <!-- Review state -->
                @if (selectedApplication()!.status === 'submitted') {
                  <section class="rounded-lg border border-blue-200 bg-blue-50 p-4">
                    <p class="text-sm font-semibold text-blue-900">Review required</p>

                    <p class="mt-1 text-sm text-blue-800">
                      Start the review before approving or rejecting this application.
                    </p>
                  </section>
                }

                @if (selectedApplication()!.status === 'under_review') {
                  <section class="rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <p class="text-sm font-semibold text-amber-900">Application is under review</p>

                    <p class="mt-1 text-sm text-amber-800">
                      Review the organization information and requested applications before making a
                      decision.
                    </p>
                  </section>
                }

                @if (selectedApplication()!.status === 'approved') {
                  <section class="rounded-lg border border-green-200 bg-green-50 p-4">
                    <p class="text-sm font-semibold text-green-900">Application approved</p>

                    <p class="mt-1 text-sm text-green-800">
                      Organization provisioning should be performed by the trusted backend workflow.
                    </p>
                  </section>
                }

                @if (selectedApplication()!.status === 'provisioning') {
                  <section class="rounded-lg border border-amber-200 bg-amber-50 p-4">
                    <p class="text-sm font-semibold text-amber-900">
                      Organization provisioning in progress
                    </p>

                    <p class="mt-1 text-sm text-amber-800">
                      The organization has been approved and Zebron is provisioning its tenant
                      resources.
                    </p>
                  </section>
                }

                @if (selectedApplication()!.status === 'onboarding') {
                  <section class="rounded-lg border border-teal-200 bg-teal-50 p-4">
                    <p class="text-sm font-semibold text-teal-900">Organization onboarding</p>

                    <p class="mt-1 text-sm text-teal-800">
                      The organization has been provisioned and is ready for onboarding.
                    </p>
                  </section>
                }

                @if (selectedApplication()!.status === 'active') {
                  <section class="rounded-lg border border-green-200 bg-green-50 p-4">
                    <p class="text-sm font-semibold text-green-900">Organization active</p>

                    <p class="mt-1 text-sm text-green-800">
                      The organization has completed onboarding and is active.
                    </p>
                  </section>
                }

                @if (selectedApplication()!.status === 'rejected') {
                  <section class="rounded-lg border border-red-200 bg-red-50 p-4">
                    <p class="text-sm font-semibold text-red-900">Application rejected</p>

                    <p class="mt-1 text-sm text-red-800">
                      This application is no longer available for approval.
                    </p>
                  </section>
                }
              </div>

              <!-- Actions -->
              <div
                class="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-6 py-2 sm:flex-row sm:justify-end"
              >
                @if (selectedApplication()!.status === 'submitted') {
                  <button
                    type="button"
                    (click)="startReview()"
                    [disabled]="processing()"
                    class="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {{ processing() ? 'Starting Review...' : 'Start Review' }}
                  </button>
                }

                @if (selectedApplication()!.status === 'under_review') {
                  <button
                    type="button"
                    (click)="rejectApplication()"
                    [disabled]="processing() || !rejectionReason().trim()"
                    class="rounded-lg border border-red-300 bg-white px-5 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {{ processing() ? 'Processing...' : 'Reject Application' }}
                  </button>

                  <button
                    type="button"
                    (click)="approveApplication()"
                    [disabled]="processing()"
                    class="rounded-lg bg-green-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {{ processing() ? 'Processing...' : 'Approve Application' }}
                  </button>
                }

                @if (
                  selectedApplication()!.organizationId &&
                  (selectedApplication()!.status === 'onboarding' ||
                    selectedApplication()!.status === 'active')
                ) {
                  <button
                    type="button"
                    (click)="recoverProvisioning()"
                    [disabled]="processing()"
                    class="inline-flex items-center justify-center gap-2 rounded-lg
           border border-amber-300 bg-amber-50 px-4 py-2
           text-sm font-semibold text-amber-900
           transition hover:bg-amber-100
           disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    @if (processing()) {
                      <span
                        class="h-4 w-4 animate-spin rounded-full border-2
               border-amber-800 border-t-transparent"
                      ></span>
                      Recovering...
                    } @else {
                      <span aria-hidden="true">↻</span>
                      Recover Provisioning
                    }
                  </button>
                }

                <button
                  type="button"
                  (click)="closeApplication()"
                  [disabled]="processing()"
                  class="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Close
                </button>
              </div>
            </section>
          </div>
        }
      </div>
    </main>
  `,
})
export class OrganizationApplicationAdminComponent implements OnInit {
  private readonly applicationService = inject(OrganizationApplicationRequestService);

  private readonly provisioningService = inject(OrganizationProvisioningService);

  private readonly authService = inject(AuthService);

  readonly loading = signal(false);

  readonly processing = signal(false);

  readonly errorMessage = signal<string | null>(null);

  readonly applications = signal<OrganizationApplicationRequest[]>([]);

  readonly selectedApplication = signal<OrganizationApplicationRequest | null>(null);

  readonly rejectionReason = signal('');

  readonly selectedFilter = signal<'all' | OrganizationApplicationRequestStatus>('all');

  readonly recoveryMessage = signal<string | null>(null);

  readonly filters: Array<{
    status: 'all' | OrganizationApplicationRequestStatus;
    label: string;
  }> = [
    {
      status: 'all',
      label: 'All',
    },
    {
      status: 'submitted',
      label: 'Submitted',
    },
    {
      status: 'under_review',
      label: 'Under Review',
    },
    {
      status: 'approved',
      label: 'Approved',
    },
    {
      status: 'provisioning',
      label: 'Provisioning',
    },
    {
      status: 'onboarding',
      label: 'Onboarding',
    },
    {
      status: 'active',
      label: 'Active',
    },
    {
      status: 'rejected',
      label: 'Rejected',
    },
  ];

  async ngOnInit(): Promise<void> {
    await this.loadApplications();
  }

  async loadApplications(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const statuses: OrganizationApplicationRequestStatus[] = [
        'submitted',
        'under_review',
        'approved',
        'provisioning',
        'onboarding',
        'active',
        'rejected',
      ];

      const results = await Promise.all(
        statuses.map((status) => this.applicationService.getRequestsByStatus(status)),
      );

      const combined = results
        .flat()
        .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());

      this.applications.set(combined);

      const selectedId = this.selectedApplication()?.id;

      if (selectedId) {
        const refreshed = combined.find((application) => application.id === selectedId);

        this.selectedApplication.set(refreshed ?? null);

        if (refreshed) {
          this.rejectionReason.set(refreshed.rejectionReason ?? '');
        }
      }
    } catch (error) {
      console.error('Failed to load organization applications:', error);

      this.errorMessage.set('We could not load organization applications. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }

  /** Table or cards (saved per admin) and the search box. */
  protected readonly viewState = adminViewState('organizationApplications');

  filteredApplications(): OrganizationApplicationRequest[] {
    const filter = this.selectedFilter();

    return this.applications().filter(
      (application) =>
        (filter === 'all' || application.status === filter) &&
        this.viewState.matches(
          application.organizationName,
          application.organizationType,
          application.contactName,
          application.contactEmail,
          application.website,
        ),
    );
  }

  /** Badge colours for a status (cards view). */
  statusClass(status: OrganizationApplicationRequestStatus): string {
    switch (status) {
      case 'submitted':
        return 'bg-blue-100 text-blue-800';
      case 'under_review':
      case 'provisioning':
        return 'bg-amber-100 text-amber-800';
      case 'approved':
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'onboarding':
        return 'bg-teal-100 text-teal-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  }

  filterCount(status: OrganizationApplicationRequestStatus): number {
    return this.applications().filter((application) => application.status === status).length;
  }

  selectFilter(status: 'all' | OrganizationApplicationRequestStatus): void {
    this.selectedFilter.set(status);
  }

  selectApplication(application: OrganizationApplicationRequest): void {
    this.selectedApplication.set(application);

    this.rejectionReason.set(application.rejectionReason ?? '');

    this.errorMessage.set(null);
  }

  closeApplication(): void {
    if (this.processing()) {
      return;
    }

    this.selectedApplication.set(null);
    this.rejectionReason.set('');
    this.errorMessage.set(null);
  }

  async startReview(): Promise<void> {
    const application = this.selectedApplication();

    if (!application || application.status !== 'submitted') {
      return;
    }

    const firebaseUser = this.authService.firebaseUser();

    if (!firebaseUser) {
      this.errorMessage.set('You must be signed in as a platform administrator.');
      return;
    }

    this.processing.set(true);
    this.errorMessage.set(null);

    try {
      await this.applicationService.startReview(application.id, firebaseUser.uid);

      const updated: OrganizationApplicationRequest = {
        ...application,
        status: 'under_review',
        reviewedBy: firebaseUser.uid,
      };

      this.selectedApplication.set(updated);

      this.applications.update((items) =>
        items.map((item) => (item.id === updated.id ? updated : item)),
      );
    } catch (error) {
      console.error('Failed to start organization application review:', error);

      this.errorMessage.set('We could not start the application review.');
    } finally {
      this.processing.set(false);
    }
  }

  async approveApplication(): Promise<void> {
    const application = this.selectedApplication();

    if (!application) {
      return;
    }

    /*
     * Approval should only happen from the review state.
     */
    if (application.status !== 'under_review') {
      this.errorMessage.set('Only applications under review can be approved.');

      return;
    }

    const firebaseUser = this.authService.firebaseUser();

    if (!firebaseUser) {
      this.errorMessage.set('You must be signed in as a platform administrator.');

      return;
    }

    this.processing.set(true);
    this.errorMessage.set(null);

    try {
      /*
       * ------------------------------------------------------------
       * STEP 1
       * ------------------------------------------------------------
       *
       * Mark the application as approved.
       *
       * This remains a normal application lifecycle update.
       */
      await this.applicationService.approveRequest(application.id, firebaseUser.uid);

      const approvedApplication: OrganizationApplicationRequest = {
        ...application,
        status: 'approved',
        reviewedBy: firebaseUser.uid,
        approvedAt: Timestamp.now(),
      };

      this.selectedApplication.set(approvedApplication);

      this.applications.update((items) =>
        items.map((item) => (item.id === approvedApplication.id ? approvedApplication : item)),
      );

      /*
       * ------------------------------------------------------------
       * STEP 2
       * ------------------------------------------------------------
       *
       * Ask the trusted backend to provision the tenant.
       *
       * The browser does NOT create:
       *
       * - organizations/{organizationId}
       * - organizationMemberships/{membershipId}
       * - organizationOnboarding/{organizationId}
       * - organization applications
       *
       * The Cloud Function performs those operations.
       */
      const provisioningResult = await this.provisioningService.provisionOrganization(
        application.id,
      );

      const provisionedApplication: OrganizationApplicationRequest = {
        ...approvedApplication,

        status: provisioningResult.status === 'active' ? 'active' : 'onboarding',

        organizationId: provisioningResult.organizationId,
      };

      this.selectedApplication.set(provisionedApplication);

      this.applications.update((items) =>
        items.map((item) =>
          item.id === provisionedApplication.id ? provisionedApplication : item,
        ),
      );

      /*
       * ------------------------------------------------------------
       * STEP 3
       * ------------------------------------------------------------
       *
       * Update the local UI using the result returned by
       * the trusted backend.
       */
      const updated: OrganizationApplicationRequest = {
        ...application,

        status: provisioningResult.status === 'active' ? 'active' : 'onboarding',

        reviewedBy: firebaseUser.uid,

        organizationId: provisioningResult.organizationId,
      };

      this.selectedApplication.set(updated);

      this.applications.update((items) =>
        items.map((item) => (item.id === updated.id ? updated : item)),
      );

      /*
       * Refresh from Firestore so the admin UI reflects the
       * authoritative backend state.
       */
      await this.loadApplications();

      /*
       * Re-select the provisioned application after refresh.
       */
      const refreshedApplication = this.applications().find((item) => item.id === application.id);

      if (refreshedApplication) {
        this.selectedApplication.set(refreshedApplication);
      }

      this.rejectionReason.set('');
    } catch (error) {
      console.error('Failed to approve and provision organization application:', error);

      /*
       * IMPORTANT:
       *
       * If approval succeeded but provisioning failed,
       * the application remains "approved".
       *
       * That is intentional.
       *
       * The application can be retried without creating
       * a duplicate organization.
       */
      this.errorMessage.set(
        'The application was approved, but organization provisioning could not be completed. Please retry provisioning.',
      );
    } finally {
      this.processing.set(false);
    }
  }

  async rejectApplication(): Promise<void> {
    const application = this.selectedApplication();

    if (!application || application.status !== 'under_review') {
      return;
    }

    const reason = this.rejectionReason().trim();

    if (!reason) {
      this.errorMessage.set('Please provide a rejection reason.');
      return;
    }

    const firebaseUser = this.authService.firebaseUser();

    if (!firebaseUser) {
      this.errorMessage.set('You must be signed in as a platform administrator.');
      return;
    }

    this.processing.set(true);
    this.errorMessage.set(null);

    try {
      await this.applicationService.rejectRequest(application.id, firebaseUser.uid, reason);

      const updated: OrganizationApplicationRequest = {
        ...application,
        status: 'rejected',
        reviewedBy: firebaseUser.uid,
        rejectionReason: reason,
      };

      this.selectedApplication.set(updated);

      this.applications.update((items) =>
        items.map((item) => (item.id === updated.id ? updated : item)),
      );

      this.rejectionReason.set(reason);
    } catch (error) {
      console.error('Failed to reject organization application:', error);

      this.errorMessage.set('We could not reject the application.');
    } finally {
      this.processing.set(false);
    }
  }

  statusLabel(status: OrganizationApplicationRequestStatus): string {
    const labels: Record<OrganizationApplicationRequestStatus, string> = {
      draft: 'Draft',
      submitted: 'Submitted',
      under_review: 'Under Review',
      approved: 'Approved',
      rejected: 'Rejected',
      provisioning: 'Provisioning',
      onboarding: 'Onboarding',
      active: 'Active',
      cancelled: 'Cancelled',
    };

    return labels[status];
  }

  /** The package and applications the applicant wants: recorded for the reviewer, never provisioned from here. */
  protected readonly wanted = computed(() => {
    const request = this.selectedApplication();
    const chosen = readPackageWish(request?.wantedPackage);
    const names = (ids: string[]) => ids.map((id) => pricedApplicationName(id, 'en')).join(', ');
    const applications = names(readWantedApplications(request?.wantedApplications));
    return chosen || applications
      ? { package: chosen?.name.en ?? '', packageApplications: names(chosen?.applications ?? []), applications }
      : null;
  });

  applicationLabel(application: string): string {
    const labels: Record<string, string> = {
      community: 'Community',
      learning: 'Learning: Courses and Test Center',
      courses: 'Learning: Courses and Test Center',
      'test-center': 'Learning: Test Center only',
      'virtual-classroom': 'Learning: Virtual Classroom',
      knowledge: 'Knowledge Center',
      blog: 'Blog',
      mailbox: 'Mailbox',
    };

    return labels[application] ?? application;
  }

  getLocation(request: OrganizationApplicationRequest): string {
    return [request.city, request.state, request.country]
      .filter((value): value is string => Boolean(value))
      .join(', ');
  }

  formatTimestamp(
    timestamp:
      | OrganizationApplicationRequest['createdAt']
      | OrganizationApplicationRequest['submittedAt'],
  ): Date | null {
    return timestamp?.toDate() ?? null;
  }

  async recoverProvisioning(): Promise<void> {
    const application = this.selectedApplication();

    if (
      !application ||
      !application.organizationId ||
      !['onboarding', 'active'].includes(application.status)
    ) {
      this.errorMessage.set(
        'Recovery requires an existing organization in onboarding or active status.',
      );
      return;
    }

    this.processing.set(true);
    this.errorMessage.set(null);
    this.recoveryMessage.set(null);

    try {
      const result = await this.provisioningService.provisionOrganization(application.id);

      await this.loadApplications();

      const refreshedApplication = this.applications().find((item) => item.id === application.id);

      if (refreshedApplication) {
        this.selectedApplication.set(refreshedApplication);
      }

      this.recoveryMessage.set(
        result.alreadyProvisioned
          ? 'Recovery completed. Existing organization records were checked and missing entitlement records were restored where necessary.'
          : 'Organization provisioning completed successfully.',
      );
    } catch (error) {
      console.error('Organization provisioning recovery failed:', error);

      this.errorMessage.set('Recovery failed. Review the provisioning error and try again.');
    } finally {
      this.processing.set(false);
    }
  }
}
