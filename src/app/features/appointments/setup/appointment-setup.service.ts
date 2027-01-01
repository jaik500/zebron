import { Injectable } from '@angular/core';
import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions } from '../../../core/services/firebase-config';
import { isCountryCode, zebronCountry } from '../../../core/country/country';
import { type StaffPerson } from './staff-people';

/**
 * Appointments: a business's setup (managers and above) and Zebron's
 * overview of every business (platform administrators).
 * Mirrors functions/src/appointments/appointments.ts.
 */

export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export const WEEKDAYS: readonly Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const WEEKDAY_NAMES: Record<Weekday, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

export interface TimeRange {
  start: string;
  end: string;
}

export type WeeklyHours = Partial<Record<Weekday, TimeRange[]>>;

export interface AppointmentSettings {
  active: boolean;
  businessName: string;
  slug: string;
  timeZone: string;
  phone: string;
  address: string;
  /** Shown on the booking page as Visit our website; empty: no link. */
  website: string;
  about: string;
  language: 'en' | 'fr';
  businessHours: WeeklyHours;
  closures: string[];
  leadMinutes: number;
  maxAdvanceDays: number;
  stepMinutes: number;
  cancellationCutoffHours: number;
  requireApproval: boolean;
  notifyEmail: string;
  /** Customer confirmations: email (automatic), whatsapp (staff send them) or both. */
  confirmationChannel: ConfirmationChannel;
  /** The business's WhatsApp number, digits with country code. */
  whatsappNumber: string;
  /** Country calling code added to customers' local numbers. */
  phoneCountryCode: string;
}

export type ConfirmationChannel = 'email' | 'whatsapp' | 'both';
export type WhatsAppKind = 'confirmation' | 'reminder' | 'cancellation';

export interface AppointmentService {
  id: string;
  name: string;
  description: string;
  category: string;
  durationMinutes: number;
  bufferMinutes: number;
  priceCents: number;
  currency: string;
  staffIds: string[];
  active: boolean;
  order: number;
  location: 'in_person' | 'phone' | 'video';
  /** Video meeting link (https://…), sent after booking. */
  meetingUrl: string;
  /** Asked when booking (empty: no question). */
  question: string;
  questionRequired: boolean;
}

export interface AppointmentStaff {
  id: string;
  name: string;
  title: string;
  photoUrl: string;
  hours: WeeklyHours;
  active: boolean;
  order: number;
  /** Their Zebron sign-in email (optional): they then see their own bookings. */
  email: string;
}

/** The organization's own details, sent while no booking settings are saved. */
export interface AppointmentOrganization {
  name: string;
  country: string | null;
  timeZone: string | null;
  language: string | null;
}

export interface AppointmentSetup {
  organization?: AppointmentOrganization;
  settings: AppointmentSettings | null;
  services: AppointmentService[];
  staff: AppointmentStaff[];
}

export interface AppointmentBusinessSummary {
  organizationId: string;
  organizationName: string;
  organizationStatus: string;
  applicationStatus: string;
  createdAt: number | null;
  businessName: string;
  slug: string;
  bookingPageOn: boolean;
  services: number;
  staff: number;
  bookingsLast30Days: number;
  upcomingBookings: number;
}

export interface AppointmentsOverview {
  businesses: AppointmentBusinessSummary[];
  /** Organizations without Appointments (for Add online booking). */
  otherOrganizations: { organizationId: string; organizationName: string; organizationStatus: string }[];
  email: { sentToday: number; dailyLimit: number; waiting: number };
}

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'no_show';
export type BookingAction = 'confirm' | 'decline' | 'cancel' | 'arrived' | 'completed' | 'no_show' | 'undo';

/** One booking in the bookings list. */
export interface StaffBooking {
  appointmentId: string;
  status: BookingStatus;
  start: number;
  end: number;
  serviceId: string;
  serviceName: string;
  durationMinutes: number;
  staffId: string;
  staffName: string;
  customer: { name: string; email: string; phone: string };
  notes: string;
  question: string;
  answer: string;
  location: 'in_person' | 'phone' | 'video';
  meetingUrl: string;
  source: string;
  language: string;
  createdAt: number | null;
  arrivedAt: number | null;
  cancelledBy: string;
  cancelReason: string;
  rescheduleCount: number;
  /** "whatsapp": the customer gets no emails; staff send their messages on WhatsApp. */
  contactBy: string;
  /** When staff last opened each WhatsApp message. */
  whatsappSent: Partial<Record<WhatsAppKind, number | null>>;
}

export interface BookingsList {
  appointments: StaffBooking[];
  truncated: boolean;
  /** Managers and above: every booking; staff: their own. */
  canManageAll: boolean;
  /** Staff whose sign-in email isn't on any staff entry see nothing. */
  linkedToStaff: boolean;
  /** The signed-in person's own staff entries. */
  myStaffIds: string[];
  /** The business's address: where in-person appointments happen. */
  address: string;
  timeZone: string;
  confirmationChannel: ConfirmationChannel;
  businessName: string;
  slug: string;
  staff: { id: string; name: string }[];
  services: { id: string; name: string }[];
}

/** Monday to Friday 9:00–17:00, Saturday 10:00–16:00. */
export function defaultHours(): WeeklyHours {
  const day = (): TimeRange[] => [{ start: '09:00', end: '17:00' }];
  return { mon: day(), tue: day(), wed: day(), thu: day(), fri: day(), sat: [{ start: '10:00', end: '16:00' }] };
}

/**
 * What a new booking page starts with. The time zone, language and phone
 * code come from the organization's country, not from the computer of
 * whoever sets it up; the computer's time zone is only for organizations
 * without a country.
 */
export function defaultSettings(organization?: AppointmentOrganization): AppointmentSettings {
  const country = isCountryCode(organization?.country) ? zebronCountry(organization.country) : null;
  let timeZone = organization?.timeZone || country?.timeZone || '';
  if (!timeZone) {
    try {
      timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      // Use the default below.
    }
    timeZone ||= 'America/New_York';
  }
  const language = organization?.language ?? country?.defaultLanguage;
  return {
    active: true,
    businessName: organization?.name ?? '',
    slug: slugFrom(organization?.name ?? ''),
    timeZone,
    phone: '',
    address: '',
    website: '',
    about: '',
    language: language === 'fr' ? 'fr' : 'en',
    businessHours: defaultHours(),
    closures: [],
    leadMinutes: 120,
    maxAdvanceDays: 60,
    stepMinutes: 15,
    cancellationCutoffHours: 24,
    requireApproval: false,
    notifyEmail: '',
    confirmationChannel: 'email',
    whatsappNumber: '',
    phoneCountryCode: country?.phoneCode ?? '1',
  };
}

/** Ids for new services and staff (letters and digits, as the server expects). */
export function newId(prefix: string): string {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** Turns a name into a booking address: "Ama's Hair Studio" → "amas-hair-studio". */
export function slugFrom(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

@Injectable({ providedIn: 'root' })
export class AppointmentSetupService {
  private call<Request, Response>(name: string, data: Request): Promise<Response> {
    return httpsCallable<Request, Response>(firebaseFunctions, name)(data).then((result) => result.data);
  }

  load(organizationId: string): Promise<AppointmentSetup> {
    return this.call('getAppointmentSetup', { organizationId });
  }

  /** The organization's staff and their sign-in emails, for the Name list. */
  people(organizationId: string): Promise<StaffPerson[]> {
    return this.call<unknown, { people: StaffPerson[] }>('getAppointmentSetup', { organizationId, people: true }).then((result) => result.people);
  }

  save(
    organizationId: string,
    changes: { settings?: AppointmentSettings; services?: AppointmentService[]; staff?: AppointmentStaff[] },
  ): Promise<AppointmentSetup> {
    return this.call('saveAppointmentSetup', { organizationId, ...changes });
  }

  bookings(organizationId: string, from: number, to: number): Promise<BookingsList> {
    return this.call('listAppointments', { organizationId, from, to });
  }

  updateBooking(organizationId: string, appointmentId: string, action: BookingAction, reason = ''): Promise<{ appointment: StaffBooking; emailed: boolean }> {
    return this.call('updateAppointmentStatus', { organizationId, appointmentId, action, reason });
  }

  /** The WhatsApp message for a booking (with a fresh cancel/change link), as a wa.me link. */
  whatsappMessage(organizationId: string, appointmentId: string, kind: WhatsAppKind): Promise<{ url: string; phone: string; text: string }> {
    return this.call('getAppointmentWhatsAppMessage', { organizationId, appointmentId, kind });
  }

  overview(): Promise<AppointmentsOverview> {
    return this.call('getAppointmentsOverview', {});
  }

  /** Adds online booking (the Appointments application) to an organization, or turns it off or back on. */
  setApplicationStatus(organizationId: string, action: 'add' | 'suspend' | 'resume', reason: string): Promise<unknown> {
    return this.call('setOrganizationApplicationStatus', { organizationId, applicationId: 'appointments', action, reason });
  }

  /** Suspends the whole organization (suspected spam). */
  suspendOrganization(organizationId: string, reason: string): Promise<unknown> {
    return this.call('suspendOrganization', { organizationId, reason });
  }

  reactivateOrganization(organizationId: string, reason: string): Promise<unknown> {
    return this.call('reactivateOrganization', { organizationId, reason });
  }
}
