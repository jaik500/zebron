import { Injectable } from '@angular/core';
import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions } from '../../../core/services/firebase-config';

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
}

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
}

export interface AppointmentSetup {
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

/** Monday to Friday 9:00–17:00, Saturday 10:00–16:00. */
export function defaultHours(): WeeklyHours {
  const day = (): TimeRange[] => [{ start: '09:00', end: '17:00' }];
  return { mon: day(), tue: day(), wed: day(), thu: day(), fri: day(), sat: [{ start: '10:00', end: '16:00' }] };
}

export function defaultSettings(name = ''): AppointmentSettings {
  let timeZone = 'America/New_York';
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || timeZone;
  } catch {
    // Keep the default.
  }
  return {
    active: true,
    businessName: name,
    slug: '',
    timeZone,
    phone: '',
    address: '',
    about: '',
    language: 'en',
    businessHours: defaultHours(),
    closures: [],
    leadMinutes: 120,
    maxAdvanceDays: 60,
    stepMinutes: 15,
    cancellationCutoffHours: 24,
    requireApproval: false,
    notifyEmail: '',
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

  save(
    organizationId: string,
    changes: { settings?: AppointmentSettings; services?: AppointmentService[]; staff?: AppointmentStaff[] },
  ): Promise<AppointmentSetup> {
    return this.call('saveAppointmentSetup', { organizationId, ...changes });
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
