/**
 * Appointments for staff: who sees which booking, and the reminder
 * (functions/src/appointments) against the Firestore emulator:
 *
 *   npx firebase emulators:exec --only firestore --project zebron-test \
 *     "npx vitest run tests/integration/appointments-staff.test.ts"
 */
import { beforeEach, describe, expect, it } from 'vitest';

import { Timestamp, getFirestore } from '../../functions/node_modules/firebase-admin/lib/firestore';
import { getAppointmentSetup, getBookingPage, listAppointments, saveAppointmentSetup, updateAppointmentStatus } from '../../functions/src/appointments/appointments';
import { staffPeople } from '../../functions/src/appointments/staff-people';
import { remindStaff } from '../../functions/src/appointments/staff-reminders';
import { workAction } from '../../functions/src/work';

type Any = any;
const ORG = 'org_salon';
const OTHER = 'org_other_salon';
const MINUTE = 60_000;
const db = () => getFirestore();
const org = (id = ORG) => db().doc(`organizations/${id}`);
const emailOf = (uid: string) => `${uid}@example.com`;
const run = (fn: unknown, uid: string | null, data: Record<string, unknown>): Promise<Any> =>
  (fn as Any).run({ auth: uid ? { uid, token: { name: uid, email: emailOf(uid), email_verified: true } } : undefined, data, rawRequest: {} });
const list = (uid: string | null, organizationId = ORG) => run(listAppointments, uid, { organizationId });
const act = (uid: string, appointmentId: string, action: string) => run(updateAppointmentStatus, uid, { organizationId: ORG, appointmentId, action });
const ids = async (uid: string, organizationId = ORG) => (await list(uid, organizationId)).appointments.map((item: Any) => item.appointmentId).sort();
const codeOf = (promise: Promise<unknown>) => promise.then(() => 'allowed', (error: Any) => String(error.code));
/** Firebase Auth is not in the emulator: every test address is its person. */
const lookup = async (emails: Iterable<string>) => [...emails].map((email) => email.split('@')[0]);
const remind = (now = Date.now()) => remindStaff(now, lookup);
const bell = async (uid: string) => (await db().collection(`users/${uid}/notifications`).get()).docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Any);
const setRole = (uid: string, role: string, organizationId = ORG, active = true) =>
  db().doc(`organizationMemberships/${uid}_${organizationId}`).set({ userId: uid, organizationId, active, role });

async function book(id: string, staffId: string, minutes: number, more: Record<string, unknown> = {}, organizationId = ORG): Promise<void> {
  const start = Date.now() + minutes * MINUTE;
  await org(organizationId).collection('appointments').doc(id).set({
    staffId, staffName: staffId, serviceName: 'Braids', status: 'confirmed', customer: { name: `Customer ${id}`, email: '', phone: '' }, timeZone: 'Africa/Douala',
    startAt: Timestamp.fromMillis(start), endAt: Timestamp.fromMillis(start + 30 * MINUTE), blockedUntil: Timestamp.fromMillis(start + 30 * MINUTE), contactBy: 'whatsapp', ...more,
  });
}

beforeEach(async () => {
  await Promise.all(['organizations', 'organizationMemberships', 'users'].map((name) => db().recursiveDelete(db().collection(name))));
  for (const id of [ORG, OTHER]) {
    await org(id).set({ name: id, status: 'active', timeZone: 'Africa/Douala' });
    await org(id).collection('applications').doc('appointments').set({ status: 'active' });
    await org(id).collection('appointmentSettings').doc('main').set({ businessName: id, slug: id.replace(/_/g, '-'), timeZone: 'Africa/Douala', language: 'fr', address: 'Akwa' });
  }
  const staff = (id: string, email: string, organizationId = ORG) => org(organizationId).collection('appointmentStaff').doc(id).set({ name: id, email, order: 0 });
  await Promise.all([
    setRole('mgr', 'org_manager'), setRole('awa', 'org_staff'), setRole('ben', 'org_staff'), setRole('nolink', 'org_staff'), setRole('member', 'org_member'),
    setRole('zoe', 'org_staff', OTHER), setRole('boss', 'org_owner', OTHER),
    staff('s_mgr', emailOf('mgr')), staff('s_awa', emailOf('awa')), staff('s_ben', emailOf('ben')), staff('s_zoe', emailOf('zoe'), OTHER),
  ]);
});

describe('who sees which appointment', () => {
  beforeEach(async () => {
    await Promise.all([book('a1', 's_awa', 60), book('b1', 's_ben', 60), book('m1', 's_mgr', 60), book('z1', 's_zoe', 60, {}, OTHER), book('a2', 's_awa', 200 * 1440, { status: 'pending' })]);
  });

  it('staff: their own only, with requests far ahead', async () => {
    expect(await ids('awa')).toEqual(['a1', 'a2']);
    expect(await ids('ben')).toEqual(['b1']);
    expect(await list('awa')).toMatchObject({ canManageAll: false, linkedToStaff: true, myStaffIds: ['s_awa'], address: 'Akwa', timeZone: 'Africa/Douala' });
    expect(await list('nolink')).toMatchObject({ appointments: [], linkedToStaff: false, myStaffIds: [] });
  });

  it('managers: everybody, and which are theirs', async () => {
    expect(await ids('mgr')).toEqual(['a1', 'a2', 'b1', 'm1']);
    expect((await list('mgr')).myStaffIds).toEqual(['s_mgr']);
  });

  it('nobody from another organization, no member, nobody who left, nobody signed out', async () => {
    for (const uid of ['zoe', 'boss', 'member']) expect(await codeOf(list(uid))).toBe('permission-denied');
    expect(await codeOf(list('awa', OTHER))).toBe('permission-denied');
    expect(await ids('zoe', OTHER)).toEqual(['z1']);
    await setRole('awa', 'org_staff', ORG, false);
    expect(await codeOf(list('awa'))).toBe('permission-denied');
    expect(await codeOf(list(null))).toBe('unauthenticated');
  });

  it('staff cannot change a colleague\'s appointment', async () => {
    expect(await codeOf(act('awa', 'b1', 'cancel'))).toBe('permission-denied');
    expect(await codeOf(act('awa', 'a1', 'arrived'))).toBe('allowed');
  });

  it('My work lists the person\'s own confirmed ones', async () => {
    const lines = async (uid: string) => (await run(workAction, uid, { organizationId: ORG, op: 'load' }));
    const page = await lines('awa');
    expect(page.missing).toEqual([]);
    expect(page.lines).toMatchObject([{ kind: 'appointment', id: 'a1', detail: 'Braids', link: `/partner/org/${ORG}/appointments` }]);
    expect(page.lines[0].title).toMatch(/^\d\d:\d\d Customer a1$/);
    expect((await lines('nolink')).lines).toEqual([]);
    await org().collection('applications').doc('appointments').set({ status: 'suspended' });
    expect((await lines('awa')).lines).toEqual([]);
  });
});

describe('the people to choose from in the Staff tab', () => {
  const emails = async (uids: string[]) => new Map(uids.filter((uid) => uid !== 'nolink').map((uid) => [uid, emailOf(uid)]));

  it('the active staff of this organization, with the email they sign in with', async () => {
    await db().doc('users/awa').set({ displayName: 'Awa Ngo', email: 'old@example.com' });
    await db().doc('users/ben').set({ firstName: 'Ben', lastName: 'Etoa' });
    await db().doc('users/mgr').set({ displayName: 'Marie' });
    expect(await staffPeople(ORG, emails)).toEqual([
      { name: 'Awa Ngo', email: emailOf('awa') }, { name: 'Ben Etoa', email: emailOf('ben') }, { name: 'Marie', email: emailOf('mgr') },
    ]);
    await setRole('ben', 'org_staff', ORG, false);
    expect((await staffPeople(ORG, emails)).map((person) => person.name)).toEqual(['Awa Ngo', 'Marie']);
  });

  it('staff, members and other organizations are refused', async () => {
    for (const uid of ['awa', 'member', 'boss']) expect(await codeOf(run(getAppointmentSetup, uid, { organizationId: ORG, people: true }))).toBe('permission-denied');
    expect(await codeOf(run(getAppointmentSetup, null, { organizationId: ORG, people: true }))).toBe('unauthenticated');
  });
});

describe('the website on the booking page', () => {
  const slug = 'org-salon';
  const shown = async () => (await run(getBookingPage, null, { slug })).business.website;
  const save = async (website?: string) => {
    const { settings } = await run(getAppointmentSetup, 'mgr', { organizationId: ORG });
    const { website: _old, ...rest } = settings;
    return run(saveAppointmentSetup, 'mgr', { organizationId: ORG, settings: website === undefined ? rest : { ...rest, website } });
  };
  beforeEach(() => db().doc(`appointmentSlugs/${slug}`).set({ organizationId: ORG }));

  it('is not shown without one in the booking settings, even when the organization has one', async () => {
    await org().update({ website: 'https://organization.example.com' });
    expect(await shown()).toBeNull();
  });

  it('is the one in the booking settings, and goes away when it is emptied', async () => {
    await save('www.salon.example.com');
    expect(await shown()).toBe('https://www.salon.example.com/');
    await save(); // a settings page opened before the field existed keeps it
    expect(await shown()).toBe('https://www.salon.example.com/');
    await save('');
    expect(await shown()).toBeNull();
  });

  it('is refused when it is no web address', async () => {
    expect(await codeOf(save('not a site'))).toBe('invalid-argument');
    expect(await codeOf(save('javascript:alert(1)'))).toBe('invalid-argument');
    expect(await shown()).toBeNull();
  });
});

describe('the reminder', () => {
  it('goes once, to the person booked only, in the time zone and language of the business', async () => {
    await book('a1', 's_awa', 15, { startAt: Timestamp.fromMillis(Date.now() + 15 * MINUTE) });
    await book('later', 's_ben', 45);
    expect(await remind()).toBe(1);
    expect(await remind()).toBe(0);
    const start = (await org().collection('appointments').doc('a1').get()).get('startAt').toMillis();
    const time = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Africa/Douala', hour: 'numeric', minute: '2-digit' }).format(start);
    expect(await bell('awa')).toMatchObject([{
      id: 'bookings_booking-a1', kind: 'bookings', title: `Rendez-vous à ${time}`, body: 'Customer a1 · Braids', link: `/partner/org/${ORG}/appointments?open=a1`,
      startsAt: start, timeZone: 'Africa/Douala', read: false,
    }]);
    for (const uid of ['ben', 'mgr', 'zoe', 'boss']) expect(await bell(uid)).toEqual([]);
  });

  it('comes again when the appointment moves', async () => {
    await book('a1', 's_awa', 15);
    await remind();
    const start = Timestamp.fromMillis(Date.now() + 120 * MINUTE);
    await org().collection('appointments').doc('a1').update({ startAt: start });
    expect(await remind()).toBe(0);
    expect(await remind(start.toMillis() - 15 * MINUTE)).toBe(1);
  });

  it('is not sent for requests, cancelled ones, customers already there, or while Appointments is off', async () => {
    await Promise.all([book('p', 's_awa', 10, { status: 'pending' }), book('c', 's_awa', 11, { status: 'cancelled' }), book('h', 's_awa', 12, { arrivedAt: Timestamp.now() })]);
    expect(await remind()).toBe(0);
    await book('ok', 's_awa', 13);
    await org().update({ status: 'suspended' });
    expect(await remind()).toBe(0);
    await org().update({ status: 'active' });
    await org().collection('applications').doc('appointments').set({ status: 'suspended' });
    expect(await remind()).toBe(0);
    expect(await bell('awa')).toEqual([]);
  });

  it('never goes to somebody who left or is only a member', async () => {
    await book('a1', 's_awa', 10);
    await setRole('awa', 'org_staff', ORG, false);
    expect(await remind()).toBe(0);
    await book('a2', 's_awa', 10);
    await setRole('awa', 'org_member');
    expect(await remind()).toBe(0);
    expect(await bell('awa')).toEqual([]);
  });

  it('goes away when the customer arrives or the appointment is cancelled', async () => {
    await Promise.all([book('a1', 's_awa', 10), book('a2', 's_awa', 15)]);
    expect(await remind()).toBe(2);
    await act('awa', 'a1', 'arrived');
    await act('mgr', 'a2', 'cancel');
    for (const item of await bell('awa')) expect(item).not.toHaveProperty('startsAt');
  });
});
