import {
  CommonModule,
} from '@angular/common';

import {
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';

import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';

import {
  ActivatedRoute,
  Router,
  RouterLink,
} from '@angular/router';

import { AuthService } from '../../../core/services/auth.service';

import { OrganizationApplicationRequestService } from '../../../core/services/organization-application-request.service';

import {
  OrganizationApplicationRequest,
} from '../../../core/models/organization-application-request.model';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { I18nService } from '../../../core/i18n/i18n.service';
import { MatSelectModule } from '@angular/material/select';
import { CountryService } from '../../../core/country/country.service';
import { ZEBRON_COUNTRIES, countryCodeFromText, zebronCountry } from '../../../core/country/country';
import { BUSINESS_TYPES } from '../../../core/country/business-types';
import {
  PackageWish,
  currencyOfCountry,
  packageChoices,
  readPackageWish,
  readWantedApplications,
  wantedOnlyApplications,
} from '../../../core/pricing/package-wish';
import { LocalText, PublishedPricing, pricedApplicationName } from '../../../core/pricing/pricing-core';
import { PricingService } from '../../pricing/pricing.service';

@Component({
  selector: 'app-organization-application-form',
  standalone: true,
  imports: [
    TranslatePipe,
    CommonModule,
    ReactiveFormsModule,
    RouterLink, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <main class="mt-6 min-h-screen bg-slate-50 px-3 py-5 sm:mt-10 sm:px-6 sm:py-8 lg:px-8">
      <div class="mx-auto w-full max-w-4xl">

        <!-- Header -->
        <div class="mb-8">
          <a
            routerLink="/"
            class="text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            {{ '← Back to Zebron' | t }}
          </a>

          <h1 class="mt-4 text-3xl font-bold text-slate-900">
            {{ isEditing() ? ('Edit Organization Application' | t) : ('Organization Application' | t) }}
          </h1>

          <p class="mt-2 text-slate-600">
            {{
              isEditing()
                ? ('Update your draft organization application before submitting it for review.' | t)
                : ('Tell us about your organization and the Zebron applications you would like to use.' | t)
            }}
          </p>
        </div>

        <!-- Loading existing request -->
        @if (loadingExistingRequest()) {
          <section class="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div class="text-slate-600">
              {{ 'Loading your application...' | t }}
            </div>
          </section>
        }

        @if (!loadingExistingRequest()) {

          <!-- The application can't be opened. Errors on saving show in the form, which stays. -->
          @if (blocked()) {
            <div class="mb-6 rounded-xl border border-red-200 bg-red-50 p-5">
              <h2 class="font-semibold text-red-900">
                {{ 'Unable to continue' | t }}
              </h2>

              <p class="mt-2 text-sm text-red-700">
                {{ errorMessage() | t }}
              </p>

              <div class="mt-4">
                <a
                  routerLink="/organizations/application"
                  class="text-sm font-medium text-red-800 underline"
                >
                  {{ 'View application status' | t }}
                </a>
              </div>
            </div>
          }

          @if (!blocked()) {
            <form
              [formGroup]="form"
              (ngSubmit)="save('draft')"
              class="space-y-6"
            >

              <!-- Organization Information -->
            <section
  class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
>
  <!-- Full-width section header -->
  <div class="bg-brand/60 px-4 py-2 sm:px-6 sm:py-3 lg:px-8">
    <h2 class="text-lg font-semibold text-[slate-900]">
      {{ 'Organization Information' | t }}
    </h2>

    <p class="mt-1 text-md text-white/90">
      {{ 'Provide the basic information about your organization.' | t }}
    </p>
  </div>

                 <div class="space-y-1 p-4 sm:p-6 lg:p-8">

                  <!-- Organization Name -->
                  <div class="sm:col-span-2">

                    <mat-form-field appearance="outline" class="zb-field">
                      <mat-label>{{ 'Organization Name' | t }}</mat-label>
                      <input matInput
                      id="organizationName"
                      type="text"
                      formControlName="organizationName"
                    />
                      @if (
                      form.controls.organizationName.touched &&
                      form.controls.organizationName.invalid
                    ) {
                        <mat-error>{{ 'Organization name is required.' | t }}</mat-error>
                      }
                    </mat-form-field>
                  </div>

                  <!-- Organization Type -->
                  <div>

                    <mat-form-field appearance="outline" class="zb-field">
                      <mat-label>{{ 'Organization Type' | t }}</mat-label>
                      <input matInput
                      id="organizationType"
                      type="text"
                      formControlName="organizationType"
                      [placeholder]="'Nonprofit, Company, School...' | t"
                    />
                    </mat-form-field>
                  </div>

                  <!-- Company Number -->
                  <div>

                    <mat-form-field appearance="outline" class="zb-field">
                      <mat-label>{{ 'Company / Registration Number' | t }}</mat-label>
                      <input matInput
                      id="companyNumber"
                      type="text"
                      formControlName="companyNumber"
                    />
                    </mat-form-field>
                  </div>

                  <!-- Website -->
                  <div class="sm:col-span-2">

                    <mat-form-field appearance="outline" class="zb-field">
                      <mat-label>{{ 'Website' | t }}</mat-label>
                      <input matInput
                      id="website"
                      type="url"
                      formControlName="website"
                      [placeholder]="'https://example.org' | t"
                    />
                    </mat-form-field>
                  </div>

                  <!-- Description -->
                  <div class="sm:col-span-2">

                    <mat-form-field appearance="outline" class="zb-field">
                      <mat-label>{{ 'Organization Description' | t }}</mat-label>
                      <textarea matInput
                      id="description"
                      rows="4"
                      formControlName="description"
                      [placeholder]="'Tell us briefly about your organization.' | t"
                    ></textarea>
                    </mat-form-field>
                  </div>

                </div>
              </section>

              <!-- Contact Information -->
           <section
  class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
>
  <!-- Full-width section header -->
  <div class="bg-brand/60 px-4 py-2 sm:px-6 sm:py-3 lg:px-8">
    <h2 class="text-lg font-semibold text-slate-900">
                    {{ 'Primary Contact' | t }}
                  </h2>

                  <p class="mt-1 text-sm text-white/90">
                    {{ 'Provide the primary contact information for your organization.' | t }}
                  </p>
                </div>

                 <!-- Section form fields -->
  <div class="space-y-1 p-4 sm:p-6 lg:p-8">

                  <!-- Contact Name -->
                  <div>

                    <mat-form-field appearance="outline" class="zb-field">
                      <mat-label>{{ 'Contact Name' | t }}</mat-label>
                      <input matInput
                      id="contactName"
                      type="text"
                      formControlName="contactName"
                    />
                      @if (
                      form.controls.contactName.touched &&
                      form.controls.contactName.invalid
                    ) {
                        <mat-error>{{ 'Contact name is required.' | t }}</mat-error>
                      }
                    </mat-form-field>
                  </div>

                  <!-- Contact Email -->
                  <div>

                    <mat-form-field appearance="outline" class="zb-field">
                      <mat-label>{{ 'Contact Email' | t }}</mat-label>
                      <input matInput
                      id="contactEmail"
                      type="email"
                      formControlName="contactEmail"
                    />
                      @if (
                      form.controls.contactEmail.touched &&
                      form.controls.contactEmail.invalid
                    ) {
                        <mat-error>{{ 'A valid contact email is required.' | t }}</mat-error>
                      }
                    </mat-form-field>
                  </div>

                  <!-- Phone -->
                  <div>

                    <mat-form-field appearance="outline" class="zb-field">
                      <mat-label>{{ 'Contact Phone' | t }}</mat-label>
                      <input matInput
                      id="contactPhone"
                      type="tel"
                      formControlName="contactPhone"
                    />
                    </mat-form-field>
                  </div>

                  <!-- Country: decides currency, time zone and default language (core/country) -->
                  <div>
                    <mat-form-field appearance="outline" class="zb-field">
                      <mat-label>{{ 'Country' | t }}</mat-label>
                      <mat-select id="countryCode" formControlName="countryCode" (selectionChange)="countryChanged($event.value)">
                        @for (item of zebronCountries; track item.code) {
                          <mat-option [value]="item.code">{{ item.name | t }}</mat-option>
                        }
                        <mat-option value="other">{{ 'Another country' | t }}</mat-option>
                      </mat-select>
                    </mat-form-field>
                  </div>

                  @if (form.controls.countryCode.value === 'other') {
                    <div>
                      <mat-form-field appearance="outline" class="zb-field">
                        <mat-label>{{ 'Country name' | t }}</mat-label>
                        <input matInput id="country" type="text" formControlName="country" />
                      </mat-form-field>
                    </div>
                  }

                  <!-- Business type -->
                  <div>
                    <mat-form-field appearance="outline" class="zb-field">
                      <mat-label>{{ 'Type of business' | t }}</mat-label>
                      <mat-select id="businessType" formControlName="businessType">
                        @for (type of businessTypes; track type.key) {
                          <mat-option [value]="type.key">{{ type.label | t }}</mat-option>
                        }
                      </mat-select>
                    </mat-form-field>
                  </div>

                  @if (form.controls.countryCode.value === 'CM') {
                    <!-- Cameroon tax numbers (optional) -->
                    <div>
                      <mat-form-field appearance="outline" class="zb-field">
                        <mat-label>{{ 'NIU (taxpayer number)' | t }}</mat-label>
                        <input matInput id="niu" type="text" formControlName="niu" />
                      </mat-form-field>
                    </div>
                    <div>
                      <mat-form-field appearance="outline" class="zb-field">
                        <mat-label>{{ 'RCCM (trade register number)' | t }}</mat-label>
                        <input matInput id="rccm" type="text" formControlName="rccm" />
                      </mat-form-field>
                    </div>
                  }

                  <!-- State -->
                  <div>

                    <mat-form-field appearance="outline" class="zb-field">
                      <mat-label>{{ 'State / Province' | t }}</mat-label>
                      <input matInput
                      id="state"
                      type="text"
                      formControlName="state"
                    />
                    </mat-form-field>
                  </div>

                  <!-- City -->
                  <div>

                    <mat-form-field appearance="outline" class="zb-field">
                      <mat-label>{{ 'City' | t }}</mat-label>
                      <input matInput
                      id="city"
                      type="text"
                      formControlName="city"
                    />
                    </mat-form-field>
                  </div>

                </div>
              </section>

              <!-- Package: the published ones for this country; a wish for the reviewer, nothing is switched on -->
              @if (packages().length) {
                <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm" aria-labelledby="package-title" data-testid="packages">
                  <div class="bg-brand/60 px-4 py-2 sm:px-6 sm:py-3 lg:px-8">
                    <h2 id="package-title" class="text-lg font-semibold text-slate-900">{{ 'Package' | t }}</h2>
                    <p class="mt-1 text-sm text-white/90">{{ 'Choose the package you want, if any.' | t }}</p>
                  </div>

                  <div class="grid grid-cols-1 items-stretch gap-4 p-3 sm:grid-cols-3 sm:p-6 lg:p-8">
                    @for (item of packages(); track item.id) {
                      <button
                        type="button"
                        (click)="togglePackage(item)"
                        class="min-w-0 rounded-xl border p-5 text-left transition"
                        [attr.aria-pressed]="selectedPackage()?.id === item.id"
                        [class.border-slate-900]="selectedPackage()?.id === item.id"
                        [class.bg-slate-50]="selectedPackage()?.id === item.id"
                        [class.border-slate-200]="selectedPackage()?.id !== item.id"
                      >
                        <span class="flex items-start justify-between gap-3">
                          <span class="min-w-0 break-words font-semibold text-slate-900">{{ local(item.name) }}</span>
                          @if (selectedPackage()?.id === item.id) {
                            <span class="text-lg font-bold text-slate-900" aria-hidden="true">✓</span>
                          }
                        </span>
                        @if (item.description) {
                          <span class="mt-1 block break-words text-sm text-slate-500">{{ local(item.description) }}</span>
                        }
                        <span class="mt-2 block break-words text-sm text-slate-700">{{ applicationNames(item.applications) }}</span>
                      </button>
                    }
                  </div>

                  <p class="px-4 pb-4 text-sm text-slate-600 sm:px-6 lg:px-8">
                    {{ 'Nothing is paid here. Zebron contacts you to agree the details before the package is switched on.' | t }}
                    <a routerLink="/pricing" target="_blank" class="font-semibold text-brand underline">{{ 'See the prices' | t }}</a>
                  </p>
                </section>
              }

              <!-- Requested Applications -->
             <section
  class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
>
  <!-- Full-width section header -->
  <div class="bg-brand/60 px-4 py-2 sm:px-6 sm:py-3 lg:px-8">
    <h2 class="text-lg font-semibold text-slate-900">
                    {{ 'Zebron Applications' | t }}
                  </h2>

                  <p class="mt-1 text-sm text-white/90">
                    {{ (packages().length ? 'Add applications to your package, or choose them without a package.' : 'Select the applications your organization would like to use.') | t }}
                  </p>
                </div>

                <div class="grid grid-cols-1 items-stretch gap-4 p-3 sm:grid-cols-3 sm:p-6 lg:p-8">

                  @for (application of availableApplications; track application.id) {
                    <button
                      type="button"
                      (click)="application.id === 'learning' ? openLearningPicker() : toggleApplication(application.id)"
                      class="rounded-xl border p-5 text-left transition"
                      [class.border-slate-900]="isApplicationSelected(application.id)"
                      [class.bg-slate-50]="isApplicationSelected(application.id)"
                      [class.border-slate-200]="!isApplicationSelected(application.id)"
                    >
                      <div class="flex items-start justify-between gap-3">

                        <div>
                          <h3 class="font-semibold text-slate-900">
                            {{ application.name | t }}
                          </h3>

                          <p class="mt-1 text-sm text-slate-500">
                            {{ (application.id === 'learning' ? learningDescription() : application.description) | t }}
                          </p>
                        </div>

                        @if (isApplicationSelected(application.id)) {
                          <span class="text-lg font-bold text-slate-900">
                            ✓
                          </span>
                        }

                      </div>
                    </button>
                  }

                  <!-- Recorded for the reviewer only: switched on later, once agreed -->
                  @for (application of wantedOnly(); track application.id) {
                    <button
                      type="button"
                      (click)="toggleWanted(application.id)"
                      class="rounded-xl border p-5 text-left transition"
                      [attr.aria-pressed]="wantedApplications().has(application.id)"
                      [class.border-slate-900]="wantedApplications().has(application.id)"
                      [class.bg-slate-50]="wantedApplications().has(application.id)"
                      [class.border-slate-200]="!wantedApplications().has(application.id)"
                    >
                      <span class="flex items-start justify-between gap-3">
                        <span>
                          <span class="block font-semibold text-slate-900">{{ applicationNames([application.id]) }}</span>
                          <span class="mt-1 block text-sm text-slate-500">{{ application.description | t }}</span>
                          <span class="mt-1 block text-xs text-slate-600">{{ 'Switched on after Zebron agrees the details with you.' | t }}</span>
                        </span>
                        @if (wantedApplications().has(application.id)) {
                          <span class="text-lg font-bold text-slate-900" aria-hidden="true">✓</span>
                        }
                      </span>
                    </button>
                  }

                </div>

                @if (submittingAttempted() && nothingChosen()) {
                  <p class="px-4 pb-4 text-sm text-red-600 sm:px-6 lg:px-8">
                    {{ (packages().length ? 'Choose a package or at least one application before submitting.' : 'Select at least one application before submitting.') | t }}
                  </p>
                }

              </section>

              <!-- Learning: choose its capabilities -->
              @if (learningPicker(); as picker) {
                <div
                  class="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 sm:items-center sm:p-6"
                  (click)="learningPicker.set(null)"
                  (keydown.escape)="learningPicker.set(null)"
                >
                  <section
                    class="w-full max-w-lg overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="learning-picker-title"
                    (click)="$event.stopPropagation()"
                  >
                    <header class="bg-gradient-to-r from-brand via-brand-via to-brand-end px-5 py-4">
                      <h2 id="learning-picker-title" class="text-lg font-semibold text-white">{{ 'Learning' | t }}</h2>
                      <p class="text-sm text-white/85">{{ 'Choose what your organization needs.' | t }}</p>
                    </header>

                    <div class="space-y-3 p-5">
                      <label class="flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition" [class.border-slate-900]="picker.courses" [class.border-slate-200]="!picker.courses">
                        <input
                          type="checkbox"
                          class="mt-1 h-4 w-4 cursor-pointer accent-brand"
                          [checked]="picker.courses"
                          (change)="setLearningCourses(!picker.courses)"
                        />
                        <span>
                          <span class="block font-semibold text-slate-900">{{ 'Courses' | t }}</span>
                          <span class="block text-sm text-slate-500">{{ 'Members-only courses with lessons, video, final exams and certificates.' | t }}</span>
                        </span>
                      </label>

                      <label class="flex items-start gap-3 rounded-xl border p-4 transition" [class.cursor-pointer]="!picker.courses" [class.border-slate-900]="picker.testCenter" [class.border-slate-200]="!picker.testCenter">
                        <input
                          type="checkbox"
                          class="mt-1 h-4 w-4 cursor-pointer accent-brand disabled:cursor-not-allowed"
                          [checked]="picker.testCenter"
                          [disabled]="picker.courses"
                          (change)="learningPicker.set({ courses: picker.courses, testCenter: !picker.testCenter, live: picker.live })"
                        />
                        <span>
                          <span class="block font-semibold text-slate-900">{{ 'Test Center' | t }}</span>
                          <span class="block text-sm text-slate-500">{{ 'Quizzes and exams for your students: question banks, practice tests, results and retakes.' | t }}</span>
                          @if (picker.courses) {
                            <span class="mt-1 block text-xs text-brand">{{ 'Included with Courses: course final exams use the Test Center.' | t }}</span>
                          }
                        </span>
                      </label>

                      <label class="flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition" [class.border-slate-900]="picker.live" [class.border-slate-200]="!picker.live">
                        <input
                          type="checkbox"
                          class="mt-1 h-4 w-4 cursor-pointer accent-brand"
                          [checked]="picker.live"
                          (change)="learningPicker.set({ courses: picker.courses, testCenter: picker.testCenter, live: !picker.live })"
                        />
                        <span>
                          <span class="block font-semibold text-slate-900">{{ 'Virtual Classroom' | t }}</span>
                          <span class="block text-sm text-slate-500">{{ 'Instructor-led live sessions in Zoom, Google Meet, Teams or Jitsi: schedule, registration, attendance and recordings.' | t }}</span>
                        </span>
                      </label>
                    </div>

                    <div class="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3">
                      <button type="button" class="h-9 rounded-lg px-4 text-sm font-semibold text-slate-600 hover:bg-slate-100" (click)="learningPicker.set(null)">
                        {{ 'Cancel' | t }}
                      </button>
                      <button type="button" class="h-9 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800" (click)="applyLearningPicker()">
                        {{ 'OK' | t }}
                      </button>
                    </div>
                  </section>
                </div>
              }

              <!-- Messages -->
              @if (successMessage()) {
                <div class="rounded-lg border border-green-200 bg-green-50 p-4">
                  <p class="text-sm text-green-800">
                    {{ successMessage() | t }}
                  </p>
                </div>
              }

              @if (errorMessage()) {
                <div class="rounded-lg border border-red-200 bg-red-50 p-4">
                  <p class="text-sm text-red-800">
                    {{ errorMessage() | t }}
                  </p>
                </div>
              }


<!-- Actions -->
<div class="grid grid-cols-3 gap-2 sm:flex sm:flex-row sm:items-center sm:justify-between sm:gap-3">

  <a
    [routerLink]="
      requestId()
        ? ['/organizations/application', requestId()]
        : '/'
    "
    class="inline-flex min-w-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-2 py-3 text-center text-xs font-medium text-slate-700 hover:bg-slate-50 sm:px-5 sm:py-2.5 sm:text-sm"
  >
    {{ 'Cancel' | t }}
  </a>

  <button
    type="button"
    (click)="save('draft')"
    [disabled]="saving()"
    class="min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-3 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:py-2.5 sm:text-sm"
  >
    {{ saving() ? ('Saving...' | t) : ('Save Draft' | t) }}
  </button>

  <button
    type="button"
    (click)="save('submitted')"
    [disabled]="saving()"
    class="min-w-0 rounded-lg bg-slate-900 px-2 py-3 text-xs font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5 sm:py-2.5 sm:text-sm"
  >
    {{ saving() ? ('Submitting...' | t) : ('Submit Application' | t) }}
  </button>

</div>


            </form>
          }
        }

      </div>
    </main>
  `,
})
export class OrganizationApplicationFormComponent
  implements OnInit {

  private readonly fb = inject(FormBuilder);

  private readonly route = inject(ActivatedRoute);

  private readonly router = inject(Router);

  private readonly authService = inject(AuthService);

  private readonly i18n = inject(I18nService);

  private readonly applicationService =
    inject(OrganizationApplicationRequestService);

  readonly requestId = signal<string | null>(null);

  readonly loadingExistingRequest = signal(false);

  readonly saving = signal(false);

  readonly submittingAttempted = signal(false);

  readonly successMessage = signal<string | null>(null);

  readonly errorMessage = signal<string | null>(null);

  /** The application could not be opened, so there is no form to show. */
  readonly blocked = signal(false);

  readonly selectedApplications = signal<Set<string>>(
    new Set<string>(),
  );

  readonly isEditing = signal(false);

  // ------------------------------------------------------------
  // Package and applications wanted: for the reviewer only
  // (core/pricing/package-wish.ts). Approval switches on
  // selectedApplications, never these.
  // ------------------------------------------------------------

  private readonly pricingService = inject(PricingService);
  private readonly pricing = signal<PublishedPricing | null>(null);
  private readonly currency = signal(currencyOfCountry(inject(CountryService).country()));

  readonly selectedPackage = signal<PackageWish | null>(null);
  readonly wantedApplications = signal<ReadonlySet<string>>(new Set<string>());

  private readonly offered = computed(() => packageChoices(this.pricing(), this.currency()));

  /** The published packages; a saved choice also shows while the prices can't be read. */
  readonly packages = computed<(PackageWish & { description?: LocalText })[]>(() => {
    const offered = this.offered();
    const saved = this.selectedPackage();
    return saved && !offered.some((item) => item.id === saved.id) ? [...offered, saved] : offered;
  });

  readonly wantedOnly = computed(() =>
    [...new Set([...wantedOnlyApplications(this.offered()), ...this.wantedApplications()])].map((id) => ({
      id,
      description:
        id === 'pos'
          ? 'Sell at the counter: till, receipts and daily sales.'
          : 'Track equipment and stock, with requests and approvals.',
    })),
  );

  readonly nothingChosen = computed(
    () => !this.selectedApplications().size && !this.wantedApplications().size && !this.selectedPackage(),
  );

  togglePackage(item: PackageWish): void {
    const { id, name, applications } = item;
    this.selectedPackage.update((current) => (current?.id === id ? null : { id, name, applications }));
  }

  toggleWanted(id: string): void {
    this.wantedApplications.update((current) => new Set(current.has(id) ? [...current].filter((item) => item !== id) : [...current, id]));
  }

  /** Each country has its own packages: a choice the new country does not have is removed. */
  countryChanged(countryCode: string): void {
    const currency = currencyOfCountry(countryCode);
    if (currency === this.currency()) return;
    this.currency.set(currency);
    this.keepOffered();
  }

  /** Removes a choice that is not offered (another country, or hidden since the draft was saved). */
  private keepOffered(): void {
    const offered = this.offered();
    this.selectedPackage.update((chosen) => (offered.some((item) => item.id === chosen?.id) ? chosen : null));
    const available = wantedOnlyApplications(offered);
    this.wantedApplications.update((current) => new Set([...current].filter((id) => available.includes(id))));
  }

  local(text: LocalText): string {
    return text[this.i18n.language() === 'fr' ? 'fr' : 'en'];
  }

  applicationNames(ids: readonly string[]): string {
    return ids.map((id) => pricedApplicationName(id, this.i18n.language())).join(', ');
  }

  readonly availableApplications = [
    {
      id: 'community',
      name: 'Community',
      description: 'Community discussions, topics, and member engagement.',
    },
    {
      // Click to choose its capabilities (Courses, Test Center).
      id: 'learning',
      name: 'Learning',
      description: 'Courses, the Test Center and the Virtual Classroom. Click to choose.',
    },
    {
      id: 'knowledge',
      name: 'Knowledge Center',
      description: 'Create and manage organization knowledge and documentation.',
    },
    {
      // On demand: the organization's email at <slug>@zebron.org.
      id: 'mailbox',
      name: 'Mailbox',
      description: "Your organization's email address on zebron.org: a shared inbox, departmental mailboxes and sending as the organization.",
    },
  ];

  protected readonly zebronCountries = ZEBRON_COUNTRIES;
  protected readonly businessTypes = BUSINESS_TYPES;

  readonly form = this.fb.nonNullable.group({
    organizationName: [
      '',
      [Validators.required],
    ],

    organizationType: [
      '',
    ],

    companyNumber: [
      '',
    ],

    website: [
      '',
    ],

    description: [
      '',
    ],

    contactName: [
      '',
      [Validators.required],
    ],

    contactEmail: [
      '',
      [
        Validators.required,
        Validators.email,
      ],
    ],

    contactPhone: [
      '',
    ],

    countryCode: [
      inject(CountryService).country() as string,
    ],

    country: [
      '',
    ],

    businessType: [
      '',
    ],

    niu: [
      '',
    ],

    rccm: [
      '',
    ],

    state: [
      '',
    ],

    city: [
      '',
    ],
  });

  async ngOnInit(): Promise<void> {
    // Not awaited: without published prices the form works, without packages.
    void this.pricingService.load().then((pricing) => {
      this.pricing.set(pricing);
      if (pricing) this.keepOffered();
    });

    const requestId =
      this.route.snapshot.paramMap.get('id');

    if (!requestId) {
      // Network plan 2d: "Claim its page" on a job passes the employer's name.
      const claimed = (this.route.snapshot.queryParamMap.get('name') ?? '').trim().slice(0, 160);
      if (claimed) this.form.controls.organizationName.setValue(claimed);
      return;
    }

    this.requestId.set(requestId);
    this.isEditing.set(true);

    await this.loadExistingRequest(requestId);
  }

  private async loadExistingRequest(
    requestId: string,
  ): Promise<void> {

    this.loadingExistingRequest.set(true);
    this.errorMessage.set(null);

    try {
      const firebaseUser =
        this.authService.firebaseUser();

      if (!firebaseUser) {
        this.errorMessage.set(
          'You must be signed in to edit an organization application.',
        );
        return;
      }

      const request =
        await this.applicationService.getRequest(requestId);

      if (!request) {
        this.errorMessage.set(
          'The organization application could not be found.',
        );
        return;
      }

      /*
       * The Firestore rules provide the actual security boundary.
       * This check prevents displaying another user's request
       * even if the component receives an unexpected request ID.
       */
      if (
        request.applicantUserId !== firebaseUser.uid &&
        !this.authService.isAdmin
      ) {
        this.errorMessage.set(
          'You do not have permission to edit this application.',
        );
        return;
      }

      /*
       * Only drafts can be edited by the applicant.
       * Submitted applications move into the review lifecycle.
       */
      if (request.status !== 'draft') {
        this.errorMessage.set(
          'Only draft organization applications can be edited.',
        );
        return;
      }

      this.populateForm(request);

    } catch (error) {

      console.error(
        'Failed to load organization application:',
        error,
      );

      this.errorMessage.set(
        'We could not load the organization application. Please try again.',
      );

    } finally {
      this.blocked.set(this.errorMessage() !== null);
      this.loadingExistingRequest.set(false);
    }
  }

  private populateForm(
    request: OrganizationApplicationRequest,
  ): void {

    this.form.patchValue({
      organizationName:
        request.organizationName,

      organizationType:
        request.organizationType ?? '',

      companyNumber:
        request.companyNumber ?? '',

      website:
        request.website ?? '',

      description:
        request.description ?? '',

      contactName:
        request.contactName,

      contactEmail:
        request.contactEmail,

      contactPhone:
        request.contactPhone ?? '',

      countryCode:
        countryCodeFromText(request.countryCode || request.country) ?? (request.country ? 'other' : 'US'),

      country:
        request.country ?? '',

      businessType:
        request.businessType ?? '',

      niu:
        request.niu ?? '',

      rccm:
        request.rccm ?? '',

      state:
        request.state ?? '',

      city:
        request.city ?? '',
    });

    this.selectedApplications.set(
      new Set(
        request.requestedApplications ?? [],
      ),
    );

    this.currency.set(currencyOfCountry(this.form.controls.countryCode.value));
    this.selectedPackage.set(readPackageWish(request.wantedPackage));
    this.wantedApplications.set(new Set(readWantedApplications(request.wantedApplications)));
    if (this.pricing()) this.keepOffered();
  }

  toggleApplication(
    applicationId: string,
  ): void {

    const current =
      new Set(this.selectedApplications());

    if (current.has(applicationId)) {
      current.delete(applicationId);
    } else {
      current.add(applicationId);
    }

    this.selectedApplications.set(current);
  }

  isApplicationSelected(
    applicationId: string,
  ): boolean {
    if (applicationId === 'learning') {
      return this.learningChoice() !== 'none';
    }

    return this.selectedApplications().has(
      applicationId,
    );
  }

  // ------------------------------------------------------------
  // Learning: Courses, Test Center and/or Virtual Classroom
  //
  // Stored as "learning" (Courses + Test Center, since course final
  // exams run on the Test Center) or "test-center" (Test Center only),
  // plus "virtual-classroom" when chosen.
  // ------------------------------------------------------------

  readonly learningPicker = signal<{ courses: boolean; testCenter: boolean; live: boolean } | null>(null);

  readonly learningChoice = computed<'both' | 'test-center' | 'live' | 'none'>(() => {
    const selected = this.selectedApplications();
    if (selected.has('learning') || selected.has('courses')) {
      return 'both';
    }
    if (selected.has('test-center')) {
      return 'test-center';
    }
    return selected.has('virtual-classroom') ? 'live' : 'none';
  });

  /** "Selected: Courses, Test Center and Virtual Classroom." */
  readonly learningDescription = computed(() => {
    const selected = this.selectedApplications();
    const names = [
      ...(selected.has('learning') || selected.has('courses') ? ['Courses'] : []),
      ...(selected.has('learning') || selected.has('courses') || selected.has('test-center') ? ['Test Center'] : []),
      ...(selected.has('virtual-classroom') ? ['Virtual Classroom'] : []),
    ].map((name) => this.i18n.t(name));

    if (names.length === 0) {
      return 'Courses, the Test Center and the Virtual Classroom. Click to choose.';
    }

    const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} ${this.i18n.t('and')} ${names[names.length - 1]}`;
    return this.i18n.t('Selected: {0}.', [list]);
  });

  openLearningPicker(): void {
    const selected = this.selectedApplications();
    const choice = this.learningChoice();
    this.learningPicker.set({
      courses: choice === 'both' || choice === 'none',
      testCenter: choice !== 'live',
      live: selected.has('virtual-classroom'),
    });
  }

  /** Courses always brings the Test Center. */
  setLearningCourses(courses: boolean): void {
    const picker = this.learningPicker();
    if (picker) {
      this.learningPicker.set({ courses, testCenter: courses ? true : picker.testCenter, live: picker.live });
    }
  }

  applyLearningPicker(): void {
    const picker = this.learningPicker();
    if (!picker) {
      return;
    }

    const next = new Set(this.selectedApplications());
    next.delete('learning');
    next.delete('courses');
    next.delete('test-center');
    next.delete('virtual-classroom');

    if (picker.courses) {
      next.add('learning');
    } else if (picker.testCenter) {
      next.add('test-center');
    }

    if (picker.live) {
      next.add('virtual-classroom');
    }

    this.selectedApplications.set(next);
    this.learningPicker.set(null);
  }

  async save(
    status: 'draft' | 'submitted',
  ): Promise<void> {

    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (status === 'submitted') {
      this.submittingAttempted.set(true);
      this.form.markAllAsTouched();

      if (this.form.invalid) {
        this.errorMessage.set(
          'Please complete all required fields before submitting.',
        );
        return;
      }

      if (this.nothingChosen()) {
        this.errorMessage.set(
          this.packages().length
            ? 'Choose a package or at least one application before submitting.'
            : 'Please select at least one application.',
        );
        return;
      }
    }

    const firebaseUser =
      this.authService.firebaseUser();

    if (!firebaseUser) {
      this.errorMessage.set(
        'You must be signed in to submit an organization application.',
      );
      return;
    }

    this.saving.set(true);

    try {

      const formValue =
        this.form.getRawValue();

   const changes = {
  applicantUserId: firebaseUser.uid,

  organizationName:
    formValue.organizationName.trim(),

  contactName:
    formValue.contactName.trim(),

  contactEmail:
    formValue.contactEmail.trim(),

  requestedApplications:
    Array.from(this.selectedApplications()),

  // Always sent, so that removing a choice from a draft is saved too.
  wantedPackage: this.selectedPackage(),
  wantedApplications: Array.from(this.wantedApplications()),

  status,

  ...(formValue.organizationType.trim()
    ? {
        organizationType:
          formValue.organizationType.trim(),
      }
    : {}),

  ...(formValue.companyNumber.trim()
    ? {
        companyNumber:
          formValue.companyNumber.trim(),
      }
    : {}),

  ...(formValue.website.trim()
    ? {
        website:
          formValue.website.trim(),
      }
    : {}),

  ...(formValue.description.trim()
    ? {
        description:
          formValue.description.trim(),
      }
    : {}),

  ...(formValue.contactPhone.trim()
    ? {
        contactPhone:
          formValue.contactPhone.trim(),
      }
    : {}),

  // A country Zebron serves: its code and English name; another country: the name typed.
  ...(formValue.countryCode && formValue.countryCode !== 'other'
    ? {
        countryCode: formValue.countryCode,
        country: zebronCountry(formValue.countryCode).name,
      }
    : formValue.country.trim()
      ? { country: formValue.country.trim() }
      : {}),

  ...(formValue.businessType
    ? { businessType: formValue.businessType }
    : {}),

  ...(formValue.countryCode === 'CM' && formValue.niu.trim()
    ? { niu: formValue.niu.trim().toUpperCase() }
    : {}),

  ...(formValue.countryCode === 'CM' && formValue.rccm.trim()
    ? { rccm: formValue.rccm.trim().toUpperCase() }
    : {}),

  ...(formValue.state.trim()
    ? {
        state:
          formValue.state.trim(),
      }
    : {}),

  ...(formValue.city.trim()
    ? {
        city:
          formValue.city.trim(),
      }
    : {}),
};

      const existingRequestId =
        this.requestId();

      /*
       * Existing draft:
       *
       * Do NOT send applicantUserId in the update.
       * Firestore rules explicitly prevent an applicant
       * from changing ownership of the application.
       */
      if (existingRequestId) {

        const {
          applicantUserId: _applicantUserId,
          ...updateChanges
        } = changes;

        await this.applicationService.updateRequest(
          existingRequestId,
          updateChanges,
        );

        this.successMessage.set(
          status === 'draft'
            ? 'Your organization application has been saved.'
            : 'Your organization application has been submitted for review.',
        );

        if (status === 'submitted') {

          await this.router.navigate([
            '/organizations/application',
            existingRequestId,
          ]);

        }

        return;
      }

      /*
       * New application.
       */
      const newRequestId =
        await this.applicationService.createRequest(
          changes,
        );

      this.requestId.set(newRequestId);

      this.isEditing.set(true);

      this.successMessage.set(
        status === 'draft'
          ? 'Your organization application has been saved as a draft.'
          : 'Your organization application has been submitted for review.',
      );

      if (status === 'submitted') {

        await this.router.navigate([
          '/organizations/application',
          newRequestId,
        ]);

      } else {

        /*
         * Give the newly-created draft a stable edit URL.
         */
        await this.router.navigate([
          '/organizations/apply',
          newRequestId,
        ]);

      }

    } catch (error) {

      console.error(
        'Failed to save organization application:',
        error,
      );

      this.errorMessage.set(
        'We could not save your organization application. Please try again.',
      );

    } finally {
      this.saving.set(false);
    }
  }
}