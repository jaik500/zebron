import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { AuthService } from '../../../core/services/auth.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { BookingLanguageComponent } from './booking-language.component';
import { BookingPage, BookingResult, BookingService, BookingStaff, GuestDetails, ServiceLocation, bookingErrorMessage } from './booking.service';
import { calendarFile, differentTimeZone, downloadCalendarFile, durationOf, priceOf, whenOf } from './booking-time';
import { SlotPickerComponent } from './slot-picker.component';

type Step = 'service' | 'staff' | 'time' | 'details' | 'done';

/**
 * Appointments: the public booking page, /book/{address}.
 * Guests choose a service, a person (or anyone), a time, then give their
 * name, email and phone. No account needed.
 */
@Component({
  selector: 'zb-booking-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    RouterLink,
    TranslatePipe,
    BookingLanguageComponent,
    SlotPickerComponent,
  ],
  template: `
    <div class="min-h-screen bg-slate-50">
      @if (loading()) {
        <div class="flex justify-center py-24"><mat-spinner diameter="40" /></div>
      } @else if (pageError()) {
        <div class="mx-auto max-w-md px-4 py-24 text-center">
          <mat-icon class="!h-12 !w-12 text-5xl text-slate-400">event_busy</mat-icon>
          <p class="mt-4 text-lg text-slate-700">{{ pageError() | t }}</p>
        </div>
      } @else if (page(); as page) {
        <!-- Business header -->
        <header class="bg-teal-800 text-white">
          <div class="mx-auto flex max-w-5xl items-center gap-3 px-4 py-4">
            @if (page.business.logoUrl) {
              <img loading="lazy" decoding="async" [src]="page.business.logoUrl" alt="" class="h-11 w-11 shrink-0 rounded-lg bg-white object-contain p-1" />
            }
            <div class="min-w-0 flex-1">
              <h1 class="truncate text-lg font-semibold sm:text-xl">{{ page.business.name }}</h1>
              @if (page.business.address) {
                <p class="truncate text-xs text-teal-100 sm:text-sm">{{ page.business.address }}</p>
              }
            </div>
            @if (page.business.phone) {
              <a mat-icon-button [href]="'tel:' + page.business.phone" class="!text-white" [attr.aria-label]="'Call' | t">
                <mat-icon>call</mat-icon>
              </a>
            }
            <zb-booking-language />
          </div>
        </header>

        <div class="mx-auto grid max-w-5xl gap-4 px-3 py-4 sm:px-4 lg:grid-cols-[1fr_300px] lg:py-6">
          <main class="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            @if (step() !== 'service' && step() !== 'done') {
              <button mat-button type="button" class="!-ml-2 !mb-1" (click)="back()">
                <mat-icon>arrow_back</mat-icon>{{ 'Back' | t }}
              </button>
            }

            @switch (step()) {
              @case ('service') {
                <h2 class="mb-3 text-lg font-semibold text-slate-900">{{ 'Choose a service' | t }}</h2>
                @if (page.business.about) {
                  <p class="mb-4 whitespace-pre-line text-sm text-slate-600">{{ page.business.about }}</p>
                }
                @if (!page.services.length) {
                  <p class="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">{{ 'No services can be booked online right now.' | t }}</p>
                }
                @for (group of serviceGroups(); track group.category) {
                  @if (group.category) {
                    <p class="mb-1.5 mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">{{ group.category }}</p>
                  }
                  <div class="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    @for (service of group.services; track service.id) {
                      <button type="button" (click)="chooseService(service.id)" class="flex w-full items-start gap-3 p-3 text-left transition hover:bg-teal-50">
                        <div class="min-w-0 flex-1">
                          <p class="font-medium text-slate-900">{{ service.name }}</p>
                          @if (service.description) {
                            <p class="mt-0.5 line-clamp-2 text-sm text-slate-600">{{ service.description }}</p>
                          }
                          <p class="mt-1 flex items-center gap-1 text-xs text-slate-500">
                            {{ duration(service.durationMinutes) }}
                            @if (service.location !== 'in_person') {
                              · <mat-icon class="!h-3.5 !w-3.5 text-[14px]" aria-hidden="true">{{ locationIcon(service.location) }}</mat-icon>{{ locationLabel(service.location) | t }}
                            }
                          </p>
                        </div>
                        @if (price(service.priceCents, service.currency); as amount) {
                          <span class="shrink-0 text-sm font-semibold text-slate-800">{{ amount }}</span>
                        }
                        <mat-icon class="shrink-0 text-slate-400">chevron_right</mat-icon>
                      </button>
                    }
                  </div>
                }
              }

              @case ('staff') {
                <h2 class="mb-3 text-lg font-semibold text-slate-900">{{ 'Choose a person' | t }}</h2>
                <div class="grid gap-2 sm:grid-cols-2">
                  <button type="button" (click)="chooseStaff('any')" class="flex items-center gap-3 rounded-lg border border-slate-200 p-3 text-left transition hover:border-teal-600 hover:bg-teal-50">
                    <span class="flex h-11 w-11 items-center justify-center rounded-full bg-teal-100 text-teal-800"><mat-icon>groups</mat-icon></span>
                    <span>
                      <span class="block font-medium text-slate-900">{{ 'Anyone available' | t }}</span>
                      <span class="block text-xs text-slate-500">{{ 'Most choice of times' | t }}</span>
                    </span>
                  </button>
                  @for (member of serviceStaff(); track member.id) {
                    <button type="button" (click)="chooseStaff(member.id)" class="flex items-center gap-3 rounded-lg border border-slate-200 p-3 text-left transition hover:border-teal-600 hover:bg-teal-50">
                      @if (member.photoUrl) {
                        <img loading="lazy" decoding="async" [src]="member.photoUrl" alt="" class="h-11 w-11 rounded-full object-cover" />
                      } @else {
                        <span class="flex h-11 w-11 items-center justify-center rounded-full bg-slate-200 font-semibold text-slate-700">{{ initials(member) }}</span>
                      }
                      <span class="min-w-0">
                        <span class="block truncate font-medium text-slate-900">{{ member.name }}</span>
                        @if (member.title) {
                          <span class="block truncate text-xs text-slate-500">{{ member.title }}</span>
                        }
                      </span>
                    </button>
                  }
                </div>
              }

              @case ('time') {
                <h2 class="mb-3 text-lg font-semibold text-slate-900">{{ 'Choose a time' | t }}</h2>
                <zb-slot-picker
                  [slug]="page.business.slug"
                  [serviceId]="serviceId()"
                  [staffId]="staffId()"
                  [timeZone]="page.business.timeZone"
                  [maxAdvanceDays]="page.business.maxAdvanceDays"
                  [(selected)]="start"
                  [(date)]="date"
                />
                @if (otherZone()) {
                  <p class="mt-3 flex items-center gap-1 text-xs text-slate-500">
                    <mat-icon class="!h-4 !w-4 text-base">schedule</mat-icon>
                    {{ 'Times are shown in the business’s time zone ({0}).' | t: [page.business.timeZone] }}
                  </p>
                }
                <div class="mt-5 flex justify-end">
                  <button mat-flat-button color="primary" type="button" [disabled]="!start()" (click)="goToDetails()">{{ 'Continue' | t }}</button>
                </div>
              }

              @case ('details') {
                <h2 class="mb-4 text-lg font-semibold text-slate-900">{{ 'Your details' | t }}</h2>
                <!-- gap-4: form fields here have no space kept for hints (subscriptSizing
                     dynamic), so without it each floating label sits on the field above. -->
                <form #form="ngForm" (ngSubmit)="form.valid && submit()" class="grid gap-4">
                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'Name' | t }}</mat-label>
                    <input matInput name="name" [(ngModel)]="guest.name" required maxlength="100" autocomplete="name" />
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>{{ (byWhatsApp() ? 'Email (optional)' : 'Email') | t }}</mat-label>
                    <input matInput type="email" name="email" [(ngModel)]="guest.email" [required]="!byWhatsApp()" email maxlength="200" autocomplete="email" />
                    @if (!byWhatsApp()) {
                      <mat-hint>{{ 'We’ll send your confirmation here.' | t }}</mat-hint>
                    }
                  </mat-form-field>
                  <mat-form-field appearance="outline">
                    <mat-label>{{ (phoneRequired() ? (byWhatsApp() ? 'WhatsApp number' : 'Phone') : 'Phone (optional)') | t }}</mat-label>
                    <input matInput type="tel" name="phone" [(ngModel)]="guest.phone" maxlength="40" autocomplete="tel" [required]="phoneRequired()" />
                    @if (selectedService()?.location === 'phone') {
                      <mat-hint>{{ 'This appointment is a phone call: we’ll call you at this number.' | t }}</mat-hint>
                    } @else if (byWhatsApp()) {
                      <mat-hint>{{ 'We’ll confirm on WhatsApp. Include your country code if you’re abroad.' | t }}</mat-hint>
                    }
                  </mat-form-field>
                  @if (selectedService()?.question; as question) {
                    <mat-form-field appearance="outline">
                      <mat-label>{{ question }}</mat-label>
                      <textarea matInput name="answer" [(ngModel)]="answer" rows="2" maxlength="1000" [required]="!!selectedService()?.questionRequired"></textarea>
                      @if (!selectedService()?.questionRequired) {
                        <mat-hint>{{ 'Optional' | t }}</mat-hint>
                      }
                    </mat-form-field>
                  }
                  <mat-form-field appearance="outline">
                    <mat-label>{{ 'Notes for the business (optional)' | t }}</mat-label>
                    <textarea matInput name="notes" [(ngModel)]="notes" rows="2" maxlength="500"></textarea>
                  </mat-form-field>
                  @if (submitError()) {
                    <p class="rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">{{ submitError() | t }}</p>
                  }
                  <p class="text-xs text-slate-500">
                    {{ 'You can cancel or change your appointment online up to {0} hours before it.' | t: [page.business.cancellationCutoffHours] }}
                  </p>
                  <div class="flex justify-end">
                    <button mat-flat-button color="primary" type="submit" [disabled]="submitting()">
                      @if (submitting()) { <mat-spinner diameter="18" class="mr-2 inline-block" /> }
                      {{ 'Book appointment' | t }}
                    </button>
                  </div>
                </form>
              }

              @case ('done') {
                @if (result(); as done) {
                  <div class="py-4 text-center">
                    <span class="mx-auto flex h-14 w-14 items-center justify-center rounded-full" [class]="done.status === 'confirmed' ? 'bg-teal-100 text-teal-700' : 'bg-amber-100 text-amber-700'">
                      <mat-icon class="!h-8 !w-8 text-3xl">{{ done.status === 'confirmed' ? 'check' : 'hourglass_top' }}</mat-icon>
                    </span>
                    <h2 class="mt-3 text-xl font-semibold text-slate-900">
                      {{ (done.status === 'confirmed' ? 'You’re booked!' : 'Request sent') | t }}
                    </h2>
                    <p class="mt-1 text-sm text-slate-600">
                      @if (byWhatsApp()) {
                        {{ (done.status === 'confirmed' ? '{1} will send your confirmation on WhatsApp to {0}.' : '{1} will confirm your appointment on WhatsApp at {0}.') | t: [guest.phone, page.business.name] }}
                      } @else {
                        {{ (done.status === 'confirmed' ? 'A confirmation is on its way to {0}.' : '{1} will confirm your appointment by email at {0}.') | t: [guest.email, page.business.name] }}
                      }
                    </p>
                  </div>
                  <dl class="mx-auto mt-2 max-w-sm space-y-2 rounded-lg bg-slate-50 p-4 text-sm">
                    <div><dt class="text-slate-500">{{ 'Service' | t }}</dt><dd class="font-medium text-slate-900">{{ done.serviceName }}</dd></div>
                    @if (done.staffName) {
                      <div><dt class="text-slate-500">{{ 'With' | t }}</dt><dd class="font-medium text-slate-900">{{ done.staffName }}</dd></div>
                    }
                    <div><dt class="text-slate-500">{{ 'When' | t }}</dt><dd class="font-medium text-slate-900">{{ when(done.start) }}</dd></div>
                    @if (done.location === 'phone') {
                      <div><dt class="text-slate-500">{{ 'Where' | t }}</dt><dd class="font-medium text-slate-900">{{ 'By phone: we’ll call you at {0}.' | t: [guest.phone] }}</dd></div>
                    } @else if (done.location === 'video') {
                      <div><dt class="text-slate-500">{{ 'Where' | t }}</dt><dd class="font-medium text-slate-900">
                        @if (done.meetingUrl) {
                          {{ 'Online' | t }}: <a [href]="done.meetingUrl" target="_blank" rel="noopener" class="break-all text-teal-700 underline">{{ done.meetingUrl }}</a>
                        } @else {
                          {{ 'Online: the meeting link will be sent before the appointment.' | t }}
                        }
                      </dd></div>
                    } @else if (page.business.address) {
                      <div><dt class="text-slate-500">{{ 'Where' | t }}</dt><dd class="font-medium text-slate-900">{{ page.business.address }}</dd></div>
                    }
                  </dl>
                  <div class="mt-5 flex flex-wrap justify-center gap-2">
                    <button mat-stroked-button type="button" (click)="addToCalendar(done)"><mat-icon>event</mat-icon>{{ 'Add to calendar' | t }}</button>
                    @if (page.business.whatsappNumber) {
                      <a mat-stroked-button [href]="whatsappLink(done)" target="_blank" rel="noopener" class="!border-[#25D366] !text-[#128C7E]">
                        <mat-icon>chat</mat-icon>{{ 'Save to WhatsApp' | t }}
                      </a>
                    }
                    <a mat-stroked-button [routerLink]="manageLink(done)" [queryParams]="{ t: done.manageToken }"><mat-icon>edit_calendar</mat-icon>{{ 'Cancel or change' | t }}</a>
                  </div>
                  <div class="mt-4 text-center">
                    <button mat-button type="button" (click)="restart()">{{ 'Book another appointment' | t }}</button>
                  </div>
                }
              }
            }
          </main>

          <!-- Summary -->
          @if (step() !== 'done' && selectedService(); as service) {
            <aside class="h-fit rounded-xl border border-slate-200 bg-white p-4 text-sm lg:sticky lg:top-4">
              <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{{ 'Your appointment' | t }}</p>
              <p class="font-medium text-slate-900">{{ service.name }}</p>
              <p class="text-slate-600">{{ duration(service.durationMinutes) }}@if (price(service.priceCents, service.currency); as amount) { · {{ amount }} }</p>
              @if (service.location !== 'in_person') {
                <p class="mt-1 flex items-center gap-1 text-slate-600"><mat-icon class="!h-4 !w-4 text-base" aria-hidden="true">{{ locationIcon(service.location) }}</mat-icon>{{ locationLabel(service.location) | t }}</p>
              }
              @if (step() !== 'staff' && staffName()) {
                <p class="mt-2 text-slate-600">{{ 'With {0}' | t: [staffName()] }}</p>
              }
              @if (start(); as chosen) {
                <p class="mt-2 font-medium text-teal-800">{{ when(chosen) }}</p>
              }
            </aside>
          }
        </div>

        <footer class="py-6 text-center text-xs text-slate-400">
          {{ 'Online booking by' | t }} <a routerLink="/" class="font-medium text-slate-500 hover:underline">Zebron</a>
        </footer>
      }
    </div>
  `,
})
export class BookingPageComponent {
  private readonly booking = inject(BookingService);
  private readonly i18n = inject(I18nService);
  private readonly title = inject(Title);
  private readonly slug = inject(ActivatedRoute).snapshot.paramMap.get('slug') ?? '';

  protected readonly page = signal<BookingPage | null>(null);
  protected readonly loading = signal(true);
  protected readonly pageError = signal('');

  protected readonly step = signal<Step>('service');
  protected readonly serviceId = signal('');
  protected readonly staffId = signal('any');
  protected readonly start = signal<number | null>(null);
  protected readonly date = signal('');

  protected guest: GuestDetails = { name: '', email: '', phone: '' };
  protected notes = '';
  protected answer = '';
  private detailsShownAt = 0;
  private readonly auth = inject(AuthService);
  protected readonly submitting = signal(false);
  protected readonly submitError = signal('');
  protected readonly result = signal<BookingResult | null>(null);

  protected readonly selectedService = computed(() => this.page()?.services.find((service) => service.id === this.serviceId()) ?? null);
  protected readonly serviceStaff = computed(() => {
    const service = this.selectedService();
    return (this.page()?.staff ?? []).filter((member) => service?.staffIds.includes(member.id));
  });
  protected readonly staffName = computed(() => {
    if (this.staffId() === 'any') return this.serviceStaff().length === 1 ? this.serviceStaff()[0].name : '';
    return this.page()?.staff.find((member) => member.id === this.staffId())?.name ?? '';
  });
  protected readonly serviceGroups = computed(() => {
    const groups = new Map<string, BookingPage['services']>();
    for (const service of this.page()?.services ?? []) {
      groups.set(service.category, [...(groups.get(service.category) ?? []), service]);
    }
    return [...groups].map(([category, services]) => ({ category, services }));
  });
  /** The business confirms on WhatsApp: phone required, email optional. */
  protected readonly byWhatsApp = computed(() => this.page()?.business.confirmationChannel === 'whatsapp');
  protected readonly phoneRequired = computed(() => this.selectedService()?.location === 'phone' || this.byWhatsApp());
  protected readonly otherZone = computed(() => differentTimeZone(this.page()?.business.timeZone ?? ''));

  constructor() {
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const page = await this.booking.page(this.slug);
      this.page.set(page);
      this.title.setTitle(`${page.business.name} · ${this.i18n.t('Book an appointment')}`);
    } catch (error) {
      this.pageError.set(bookingErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected chooseService(id: string): void {
    this.serviceId.set(id);
    this.start.set(null);
    // One person: nothing to choose.
    if (this.serviceStaff().length <= 1) {
      this.staffId.set('any');
      this.step.set('time');
    } else {
      this.step.set('staff');
    }
    this.scrollUp();
  }

  protected chooseStaff(id: string): void {
    this.staffId.set(id);
    this.start.set(null);
    this.step.set('time');
    this.scrollUp();
  }

  protected goToDetails(): void {
    // Signed in: fill in their name and email (they can change them).
    const account = this.auth.firebaseUser();
    if (account) {
      this.guest.name ||= (this.auth.user()?.displayName || account.displayName || '').trim();
      this.guest.email ||= (account.email || '').trim();
    }
    this.detailsShownAt = Date.now();
    this.submitError.set('');
    this.step.set('details');
    this.scrollUp();
  }

  protected back(): void {
    const step = this.step();
    if (step === 'details') this.step.set('time');
    else if (step === 'time') this.step.set(this.serviceStaff().length > 1 ? 'staff' : 'service');
    else this.step.set('service');
  }

  protected async submit(): Promise<void> {
    const page = this.page();
    const start = this.start();
    if (!page || !start || this.submitting()) return;
    this.submitting.set(true);
    this.submitError.set('');
    try {
      const result = await this.booking.book({
        slug: page.business.slug,
        serviceId: this.serviceId(),
        staffId: this.staffId(),
        start,
        customer: { name: this.guest.name.trim(), email: this.guest.email.trim(), phone: this.guest.phone.trim() },
        notes: this.notes.trim(),
        answer: this.answer.trim(),
        language: this.i18n.language(),
        elapsedMs: Date.now() - this.detailsShownAt,
      });
      this.result.set(result);
      this.step.set('done');
      this.scrollUp();
    } catch (error) {
      this.submitError.set(bookingErrorMessage(error));
      // The time was taken meanwhile: back to the times.
      if (/just taken/.test(this.submitError())) {
        this.start.set(null);
        this.step.set('time');
      }
    } finally {
      this.submitting.set(false);
    }
  }

  protected restart(): void {
    this.result.set(null);
    this.serviceId.set('');
    this.staffId.set('any');
    this.start.set(null);
    this.notes = '';
    this.answer = '';
    this.step.set('service');
  }

  /**
   * A chat with the business on WhatsApp, with the booking written in:
   * the customer keeps it (and their cancel/change link) in WhatsApp.
   */
  protected whatsappLink(done: BookingResult): string {
    const business = this.page()?.business;
    if (!business?.whatsappNumber) return '';
    const manage = typeof location === 'undefined' ? '' : `${location.origin}/book/${business.slug}/manage/${done.appointmentId}?t=${done.manageToken}`;
    const text = [
      this.i18n.t('Hello {0}, I booked an appointment:', [business.name]),
      `${done.serviceName}${done.staffName ? ` · ${done.staffName}` : ''}`,
      this.when(done.start),
      this.guest.name,
      '',
      `${this.i18n.t('Cancel or change')}: ${manage}`,
    ].join('\n');
    return `https://wa.me/${business.whatsappNumber}?text=${encodeURIComponent(text)}`;
  }

  protected manageLink(done: BookingResult): string[] {
    return ['/book', this.page()?.business.slug ?? '', 'manage', done.appointmentId];
  }

  protected addToCalendar(done: BookingResult): void {
    const business = this.page()?.business;
    downloadCalendarFile(
      calendarFile({
        title: `${done.serviceName} · ${done.businessName}`,
        start: done.start,
        end: done.end,
        location: done.location === 'video' ? done.meetingUrl : done.location === 'phone' ? this.i18n.t('By phone') : business?.address ?? '',
        description: [done.staffName ? `${this.i18n.t('With')} ${done.staffName}` : '', business?.phone ?? ''].filter(Boolean).join('\n'),
        uid: done.appointmentId,
      }),
      'appointment.ics',
    );
  }

  protected locationIcon(location: ServiceLocation): string {
    return location === 'phone' ? 'call' : location === 'video' ? 'videocam' : 'storefront';
  }

  protected locationLabel(location: ServiceLocation): string {
    return location === 'phone' ? 'By phone' : location === 'video' ? 'Online' : 'In person';
  }

  protected when(start: number): string {
    return whenOf(start, this.page()?.business.timeZone ?? 'UTC', this.i18n.language());
  }

  protected duration(minutes: number): string {
    return durationOf(minutes);
  }

  protected price(cents: number, currency: string): string {
    return priceOf(cents, currency, this.i18n.language());
  }

  protected initials(member: BookingStaff): string {
    return member.name.split(/\s+/).map((part) => part[0] ?? '').join('').slice(0, 2).toUpperCase();
  }

  private scrollUp(): void {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
