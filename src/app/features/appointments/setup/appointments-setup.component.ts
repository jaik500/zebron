import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { currencyForTimeZone, formatMoney } from '../../../core/country/money';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { bookingErrorMessage } from '../booking/booking.service';
import {
  AppointmentOrganization,
  AppointmentService,
  AppointmentSettings,
  AppointmentSetupService,
  AppointmentStaff,
  WeeklyHours,
  defaultSettings,
  newId,
  slugFrom,
} from './appointment-setup.service';
import { StaffNameFieldComponent } from './staff-name-field.component';
import { type StaffPerson, stillNamed } from './staff-people';
import { WeeklyHoursEditorComponent } from './weekly-hours-editor.component';

/**
 * Appointments → Online booking settings (managers, admins and owners):
 * the booking page, opening hours, services and staff.
 * Saved through saveAppointmentSetup (functions/src/appointments).
 */
@Component({
  selector: 'zb-appointments-setup',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatTabsModule,
    RouterLink,
    StaffNameFieldComponent,
    TranslatePipe,
    WeeklyHoursEditorComponent,
  ],
  template: `
    <main class="mt-16 min-h-screen overflow-x-clip bg-slate-50 pb-24">
      <header class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]">
        <div class="mx-auto flex max-w-5xl items-center gap-2 px-3 sm:gap-3 sm:px-6 min-h-8 py-1">
          <a
            [routerLink]="['/partner/org', organizationId, 'dashboard']"
            class="zb-back-nav hidden h-8 w-8 sm:inline-flex shrink-0 items-center justify-center rounded-lg text-white/90 hover:bg-white/15 hover:text-white"
            [attr.aria-label]="'Dashboard' | t"
            [title]="'Dashboard' | t"
          >
            <mat-icon aria-hidden="true">arrow_back</mat-icon>
          </a>
          <div class="min-w-0 flex-1">
            <h1 class="sr-only">{{ 'Online booking settings' | t }}</h1>
            <p class="truncate text-[13px] font-medium text-white">{{ 'Your booking page, opening hours, services and staff.' | t }}</p>
          </div>
          @if (savedSlug()) {
            <a
              [href]="'/book/' + savedSlug()"
              target="_blank"
              rel="noopener"
              [attr.aria-label]="'Open booking page' | t"
              [title]="'Open booking page' | t"
              class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-white/40 px-2 text-sm font-semibold hover:bg-white/15 sm:px-3"
            >
              <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">open_in_new</mat-icon>
              <span class="max-sm:hidden">{{ 'Open booking page' | t }}</span>
            </a>
          }
        </div>
      </header>

      @if (loading()) {
        <div class="flex justify-center py-20"><mat-spinner diameter="40" /></div>
      } @else if (loadError()) {
        <p class="mx-auto mt-10 max-w-xl rounded-lg bg-red-50 p-4 text-sm text-red-800">{{ loadError() | t }}</p>
      } @else {
        <div class="mx-auto max-w-5xl px-3 py-4 sm:px-6" (input)="touch()">
          <!-- Booking link -->
          @if (savedSlug()) {
            <section class="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 sm:mb-4 sm:gap-3 sm:px-4 sm:py-3">
              <mat-icon class="max-sm:hidden text-teal-700">link</mat-icon>
              <div class="min-w-0 flex-1">
                <p class="text-xs font-semibold uppercase tracking-wide text-teal-800">{{ 'Your booking link' | t }}</p>
                <p class="truncate font-mono text-xs text-teal-950 sm:text-sm">{{ bookingUrl() }}</p>
              </div>
              <!-- Phones: the icon only -->
              <button mat-stroked-button type="button" class="max-sm:!min-w-0 max-sm:!px-2" (click)="copyLink()"
                [attr.aria-label]="(copied() ? 'Copied' : 'Copy link') | t" [title]="(copied() ? 'Copied' : 'Copy link') | t">
                <mat-icon class="max-sm:!m-0">{{ copied() ? 'check' : 'content_copy' }}</mat-icon><span class="max-sm:hidden">{{ (copied() ? 'Copied' : 'Copy link') | t }}</span>
              </button>
              @if (!settings().active) {
                <span class="w-full text-xs text-amber-800">{{ 'Online booking is turned off: the page tells customers you are not taking bookings.' | t }}</span>
              }
            </section>
          } @else {
            <section class="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {{ 'Set up your booking page in three steps: your business details and booking address, your hours, then your staff and services. Save, and share your link.' | t }}
            </section>
          }

          <mat-tab-group mat-stretch-tabs="false" animationDuration="0ms" class="rounded-xl border border-slate-200 bg-white">
            <!-- ================= BOOKING PAGE ================= -->
            <mat-tab [label]="'Booking page' | t">
              <div class="grid grid-cols-2 gap-x-2 gap-y-4 p-3 sm:gap-x-4 sm:gap-y-6 sm:p-5">
                <mat-slide-toggle class="col-span-2" [ngModel]="settings().active" (ngModelChange)="patch({ active: $event })">
                  {{ 'Take bookings online' | t }}
                </mat-slide-toggle>
                <mat-form-field appearance="outline" class="col-span-2 sm:col-span-1">
                  <mat-label>{{ 'Business name' | t }}</mat-label>
                  <input matInput required maxlength="120" [ngModel]="settings().businessName" (ngModelChange)="setName($event)" />
                </mat-form-field>
                <mat-form-field appearance="outline" class="col-span-2 sm:col-span-1">
                  <mat-label>{{ 'Booking address' | t }}</mat-label>
                  <span matTextPrefix class="text-gray-500">/book/</span>
                  <input matInput required maxlength="40" [ngModel]="settings().slug" (ngModelChange)="setSlug($event)" />
                  <mat-hint>{{ 'Letters, numbers and dashes. Changing it breaks links you already shared.' | t }}</mat-hint>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'Phone' | t }}</mat-label>
                  <input matInput type="tel" maxlength="40" [ngModel]="settings().phone" (ngModelChange)="patch({ phone: $event })" />
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'Address' | t }}</mat-label>
                  <input matInput maxlength="300" [ngModel]="settings().address" (ngModelChange)="patch({ address: $event })" />
                </mat-form-field>
                <mat-form-field appearance="outline" class="col-span-2">
                  <mat-label>{{ 'Website (optional)' | t }}</mat-label>
                  <input matInput type="text" inputmode="url" maxlength="500" placeholder="www.example.com" data-testid="booking-website-field" [ngModel]="settings().website" (ngModelChange)="patch({ website: $event })" />
                  <mat-hint>{{ 'Customers see Visit our website on the booking page. Leave it empty for no link.' | t }}</mat-hint>
                </mat-form-field>
                <mat-form-field appearance="outline" class="col-span-2">
                  <mat-label>{{ 'About (shown at the top of the booking page)' | t }}</mat-label>
                  <textarea matInput rows="3" maxlength="1000" [ngModel]="settings().about" (ngModelChange)="patch({ about: $event })"></textarea>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'Time zone' | t }}</mat-label>
                  <mat-select [ngModel]="settings().timeZone" (ngModelChange)="patch({ timeZone: $event })">
                    @for (zone of timeZones; track zone) {
                      <mat-option [value]="zone">{{ zone }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'Language of your notices' | t }}</mat-label>
                  <mat-select [ngModel]="settings().language" (ngModelChange)="patch({ language: $event })">
                    <mat-option value="en">{{ 'English' | t }}</mat-option>
                    <mat-option value="fr">{{ 'Français' | t }}</mat-option>
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline" class="col-span-2">
                  <mat-label>{{ 'Email for new booking notices (optional)' | t }}</mat-label>
                  <input matInput type="email" maxlength="200" [ngModel]="settings().notifyEmail" (ngModelChange)="patch({ notifyEmail: $event })" />
                  <mat-hint>{{ 'Sent when Zebron has email room left that day. Bookings always appear in Zebron.' | t }}</mat-hint>
                </mat-form-field>
                <mat-form-field appearance="outline" class="col-span-2">
                  <mat-label>{{ 'Send customer confirmations by' | t }}</mat-label>
                  <mat-select [ngModel]="settings().confirmationChannel" (ngModelChange)="patch({ confirmationChannel: $event })">
                    <mat-option value="email">{{ 'Email (automatic)' | t }}</mat-option>
                    <mat-option value="whatsapp">{{ 'WhatsApp (you send them)' | t }}</mat-option>
                    <mat-option value="both">{{ 'Email and WhatsApp' | t }}</mat-option>
                  </mat-select>
                  <mat-hint>{{ (settings().confirmationChannel === 'whatsapp' ? 'Customers give a phone number and get no emails. Send each message from Bookings with Send on WhatsApp.' : settings().confirmationChannel === 'both' ? 'Emails go out automatically; you can also send WhatsApp messages from Bookings.' : 'Confirmations, changes and reminders are emailed automatically.') | t }}</mat-hint>
                </mat-form-field>
                @if (settings().confirmationChannel !== 'email') {
                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'Your WhatsApp number' | t }}</mat-label>
                    <input matInput type="tel" maxlength="30" placeholder="15145550101" [ngModel]="settings().whatsappNumber" (ngModelChange)="patch({ whatsappNumber: $event })" />
                    <mat-hint>{{ 'With country code. Optional: lets customers save the booking in a chat with you.' | t }}</mat-hint>
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'Customers’ country code' | t }}</mat-label>
                    <span matTextPrefix>+&nbsp;</span>
                    <input matInput inputmode="numeric" maxlength="4" [ngModel]="settings().phoneCountryCode" (ngModelChange)="patch({ phoneCountryCode: $event })" />
                    <mat-hint>{{ 'Added to local numbers, e.g. 1 for Canada and the US.' | t }}</mat-hint>
                  </mat-form-field>
                }

                <h2 class="col-span-2 -mb-2 mt-1 text-base font-semibold text-gray-900">{{ 'Booking rules' | t }}</h2>
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'Minimum notice' | t }}</mat-label>
                  <mat-select [ngModel]="settings().leadMinutes" (ngModelChange)="patch({ leadMinutes: $event })">
                    @for (option of leadOptions; track option.value) {
                      <mat-option [value]="option.value">{{ option.label | t }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'How far ahead people can book' | t }}</mat-label>
                  <mat-select [ngModel]="settings().maxAdvanceDays" (ngModelChange)="patch({ maxAdvanceDays: $event })">
                    @for (option of advanceOptions; track option.value) {
                      <mat-option [value]="option.value">{{ option.label | t }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'Start times every' | t }}</mat-label>
                  <mat-select [ngModel]="settings().stepMinutes" (ngModelChange)="patch({ stepMinutes: $event })">
                    @for (minutes of stepOptions; track minutes) {
                      <mat-option [value]="minutes">{{ minutes }} min</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>{{ 'Customers can cancel or change online up to' | t }}</mat-label>
                  <mat-select [ngModel]="settings().cancellationCutoffHours" (ngModelChange)="patch({ cancellationCutoffHours: $event })">
                    @for (option of cutoffOptions; track option.value) {
                      <mat-option [value]="option.value">{{ option.label | t }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
                <mat-slide-toggle class="col-span-2" [ngModel]="settings().requireApproval" (ngModelChange)="patch({ requireApproval: $event })">
                  {{ 'Approve each booking before it is confirmed' | t }}
                </mat-slide-toggle>
              </div>
            </mat-tab>

            <!-- ================= HOURS ================= -->
            <mat-tab [label]="'Hours' | t">
              <div class="p-4 sm:p-5">
                <p class="mb-3 text-sm text-gray-600">{{ 'When the business is open. Each person can work fewer hours (Staff tab).' | t }}</p>
                <zb-weekly-hours-editor [hours]="settings().businessHours" (hoursChange)="patch({ businessHours: $event })" />

                <h2 class="mb-2 mt-6 text-base font-semibold text-gray-900">{{ 'Closed dates' | t }}</h2>
                <p class="mb-3 text-sm text-gray-600">{{ 'Holidays and other days with no bookings.' | t }}</p>
                <div class="flex flex-wrap items-center gap-2">
                  <input type="date" class="rounded-md border border-gray-300 px-2 py-1.5 text-sm" [min]="today" [(ngModel)]="closureToAdd" [attr.aria-label]="'Date' | t" />
                  <button mat-stroked-button type="button" [disabled]="!closureToAdd" (click)="addClosure()"><mat-icon>add</mat-icon>{{ 'Add' | t }}</button>
                </div>
                <div class="mt-3 flex flex-wrap gap-2">
                  @for (date of settings().closures; track date) {
                    <span class="inline-flex items-center gap-1 rounded-full bg-slate-100 py-1 pl-3 pr-1 text-sm text-slate-800">
                      {{ dateLabel(date) }}
                      <button type="button" class="rounded-full p-0.5 hover:bg-slate-200" (click)="removeClosure(date)" [attr.aria-label]="'Remove' | t">
                        <mat-icon class="!h-4 !w-4 text-base">close</mat-icon>
                      </button>
                    </span>
                  } @empty {
                    <span class="text-sm text-gray-500">{{ 'No closed dates.' | t }}</span>
                  }
                </div>
              </div>
            </mat-tab>

            <!-- ================= STAFF ================= -->
            <mat-tab [label]="('Staff' | t) + ' (' + staff().length + ')'">
              <div class="space-y-3 p-4 sm:p-5">
                <p class="text-sm text-gray-600">{{ 'The people customers book with. Add yourself if you work alone.' | t }}</p>
                @for (member of staff(); track member.id; let index = $index) {
                  <div class="rounded-lg border border-gray-200">
                    <div class="flex items-center gap-2 px-3 py-2">
                      <button type="button" class="flex min-w-0 flex-1 items-center gap-3 text-left" (click)="toggleOpen(member.id)">
                        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-sm font-semibold text-teal-800">{{ initials(member.name) }}</span>
                        <span class="min-w-0">
                          <span class="block truncate font-medium text-gray-900">{{ member.name || ('New person' | t) }}</span>
                          <span class="block truncate text-xs text-gray-500">{{ member.title }}@if (!member.active) { · {{ 'Not taking bookings' | t }} }</span>
                        </span>
                      </button>
                      <button mat-icon-button type="button" [disabled]="index === 0" (click)="move(staff, index, -1)" [attr.aria-label]="'Move up' | t"><mat-icon>arrow_upward</mat-icon></button>
                      <button mat-icon-button type="button" (click)="toggleOpen(member.id)" [attr.aria-label]="'Edit' | t"><mat-icon>{{ open() === member.id ? 'expand_less' : 'expand_more' }}</mat-icon></button>
                    </div>
                    @if (open() === member.id) {
                      <div class="grid grid-cols-2 gap-x-2 gap-y-4 border-t border-gray-100 p-3 sm:gap-x-4 sm:gap-y-5">
                        <zb-staff-name-field class="col-span-2 sm:col-span-1" [name]="member.name" [people]="people()" [state]="peopleState()" [otherEmails]="otherEmails(member)"
                          (nameChange)="typeName(member, $event)" (chosen)="choosePerson(member, $event)" (needed)="loadPeople()" />
                        <mat-form-field appearance="outline" class="col-span-2 sm:col-span-1">
                          <mat-label>{{ 'Title (optional)' | t }}</mat-label>
                          <input matInput maxlength="80" [(ngModel)]="member.title" [placeholder]="'Senior stylist' | t" />
                        </mat-form-field>
                        <mat-form-field appearance="outline" class="col-span-2 sm:col-span-1">
                          <mat-label>{{ 'Photo link (optional, https://…)' | t }}</mat-label>
                          <input matInput maxlength="2048" [(ngModel)]="member.photoUrl" />
                        </mat-form-field>
                        <mat-form-field appearance="outline" class="col-span-2 sm:col-span-1">
                          <mat-label>{{ 'Their Zebron sign-in email (optional)' | t }}</mat-label>
                          <input matInput type="email" maxlength="200" [(ngModel)]="member.email" />
                          <mat-hint>{{ 'Lets staff members see their own bookings. Never shown to customers.' | t }}</mat-hint>
                        </mat-form-field>
                        @if (!member.email.trim()) {
                          <p class="col-span-2 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900" data-testid="staff-not-linked">
                            <mat-icon class="!h-5 !w-5 shrink-0 !text-[20px]" aria-hidden="true">info</mat-icon>
                            <span>{{ 'Not linked to a Zebron account: this person cannot see their appointments and gets no reminder. Choose them in the Name list, or enter their sign-in email.' | t }}</span>
                          </p>
                        }
                        <mat-slide-toggle class="col-span-2" [(ngModel)]="member.active" (change)="touch()">{{ 'Taking bookings' | t }}</mat-slide-toggle>
                        <div class="col-span-2">
                          <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <p class="text-sm font-medium text-gray-800">{{ 'Working hours' | t }}</p>
                            <button mat-button type="button" (click)="member.hours = copyHours(settings().businessHours); touch()">{{ 'Same as business hours' | t }}</button>
                          </div>
                          <zb-weekly-hours-editor [hours]="member.hours" (hoursChange)="member.hours = $event; touch()" />
                        </div>
                        <div class="col-span-2 flex justify-end">
                          <button mat-button color="warn" type="button" (click)="removeStaff(member)"><mat-icon>delete</mat-icon>{{ 'Remove' | t }}</button>
                        </div>
                      </div>
                    }
                  </div>
                }
                <button mat-stroked-button type="button" (click)="addStaff()"><mat-icon>person_add</mat-icon>{{ 'Add a person' | t }}</button>
              </div>
            </mat-tab>

            <!-- ================= SERVICES ================= -->
            <mat-tab [label]="('Services' | t) + ' (' + services().length + ')'">
              <div class="space-y-3 p-4 sm:p-5">
                <p class="text-sm text-gray-600">{{ 'What customers can book, how long it takes and who does it.' | t }}</p>
                @for (service of services(); track service.id; let index = $index) {
                  <div class="rounded-lg border border-gray-200">
                    <div class="flex items-center gap-2 px-3 py-2">
                      <button type="button" class="min-w-0 flex-1 text-left" (click)="toggleOpen(service.id)">
                        <span class="block truncate font-medium text-gray-900">{{ service.name || ('New service' | t) }}</span>
                        <span class="block truncate text-xs text-gray-500">
                          {{ service.durationMinutes }} min@if (service.priceCents) { · {{ price(service) }} }@if (service.category) { · {{ service.category }} }
                          @if (!service.staffIds.length) { · <span class="text-amber-700">{{ 'Nobody offers it yet' | t }}</span> }
                          @if (!service.active) { · {{ 'Hidden from customers' | t }} }
                        </span>
                      </button>
                      <button mat-icon-button type="button" [disabled]="index === 0" (click)="move(services, index, -1)" [attr.aria-label]="'Move up' | t"><mat-icon>arrow_upward</mat-icon></button>
                      <button mat-icon-button type="button" (click)="toggleOpen(service.id)" [attr.aria-label]="'Edit' | t"><mat-icon>{{ open() === service.id ? 'expand_less' : 'expand_more' }}</mat-icon></button>
                    </div>
                    @if (open() === service.id) {
                      <div class="grid grid-cols-2 gap-x-2 gap-y-4 border-t border-gray-100 p-3 sm:gap-x-4 sm:gap-y-5">
                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'Service name' | t }}</mat-label>
                          <input matInput required maxlength="120" [(ngModel)]="service.name" />
                        </mat-form-field>
                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'Category (optional)' | t }}</mat-label>
                          <input matInput maxlength="60" [(ngModel)]="service.category" [placeholder]="'Haircuts' | t" />
                        </mat-form-field>
                        <mat-form-field appearance="outline" class="col-span-2">
                          <mat-label>{{ 'Description (optional)' | t }}</mat-label>
                          <textarea matInput rows="2" maxlength="500" [(ngModel)]="service.description"></textarea>
                        </mat-form-field>
                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'Length (minutes)' | t }}</mat-label>
                          <input matInput type="number" min="5" max="480" step="5" [(ngModel)]="service.durationMinutes" />
                        </mat-form-field>
                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'Clean-up time after (minutes)' | t }}</mat-label>
                          <input matInput type="number" min="0" max="120" step="5" [(ngModel)]="service.bufferMinutes" />
                        </mat-form-field>
                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'Price (0 = not shown)' | t }}</mat-label>
                          <input matInput type="number" min="0" step="0.01" [ngModel]="service.priceCents / 100" (ngModelChange)="service.priceCents = toCents($event)" />
                        </mat-form-field>
                        <mat-form-field appearance="outline">
                          <mat-label>{{ 'Currency' | t }}</mat-label>
                          <mat-select [(ngModel)]="service.currency" (selectionChange)="touch()">
                            @for (currency of currencies; track currency) {
                              <mat-option [value]="currency">{{ currency }}</mat-option>
                            }
                          </mat-select>
                        </mat-form-field>
                        <mat-form-field appearance="outline" class="col-span-2 sm:col-span-1">
                          <mat-label>{{ 'Where it happens' | t }}</mat-label>
                          <mat-select [(ngModel)]="service.location" (selectionChange)="touch()">
                            <mat-option value="in_person">{{ 'In person (your address)' | t }}</mat-option>
                            <mat-option value="phone">{{ 'By phone (you call the customer)' | t }}</mat-option>
                            <mat-option value="video">{{ 'Online (video meeting)' | t }}</mat-option>
                          </mat-select>
                        </mat-form-field>
                        @if (service.location === 'video') {
                          <mat-form-field appearance="outline" class="col-span-2 sm:col-span-1">
                            <mat-label>{{ 'Meeting link (https://…)' | t }}</mat-label>
                            <input matInput maxlength="500" [(ngModel)]="service.meetingUrl" placeholder="https://meet.google.com/…" />
                            <mat-hint>{{ 'Zoom, Google Meet or Teams. Sent in the confirmation and reminder.' | t }}</mat-hint>
                          </mat-form-field>
                        } @else {
                          <span class="max-sm:hidden"></span>
                        }
                        <mat-form-field appearance="outline" class="col-span-2">
                          <mat-label>{{ 'Question for customers (optional)' | t }}</mat-label>
                          <input matInput maxlength="200" [(ngModel)]="service.question" [placeholder]="'What would you like help with?' | t" />
                        </mat-form-field>
                        @if (service.question.trim()) {
                          <mat-checkbox class="col-span-2" [(ngModel)]="service.questionRequired" (change)="touch()">{{ 'Customers must answer' | t }}</mat-checkbox>
                        }
                        <div class="col-span-2">
                          <p class="mb-1 text-sm font-medium text-gray-800">{{ 'Who offers it' | t }}</p>
                          @for (member of staff(); track member.id) {
                            <mat-checkbox [checked]="service.staffIds.includes(member.id)" (change)="toggleStaff(service, member.id, $event.checked)">
                              {{ member.name || ('New person' | t) }}
                            </mat-checkbox>
                          } @empty {
                            <p class="text-sm text-amber-800">{{ 'Add people in the Staff tab first.' | t }}</p>
                          }
                        </div>
                        <mat-slide-toggle class="col-span-2" [(ngModel)]="service.active" (change)="touch()">{{ 'Show on the booking page' | t }}</mat-slide-toggle>
                        <div class="col-span-2 flex justify-end">
                          <button mat-button color="warn" type="button" (click)="removeService(service)"><mat-icon>delete</mat-icon>{{ 'Remove' | t }}</button>
                        </div>
                      </div>
                    }
                  </div>
                }
                <button mat-stroked-button type="button" (click)="addService()"><mat-icon>add</mat-icon>{{ 'Add a service' | t }}</button>
              </div>
            </mat-tab>
          </mat-tab-group>
        </div>

        <!-- Save bar -->
        <div class="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur">
          <div class="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 sm:px-6">
            <p class="min-w-0 flex-1 truncate text-sm" [class]="saveError() ? 'text-red-700' : 'text-gray-600'" role="status">
              {{ (saveError() || (changed() ? 'You have unsaved changes.' : savedMessage())) | t }}
            </p>
            <button mat-flat-button color="primary" type="button" [disabled]="saving() || !changed()" (click)="save()">
              {{ (saving() ? 'Saving…' : 'Save') | t }}
            </button>
          </div>
        </div>
      }
    </main>
  `,
})
export class AppointmentsSetupComponent {
  private readonly setup = inject(AppointmentSetupService);
  private readonly i18n = inject(I18nService);
  protected readonly organizationId = inject(ActivatedRoute).snapshot.paramMap.get('organizationId') ?? '';

  protected readonly loading = signal(true);
  protected readonly loadError = signal('');
  protected readonly settings = signal<AppointmentSettings>(defaultSettings());
  protected readonly staff = signal<AppointmentStaff[]>([]);
  protected readonly services = signal<AppointmentService[]>([]);
  protected readonly savedSlug = signal('');
  protected readonly changed = signal(false);
  protected readonly saving = signal(false);
  protected readonly saveError = signal('');
  protected readonly savedMessage = signal('');
  protected readonly open = signal('');
  protected readonly copied = signal(false);
  /** The organization's staff, for the Name list: read once, when it is first opened. */
  protected readonly people = signal<readonly StaffPerson[]>([]);
  private readonly chosenPeople = new WeakMap<AppointmentStaff, StaffPerson>();
  protected readonly peopleState = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
  /** The booking address follows the business name until it's edited by hand. */
  private slugTouched = false;
  protected closureToAdd = '';

  protected readonly today = new Date().toISOString().slice(0, 10);
  protected readonly bookingUrl = computed(() => (typeof location === 'undefined' ? '' : `${location.origin}/book/${this.savedSlug()}`));

  protected readonly timeZones = timeZoneList();
  protected readonly stepOptions = [5, 10, 15, 20, 30, 60];
  protected readonly currencies = ['USD', 'CAD', 'EUR', 'GBP', 'XOF', 'XAF', 'NGN', 'GHS', 'KES', 'ZAR'];
  protected readonly leadOptions = [
    { value: 0, label: 'No notice' },
    { value: 30, label: '30 minutes' },
    { value: 60, label: '1 hour' },
    { value: 120, label: '2 hours' },
    { value: 240, label: '4 hours' },
    { value: 720, label: '12 hours' },
    { value: 1440, label: '1 day' },
    { value: 2880, label: '2 days' },
  ];
  protected readonly advanceOptions = [
    { value: 7, label: '1 week' },
    { value: 14, label: '2 weeks' },
    { value: 30, label: '30 days' },
    { value: 60, label: '60 days' },
    { value: 90, label: '90 days' },
    { value: 180, label: '6 months' },
    { value: 365, label: '1 year' },
  ];
  protected readonly cutoffOptions = [
    { value: 0, label: 'The appointment time' },
    { value: 2, label: '2 hours before' },
    { value: 12, label: '12 hours before' },
    { value: 24, label: '24 hours before' },
    { value: 48, label: '48 hours before' },
    { value: 72, label: '3 days before' },
  ];

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const result = await this.setup.load(this.organizationId);
      this.apply(result.settings, result.staff, result.services, result.organization);
      this.slugTouched = !!result.settings?.slug;
    } catch (error) {
      this.loadError.set(bookingErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  private apply(settings: AppointmentSettings | null, staff: AppointmentStaff[], services: AppointmentService[], organization?: AppointmentOrganization): void {
    this.settings.set(settings ? { ...defaultSettings(), ...settings } : defaultSettings(organization));
    this.savedSlug.set(settings?.slug ?? '');
    this.staff.set(staff.map((member) => ({ ...member, email: member.email ?? '', hours: this.copyHours(member.hours) })));
    // Services saved before locations and questions existed get the defaults.
    this.services.set(services.map((service) => ({
      ...service,
      location: service.location ?? 'in_person',
      meetingUrl: service.meetingUrl ?? '',
      question: service.question ?? '',
      questionRequired: service.questionRequired ?? false,
      staffIds: [...service.staffIds],
    })));
    this.changed.set(false);
  }

  protected touch(): void {
    this.changed.set(true);
    this.saveError.set('');
    this.savedMessage.set('');
  }

  protected patch(changes: Partial<AppointmentSettings>): void {
    this.settings.update((settings) => ({ ...settings, ...changes }));
    this.touch();
  }

  protected setName(name: string): void {
    this.patch(this.slugTouched ? { businessName: name } : { businessName: name, slug: slugFrom(name) });
  }

  protected setSlug(slug: string): void {
    this.slugTouched = true;
    this.patch({ slug: slugFrom(slug) });
  }

  protected addClosure(): void {
    const date = this.closureToAdd;
    if (!date || this.settings().closures.includes(date)) return;
    this.patch({ closures: [...this.settings().closures, date].sort() });
    this.closureToAdd = '';
  }

  protected removeClosure(date: string): void {
    this.patch({ closures: this.settings().closures.filter((item) => item !== date) });
  }

  protected dateLabel(date: string): string {
    const [year, month, day] = date.split('-').map(Number);
    return new Intl.DateTimeFormat(this.i18n.language() === 'fr' ? 'fr-CA' : 'en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(Date.UTC(year, month - 1, day, 12));
  }

  protected toggleOpen(id: string): void {
    this.open.set(this.open() === id ? '' : id);
  }

  protected copyHours(hours: WeeklyHours): WeeklyHours {
    return JSON.parse(JSON.stringify(hours ?? {})) as WeeklyHours;
  }

  protected addStaff(): void {
    const member: AppointmentStaff = { id: newId('s'), name: '', title: '', photoUrl: '', hours: this.copyHours(this.settings().businessHours), active: true, order: this.staff().length, email: '' };
    this.staff.update((list) => [...list, member]);
    // With one service and the first person, they offer it.
    this.open.set(member.id);
    this.touch();
  }

  protected async loadPeople(): Promise<void> {
    if (this.peopleState() === 'loading' || this.peopleState() === 'ready') return;
    this.peopleState.set('loading');
    try {
      this.people.set(await this.setup.people(this.organizationId));
      this.peopleState.set('ready');
    } catch {
      this.peopleState.set('error');
    }
  }

  /** Another name typed over somebody chosen: the line must not stay linked to that person's account. */
  protected typeName(member: AppointmentStaff, name: string): void {
    member.name = name;
    const person = this.chosenPeople.get(member);
    if (person && member.email === person.email && !stillNamed(person, name)) member.email = '';
  }

  protected choosePerson(member: AppointmentStaff, person: StaffPerson): void {
    this.chosenPeople.set(member, person);
    member.name = person.name;
    member.email = person.email;
    this.touch();
  }

  protected otherEmails(member: AppointmentStaff): string[] {
    return this.staff().filter((item) => item !== member && item.email.trim()).map((item) => item.email);
  }

  protected removeStaff(member: AppointmentStaff): void {
    this.staff.update((list) => list.filter((item) => item.id !== member.id));
    this.services().forEach((service) => (service.staffIds = service.staffIds.filter((id) => id !== member.id)));
    this.services.update((list) => [...list]);
    this.touch();
  }

  protected addService(): void {
    const service: AppointmentService = {
      id: newId('v'),
      name: '',
      description: '',
      category: '',
      durationMinutes: 30,
      bufferMinutes: 0,
      priceCents: 0,
      currency: this.services()[0]?.currency ?? currencyForTimeZone(this.settings().timeZone),
      // Everyone offers a new service until changed.
      staffIds: this.staff().map((member) => member.id),
      active: true,
      order: this.services().length,
      location: 'in_person',
      meetingUrl: '',
      question: '',
      questionRequired: false,
    };
    this.services.update((list) => [...list, service]);
    this.open.set(service.id);
    this.touch();
  }

  protected removeService(service: AppointmentService): void {
    this.services.update((list) => list.filter((item) => item.id !== service.id));
    this.touch();
  }

  protected toggleStaff(service: AppointmentService, staffId: string, checked: boolean): void {
    service.staffIds = checked ? [...service.staffIds, staffId] : service.staffIds.filter((id) => id !== staffId);
    this.services.update((list) => [...list]);
    this.touch();
  }

  protected move<T>(list: { (): T[]; update(updater: (value: T[]) => T[]): void }, index: number, offset: number): void {
    list.update((items) => {
      const next = [...items];
      const [item] = next.splice(index, 1);
      next.splice(Math.max(0, index + offset), 0, item);
      return next;
    });
    this.touch();
  }

  protected toCents(value: unknown): number {
    const number = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(number) && number > 0 ? Math.round(number * 100) : 0;
  }

  protected price(service: AppointmentService): string {
    return formatMoney(service.priceCents / 100, service.currency, this.i18n.language());
  }

  protected initials(name: string): string {
    return name.split(/\s+/).map((part) => part[0] ?? '').join('').slice(0, 2).toUpperCase() || '?';
  }

  protected async copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.bookingUrl());
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      // Clipboard blocked: the link is shown on the page.
    }
  }

  protected async save(): Promise<void> {
    const settings = this.settings();
    if (!settings.businessName.trim()) return this.saveError.set('Enter the business name.');
    if (settings.slug.length < 3) return this.saveError.set('Choose a booking address of at least 3 letters or numbers.');
    if (this.staff().some((member) => !member.name.trim())) return this.saveError.set('Give every person a name (Staff tab).');
    if (this.services().some((service) => !service.name.trim())) return this.saveError.set('Give every service a name (Services tab).');
    // Online services need their meeting link: it goes in the confirmation.
    if (this.services().some((service) => service.location === 'video' && !/^https:\/\/\S+$/.test(service.meetingUrl.trim()))) {
      return this.saveError.set('Add a meeting link starting with https:// to every online service (Services tab).');
    }

    this.saving.set(true);
    this.saveError.set('');
    try {
      const result = await this.setup.save(this.organizationId, {
        settings: { ...settings, businessName: settings.businessName.trim() },
        staff: this.staff().map((member, order) => ({ ...member, name: member.name.trim(), order })),
        services: this.services().map((service, order) => ({ ...service, name: service.name.trim(), order })),
      });
      this.apply(result.settings, result.staff, result.services);
      this.slugTouched = true;
      this.savedMessage.set('Saved.');
    } catch (error) {
      this.saveError.set(bookingErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}

/** Every time zone the browser knows (falls back to a short list). */
function timeZoneList(): string[] {
  try {
    const zones = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.('timeZone');
    if (zones?.length) return zones;
  } catch {
    // Older browsers.
  }
  return ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Toronto', 'America/Vancouver', 'Europe/London', 'Europe/Paris', 'Africa/Lagos', 'Africa/Abidjan', 'Africa/Douala', 'Africa/Nairobi', 'Africa/Johannesburg'];
}
