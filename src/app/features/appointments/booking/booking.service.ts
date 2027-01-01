import { Injectable } from '@angular/core';
import { FirebaseError } from 'firebase/app';
import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions } from '../../../core/services/firebase-config';

/**
 * Appointments: the guest side (public booking page and the manage link).
 * Everything goes through Cloud Functions (functions/src/appointments).
 */

export interface BookingBusiness {
  name: string;
  slug: string;
  phone: string;
  address: string;
  about: string;
  timeZone: string;
  language: 'en' | 'fr';
  maxAdvanceDays: number;
  cancellationCutoffHours: number;
  logoUrl: string | null;
  /** The business's own website (full http or https address), if it gave one. */
  website?: string | null;
  accent: string | null;
  /** How the business confirms: email, whatsapp (staff send it; phone required, email optional) or both. */
  confirmationChannel: 'email' | 'whatsapp' | 'both';
  /** The business's WhatsApp number (digits with country code), if it gave one. */
  whatsappNumber: string | null;
}

export interface BookableService {
  id: string;
  name: string;
  description: string;
  category: string;
  durationMinutes: number;
  priceCents: number;
  currency: string;
  staffIds: string[];
  /** Where it happens: at the business, a phone call, or online. */
  location: ServiceLocation;
  /** Asked when booking (empty: no question). */
  question: string;
  questionRequired: boolean;
}

export type ServiceLocation = 'in_person' | 'phone' | 'video';

export interface BookingStaff {
  id: string;
  name: string;
  title: string;
  photoUrl: string | null;
}

export interface BookingPage {
  business: BookingBusiness;
  services: BookableService[];
  staff: BookingStaff[];
}

export interface BookingSlot {
  start: number;
  staffIds: string[];
}

export interface BookingResult {
  appointmentId: string;
  status: 'confirmed' | 'pending';
  start: number;
  end: number;
  timeZone: string;
  serviceName: string;
  staffName: string;
  businessName: string;
  location: ServiceLocation;
  meetingUrl: string;
  manageToken: string;
}

export interface ManagedAppointment {
  appointmentId: string;
  status: 'confirmed' | 'pending' | 'cancelled' | 'completed' | 'no_show';
  start: number;
  end: number;
  serviceId: string;
  serviceName: string;
  durationMinutes: number;
  staffId: string;
  staffName: string;
  staffChosen: boolean;
  customerName: string;
  location: ServiceLocation;
  meetingUrl: string;
  canChange: boolean;
  canReschedule: boolean;
  /** Why it can't be changed: cancelled, past, cutoff. */
  reason: string;
}

export interface GuestDetails {
  name: string;
  email: string;
  phone: string;
}

/** The link to a guest's booking, as in their email. */
export interface ManageKey {
  slug: string;
  appointmentId: string;
  token: string;
}

@Injectable({ providedIn: 'root' })
export class BookingService {
  private call<Request, Response>(name: string, data: Request): Promise<Response> {
    return httpsCallable<Request, Response>(firebaseFunctions, name)(data).then((result) => result.data);
  }

  page(slug: string): Promise<BookingPage> {
    return this.call('getBookingPage', { slug });
  }

  /** Free start times; pass the manage key when moving a booking (its own time counts as free). */
  availability(slug: string, serviceId: string, staffId: string, date: string, manage?: ManageKey): Promise<{ date: string; timeZone: string; slots: BookingSlot[] }> {
    return this.call('getAppointmentAvailability', { slug, serviceId, staffId, date, ...(manage ? { appointmentId: manage.appointmentId, token: manage.token } : {}) });
  }

  book(request: {
    slug: string;
    serviceId: string;
    staffId: string;
    start: number;
    customer: GuestDetails;
    notes: string;
    answer: string;
    language: string;
    elapsedMs: number;
  }): Promise<BookingResult> {
    return this.call('bookAppointment', request);
  }

  managed(key: ManageKey): Promise<ManagedAppointment> {
    return this.call('getManagedAppointment', key);
  }

  cancel(key: ManageKey): Promise<ManagedAppointment> {
    return this.call('cancelManagedAppointment', key);
  }

  reschedule(key: ManageKey, start: number, staffId: string): Promise<ManagedAppointment> {
    return this.call('rescheduleManagedAppointment', { ...key, start, staffId });
  }
}

/** The server's message (already written for people), or a general one. */
export function bookingErrorMessage(error: unknown): string {
  if (error instanceof FirebaseError && error.code.startsWith('functions/') && error.message && error.code !== 'functions/internal') {
    // Firebase adds the HTTP status (" [400]"): without it, the message can be translated.
    return error.message.replace(/ \[\d{3}\]$/, '');
  }
  return 'Something went wrong. Please try again.';
}
