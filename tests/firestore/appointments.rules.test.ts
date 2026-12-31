import { afterAll, beforeAll, describe, it } from 'vitest';

import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteField, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Appointments: customers' names and numbers are read only through the Cloud
 * Functions, which check whose they are (tests/integration/appointments-staff.test.ts).
 * The reminder is in the person's own list under the bell.
 */
describe('Zebron Firestore Security Rules - appointments', () => {
  let testEnv: RulesTestEnvironment;
  const line = ['users', 'awa', 'notifications', 'bookings_booking-a1'] as const;

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'zebron-rules-test',
      firestore: { host: '127.0.0.1', port: 8080, rules: fs.readFileSync('firestore.rules', 'utf8') },
    });
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(doc(db, 'organizations/o1/appointments/a1'), { staffId: 's1', customer: { name: 'A customer' } });
      await setDoc(doc(db, ...line), { kind: 'bookings', title: 'Appointment', body: 'A customer', read: false, startsAt: 1 });
    });
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  it('are closed to every browser, also to the staff and the owner', async () => {
    const people = [
      testEnv.unauthenticatedContext(),
      testEnv.authenticatedContext('awa', { zv: 1, zorg: { o1: 'org_staff' } }),
      testEnv.authenticatedContext('owner', { zv: 1, zorg: { o1: 'org_owner' } }),
      testEnv.authenticatedContext('stranger', { zv: 1, zorg: { o2: 'org_owner' } }),
    ];
    for (const person of people) {
      const db = person.firestore();
      for (const name of ['appointments', 'appointmentStaff', 'appointmentSettings']) await assertFails(getDocs(collection(db, 'organizations/o1', name)));
      await assertFails(setDoc(doc(db, 'organizations/o1/appointments/a2'), { staffId: 's1' }));
    }
  });

  it('the reminder is read and closed by its person only, who cannot change its time', async () => {
    const own = testEnv.authenticatedContext('awa', { zv: 1 }).firestore();
    const colleague = testEnv.authenticatedContext('ben', { zv: 1, zorg: { o1: 'org_manager' } }).firestore();
    await assertFails(getDoc(doc(colleague, ...line)));
    await assertFails(updateDoc(doc(colleague, ...line), { read: true }));
    await assertSucceeds(getDoc(doc(own, ...line)));
    await assertFails(updateDoc(doc(own, ...line), { startsAt: deleteField() }));
    await assertSucceeds(updateDoc(doc(own, ...line), { read: true }));
  });
});
