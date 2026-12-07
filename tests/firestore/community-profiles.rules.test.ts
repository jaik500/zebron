import { afterAll, afterEach, beforeAll, describe, it } from 'vitest';

import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';

import { collection, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';

import fs from 'node:fs';

/**
 * Community profiles (communityProfiles/{uid}, firestore.rules), with the
 * professional fields of docs/PROFESSIONAL-NETWORK-PLAN.md step 1a: members
 * read them when signed in; only the owner writes, only allowed fields,
 * with the right types and list sizes.
 */
describe('Zebron Firestore Security Rules - community profiles', () => {
  let testEnv: RulesTestEnvironment;

  const OWNER = 'profile-owner';
  const OTHER = 'profile-other';
  const PATH = `communityProfiles/${OWNER}`;

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'zebron-rules-test',
      firestore: {
        host: '127.0.0.1',
        port: 8080,
        rules: fs.readFileSync('firestore.rules', 'utf8'),
      },
    });
  });

  afterEach(async () => {
    await testEnv.clearFirestore();
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  async function seed(): Promise<void> {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), PATH), {
        displayName: 'Amara K.',
        city: 'Douala',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  }

  const professional = {
    headline: 'Angular developer in Douala',
    openTo: ['freelance', 'jobs'],
    experience: [{ title: 'Developer', organization: 'MTN Cameroon', place: 'Douala', start: '2023-01', end: '', description: '' }],
    education: [{ school: 'Université de Douala', degree: 'Licence', field: 'Informatique', startYear: '2019', endYear: '2022', description: '' }],
    skills: ['Angular', 'TypeScript', 'Firebase'],
    languages: [{ name: 'Français', level: 'native' }, { name: 'English', level: 'professional' }],
    portfolio: [{ title: 'Shop site', url: 'https://example.com/', description: '' }],
    interests: ['Fintech'],
    credentials: ['ZB-7Q4K-M2XP'],
  };

  it('lets the owner save the professional fields', async () => {
    await seed();
    const owner = testEnv.authenticatedContext(OWNER).firestore();
    await assertSucceeds(updateDoc(doc(owner, PATH), { ...professional, updatedAt: serverTimestamp() }));
  });

  it('lets the owner create a profile that already has them', async () => {
    const owner = testEnv.authenticatedContext(OWNER).firestore();
    await assertSucceeds(
      setDoc(doc(owner, PATH), { displayName: 'Amara K.', ...professional, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
    );
  });

  it('keeps the basic profile save working with the professional fields present', async () => {
    await seed();
    const owner = testEnv.authenticatedContext(OWNER).firestore();
    await assertSucceeds(updateDoc(doc(owner, PATH), { ...professional, updatedAt: serverTimestamp() }));
    // AuthService.updateUserProfile merges the basic fields.
    await assertSucceeds(setDoc(doc(owner, PATH), { displayName: 'Amara Kemajou', bio: 'Developer.', updatedAt: serverTimestamp() }, { merge: true }));
  });

  it('refuses another member', async () => {
    await seed();
    const other = testEnv.authenticatedContext(OTHER).firestore();
    await assertFails(updateDoc(doc(other, PATH), { headline: 'Hacked', updatedAt: serverTimestamp() }));
  });

  it('refuses wrong types and oversized lists', async () => {
    await seed();
    const owner = testEnv.authenticatedContext(OWNER).firestore();
    await assertFails(updateDoc(doc(owner, PATH), { headline: 'x'.repeat(121) }));
    await assertFails(updateDoc(doc(owner, PATH), { headline: 42 }));
    await assertFails(updateDoc(doc(owner, PATH), { skills: 'Angular' }));
    await assertFails(updateDoc(doc(owner, PATH), { skills: Array.from({ length: 51 }, (_, i) => `skill ${i}`) }));
    await assertFails(updateDoc(doc(owner, PATH), { experience: Array.from({ length: 21 }, () => ({ title: 'x' })) }));
    await assertFails(updateDoc(doc(owner, PATH), { credentials: Array.from({ length: 21 }, (_, i) => `ZB-${i}`) }));
  });

  it('refuses fields outside the list', async () => {
    await seed();
    const owner = testEnv.authenticatedContext(OWNER).firestore();
    await assertFails(updateDoc(doc(owner, PATH), { role: 'admin' }));
    await assertFails(updateDoc(doc(owner, PATH), { verified: true }));
  });

  // People directory (step 1c): `directory` is written only by Zebron's
  // server (functions/src/people-directory.ts).
  const directory = { listed: true, country: 'CM', city: 'douala', words: ['amara'], skills: [], jobs: false, freelance: false };

  async function seedWithDirectory(): Promise<void> {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), PATH), {
        displayName: 'Amara K.',
        directory,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  }

  it('keeps every save working once the server has written the directory entry', async () => {
    await seedWithDirectory();
    const owner = testEnv.authenticatedContext(OWNER).firestore();
    await assertSucceeds(updateDoc(doc(owner, PATH), { ...professional, hiddenFromPeople: true, updatedAt: serverTimestamp() }));
    await assertSucceeds(setDoc(doc(owner, PATH), { displayName: 'Amara Kemajou', updatedAt: serverTimestamp() }, { merge: true }));
  });

  it('refuses a directory entry written by the member', async () => {
    await seedWithDirectory();
    const owner = testEnv.authenticatedContext(OWNER).firestore();
    await assertFails(updateDoc(doc(owner, PATH), { 'directory.words': ['ceo', 'expert'] }));
    await assertFails(updateDoc(doc(owner, PATH), { directory: { ...directory, listed: false } }));
    await testEnv.clearFirestore();
    await assertFails(
      setDoc(doc(owner, PATH), { displayName: 'Amara K.', directory, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
    );
  });

  it('takes "hide me from the directory" as true or false only', async () => {
    await seed();
    const owner = testEnv.authenticatedContext(OWNER).firestore();
    await assertSucceeds(updateDoc(doc(owner, PATH), { hiddenFromPeople: true }));
    await assertFails(updateDoc(doc(owner, PATH), { hiddenFromPeople: 'yes' }));
    await assertSucceeds(updateDoc(doc(owner, PATH), { hideLocation: true }));
    await assertFails(updateDoc(doc(owner, PATH), { hideLocation: 1 }));
  });

  it('shows profiles to signed-in members only', async () => {
    await seed();
    await assertSucceeds(getDoc(doc(testEnv.authenticatedContext(OTHER).firestore(), PATH)));
    await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), PATH)));
  });

  // Restricted Network: members an administrator restricts (token claim
  // networkRestricted, setNetworkRestriction) do not read each other.
  describe('Restricted Network', () => {
    const RESTRICTED = 'restricted-a';
    const RESTRICTED_OTHER = 'restricted-b';
    const REGULAR = 'regular-c';
    const claims = { networkRestricted: true };

    async function seedNetwork(): Promise<void> {
      await testEnv.withSecurityRulesDisabled(async (context) => {
        const db = context.firestore();
        for (const [uid, restricted] of [[RESTRICTED, true], [RESTRICTED_OTHER, true], [REGULAR, false]] as const) {
          await setDoc(doc(db, `communityProfiles/${uid}`), {
            displayName: uid,
            directory: { ...directory, restricted },
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });
    }

    it('a restricted member does not read another restricted member', async () => {
      await seedNetwork();
      const db = testEnv.authenticatedContext(RESTRICTED, claims).firestore();
      await assertFails(getDoc(doc(db, `communityProfiles/${RESTRICTED_OTHER}`)));
      await assertSucceeds(getDoc(doc(db, `communityProfiles/${REGULAR}`)));
      await assertSucceeds(getDoc(doc(db, `communityProfiles/${RESTRICTED}`)));
    });

    it('a restricted member lists profiles only without restricted members', async () => {
      await seedNetwork();
      const db = testEnv.authenticatedContext(RESTRICTED, claims).firestore();
      const profiles = collection(db, 'communityProfiles');
      await assertSucceeds(getDocs(query(profiles, where('directory.restricted', '==', false))));
      await assertFails(getDocs(query(profiles, where('directory.listed', '==', true))));
    });

    it('everyone else still reads and lists restricted members', async () => {
      await seedNetwork();
      const db = testEnv.authenticatedContext(REGULAR).firestore();
      await assertSucceeds(getDoc(doc(db, `communityProfiles/${RESTRICTED}`)));
      await assertSucceeds(getDocs(query(collection(db, 'communityProfiles'), where('directory.listed', '==', true))));
    });
  });
});
