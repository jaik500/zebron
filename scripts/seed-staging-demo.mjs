// Fictional demo organizations for STAGING (project zebron-staging) only.
//
//   node scripts/seed-staging-demo.mjs
//
// Creates (or brings back to the same state) three Cameroon businesses with
// their people, as if they had applied, been approved and finished
// onboarding. Every name, address and number is invented; emails end in
// .test, which can never receive mail.
//
// Passwords are generated on the first run and kept in
// scripts/.staging-demo-accounts.local.json (not in git); later runs reuse
// them.
//
//   node scripts/seed-staging-demo.mjs --videos-shop [--yes]
//   node scripts/seed-staging-demo.mjs --videos-school [--yes]
//   node scripts/seed-staging-demo.mjs --educore-school [--yes]
//
// The clean organizations of the "Zebron in Action" videos
// (ZEB-OPS-ENV-001), or the test school of EduCore (ZEB-EDU-ARC-001; its
// classes and pupils are added on the pages, from
// tests/fixtures/educore-demo-pupils.csv), and only those. Without --yes nothing is written: the
// plan is printed. An organization that is already finished, or an account
// whose password is not in the local file, stops the run before any change.
//
// Uses your gcloud sign-in
// (gcloud auth login), which must own or edit zebron-staging. See docs/ENVIRONMENTS.md.
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const PROJECT_ID = 'zebron-staging';
// Bill the Auth admin calls to staging (needed with a personal sign-in).
process.env.GOOGLE_CLOUD_QUOTA_PROJECT = PROJECT_ID;
const ACCOUNTS_FILE = 'scripts/.staging-demo-accounts.local.json';

// A mistyped option must not start the normal run, which resets passwords.
const options = process.argv.slice(2);
const unknownOption = options.find((option) => !['--videos-shop', '--videos-school', '--educore-school', '--yes'].includes(option));
if (unknownOption) throw new Error(`Unknown option: ${unknownOption}`);
const videoKeys = Object.entries({ shop: '--videos-shop', school: '--videos-school', educore: '--educore-school' }).filter(([, option]) => options.includes(option)).map(([key]) => key);
if (options.includes('--yes') && !videoKeys.length) throw new Error('--yes goes with --videos-shop, --videos-school or --educore-school.');

/** Clean organizations for the "Zebron in Action" videos and for EduCore; never part of the normal run. */
const VIDEO_ORGANIZATIONS = {
  shop: {
    id: 'org_demo_video_supermarche_akwa',
    name: 'Supermarché Démo Akwa',
    slug: 'supermarche-demo-akwa',
    businessType: 'supermarket',
    description: 'Supermarché de démonstration à Akwa, Douala (organisation fictive).',
    phone: '+237 600 000 104',
    email: 'contact@supermarche-demo-akwa.test',
    taxIds: { niu: 'M000000000004X', rccm: 'RC/DLA/2026/B/0004' },
    applications: ['pos', 'assets-inventory'],
    people: [
      { key: 'owner', name: 'Marie Ngo Demo', role: 'org_owner' },
      { key: 'manager', name: 'Paul Ekwalla Demo', role: 'org_manager' },
      { key: 'cashier', name: 'Aïcha Bello Demo', role: 'org_staff' },
    ],
  },
  school: {
    id: 'org_demo_video_kolaba_training',
    name: 'Kolaba Training Centre',
    slug: 'kolaba-training-centre',
    businessType: 'school',
    description: 'Training centre in Douala (fictional demonstration organization).',
    phone: '+237 600 000 505',
    email: 'contact@kolaba-training-centre.test',
    taxIds: null,
    defaultLanguage: 'en',
    applications: ['assets-inventory'],
    people: [
      { key: 'owner', name: 'Esther Fonkou Demo', role: 'org_owner' },
      { key: 'manager', name: 'Martin Abena Demo', role: 'org_manager' },
      { key: 'trainer', name: 'Lydie Tamba Demo', role: 'org_staff' },
    ],
  },
  educore: {
    id: 'org_demo_college_kolaba',
    name: 'Collège Démo Kolaba',
    slug: 'college-demo-kolaba',
    businessType: 'school',
    description: 'Collège de démonstration à Douala (organisation fictive).',
    phone: '+237 600 000 606',
    email: 'contact@college-demo-kolaba.test',
    taxIds: null,
    applications: ['educore'],
    // Their roles in the school are given on its People page. The administrator
    // gets none: the role in the organization must show no pupil.
    people: [
      { key: 'owner', name: 'Hélène Manga Demo', role: 'org_owner' },
      { key: 'admin', name: 'Serge Talla Demo', role: 'org_admin' },
      { key: 'head', name: 'Joseph Eyenga Demo', role: 'org_member' },
      { key: 'registrar', name: 'Clarisse Ndongo Demo', role: 'org_member' },
      { key: 'bursar', name: 'Alain Fouda Demo', role: 'org_member' },
      { key: 'teacher', name: 'Brigitte Essomba Demo', role: 'org_member' },
    ],
  },
};
if (videoKeys.length && !options.includes('--yes')) {
  for (const { name, id, slug, applications, people } of videoKeys.map((key) => VIDEO_ORGANIZATIONS[key])) {
    console.log(`Would create on ${PROJECT_ID}: ${name} (${id}); apps: core, ${applications.join(', ')}`);
    for (const person of people) console.log(`  ${person.name}, ${person.role}, ${person.key}@${slug}.test`);
  }
  console.log('Nothing was written. Add --yes to create.');
  process.exit(0);
}

// Signs in as the person running gcloud (who owns the staging project).
// The token is only kept in memory.
const gcloudCredential = {
  async getAccessToken() {
    const token = execSync('gcloud auth print-access-token', { encoding: 'utf8', shell: true }).trim();
    return { access_token: token, expires_in: 1800 };
  },
};
initializeApp({ credential: gcloudCredential, projectId: PROJECT_ID });
const auth = getAuth();
// Firestore through its REST API with the same token (the Firestore library
// only accepts key files or application default credentials).
const { access_token: firestoreToken } = await gcloudCredential.getAccessToken();
const DOCUMENTS = `projects/${PROJECT_ID}/databases/(default)/documents`;
const SERVER_TIME = Symbol('serverTimestamp');
const FieldValue = { serverTimestamp: () => SERVER_TIME };

function toValue(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (typeof value === 'string') return { stringValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toValue) } };
  return { mapValue: { fields: toFields(value) } };
}
function toFields(object) {
  return Object.fromEntries(Object.entries(object).filter(([, v]) => v !== SERVER_TIME).map(([k, v]) => [k, toValue(v)]));
}

/** Writes the given fields (merge), with server timestamps where asked. */
async function setDocument(path, data) {
  const timeFields = Object.keys(data).filter((key) => data[key] === SERVER_TIME);
  const plain = Object.keys(data).filter((key) => data[key] !== SERVER_TIME);
  const write = {
    update: { name: `${DOCUMENTS}/${path}`, fields: toFields(data) },
    updateMask: { fieldPaths: plain.map((key) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) ? key : `\`${key}\``)) },
    updateTransforms: timeFields.map((fieldPath) => ({ fieldPath, setToServerValue: 'REQUEST_TIME' })),
  };
  const response = await fetch(`https://firestore.googleapis.com/v1/${DOCUMENTS}:commit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${firestoreToken}`, 'Content-Type': 'application/json', 'x-goog-user-project': PROJECT_ID },
    body: JSON.stringify({ writes: [write] }),
  });
  if (!response.ok) throw new Error(`Firestore ${path}: ${response.status} ${await response.text()}`);
}

/** The few Firestore calls this script uses: collection(…).doc(…).set(data). */
const reference = (path) => ({
  collection: (name) => ({ doc: (id) => reference(`${path}/${name}/${id}`) }),
  set: (data) => setDocument(path, data),
});
const db = { collection: (name) => ({ doc: (id) => reference(`${name}/${id}`) }) };

const CAMEROON = {
  country: 'CM',
  currency: 'XAF',
  timeZone: 'Africa/Douala',
  defaultLanguage: 'fr',
};

/** Applications each demo organization has switched on (core is always on). */
const ORGANIZATIONS = [
  {
    id: 'org_demo_douala_supermarket',
    name: 'Douala Supermarket',
    slug: 'douala-supermarket',
    businessType: 'supermarket',
    description: 'Supermarché de quartier à Akwa, Douala (organisation de démonstration).',
    phone: '+237 600 000 101',
    email: 'contact@douala-supermarket.test',
    taxIds: { niu: 'M000000000001X', rccm: 'RC/DLA/2026/B/0001' },
    applications: ['pos', 'community', 'knowledge'],
    people: [
      { key: 'owner', name: 'Marie Ngo Demo', role: 'org_owner' },
      { key: 'manager', name: 'Paul Ekwalla Demo', role: 'org_manager' },
      { key: 'cashier', name: 'Aïcha Bello Demo', role: 'org_staff' },
    ],
  },
  {
    id: 'org_demo_douala_beauty_salon',
    name: 'Douala Beauty Salon',
    slug: 'douala-beauty-salon',
    businessType: 'salon',
    description: 'Salon de coiffure et de beauté à Bonapriso, Douala (organisation de démonstration).',
    phone: '+237 600 000 202',
    email: 'contact@douala-beauty-salon.test',
    taxIds: null,
    applications: ['appointments'],
    people: [
      { key: 'owner', name: 'Grace Mbappe Demo', role: 'org_owner' },
      { key: 'staff', name: 'Sandrine Fotso Demo', role: 'org_staff' },
    ],
  },
  {
    id: 'org_demo_bright_future_academy',
    name: 'Bright Future Academy',
    slug: 'bright-future-academy',
    businessType: 'school',
    description: 'Training centre in Buea (demonstration organization).',
    phone: '+237 600 000 303',
    email: 'contact@bright-future-academy.test',
    taxIds: null,
    defaultLanguage: 'en',
    applications: ['courses', 'test-center', 'community'],
    people: [
      { key: 'owner', name: 'Emmanuel Tabi Demo', role: 'org_owner' },
      { key: 'teacher', name: 'Joy Nkeng Demo', role: 'org_manager' },
      { key: 'student', name: 'Kevin Ayuk Demo', role: 'org_member' },
    ],
  },
];

/** functions/src/organization-onboarding-transition.ts BASE_ORGANIZATION_ONBOARDING_STEPS */
const STEPS = ['organization_profile', 'owner_profile', 'invite_members', 'configuration'];

const saved = fs.existsSync(ACCOUNTS_FILE) ? JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8')) : {};

async function ensureUser(email, displayName) {
  saved[email] ??= randomBytes(12).toString('base64url');
  let user;
  try {
    user = await auth.getUserByEmail(email);
    await auth.updateUser(user.uid, { displayName, password: saved[email], emailVerified: true });
  } catch (error) {
    if (error.code !== 'auth/user-not-found') throw error;
    user = await auth.createUser({ email, displayName, password: saved[email], emailVerified: true });
  }
  const now = FieldValue.serverTimestamp();
  await db.collection('users').doc(user.uid).set(
    { email, displayName, platformRole: 'user', role: 'user', demo: true, updatedAt: now, createdAt: now },
    { merge: true },
  );
  const [firstName, ...rest] = displayName.split(' ');
  await db.collection('communityProfiles').doc(user.uid).set(
    { displayName, firstName, lastName: rest.join(' '), currentCountry: 'Cameroon', city: 'Douala', updatedAt: now, createdAt: now },
    { merge: true },
  );
  return user.uid;
}

async function seedOrganization(organization) {
  const now = FieldValue.serverTimestamp();
  const uids = {};
  for (const person of organization.people) {
    uids[person.key] = await ensureUser(`${person.key}@${organization.slug}.test`, person.name);
  }

  const organizationRef = db.collection('organizations').doc(organization.id);
  await organizationRef.set({
    id: organization.id,
    name: organization.name,
    normalizedName: organization.name.toLowerCase(),
    slug: organization.slug,
    description: organization.description,
    website: null,
    phone: organization.phone,
    email: organization.email,
    logoUrl: null,
    locationId: null,
    companyNumber: null,
    ...CAMEROON,
    defaultLanguage: organization.defaultLanguage ?? CAMEROON.defaultLanguage,
    businessType: organization.businessType,
    taxIds: organization.taxIds,
    status: 'active',
    ownerUserId: uids.owner,
    approvedAt: now,
    activatedAt: now,
    verified: true,
    active: true,
    demo: true,
    createdAt: now,
    updatedAt: now,
  }, { merge: true });

  for (const person of organization.people) {
    const membershipId = `${uids[person.key]}_${organization.id}`;
    await db.collection('organizationMemberships').doc(membershipId).set({
      id: membershipId,
      userId: uids[person.key],
      organizationId: organization.id,
      role: person.role,
      active: true,
      createdAt: now,
      updatedAt: now,
    }, { merge: true });
  }

  for (const applicationId of ['core', ...organization.applications]) {
    await organizationRef.collection('applications').doc(applicationId).set({
      applicationId,
      organizationId: organization.id,
      status: 'active',
      version: 1,
      provisioningStrategy: 'default',
      activatedAt: now,
      activatedBy: uids.owner,
      provisionedAt: now,
      configuration: {},
      provisioningError: null,
      updatedAt: now,
    }, { merge: true });
  }

  await db.collection('organizationOnboarding').doc(organization.id).set({
    id: organization.id,
    organizationId: organization.id,
    ownerUserId: uids.owner,
    status: 'completed',
    requiredSteps: STEPS,
    completedSteps: STEPS,
    currentStep: null,
    completedAt: now,
    startedAt: now,
    createdAt: now,
    updatedAt: now,
  }, { merge: true });

  console.log(`${organization.name}: ${organization.people.map((p) => `${p.key} (${p.role})`).join(', ')}; apps: core, ${organization.applications.join(', ')}`);
}

/** Stops before any write if a video organization or a foreign account is already there. */
async function checkVideoOrganization({ id, name, slug, people }) {
  const response = await fetch(`https://firestore.googleapis.com/v1/${DOCUMENTS}/organizationOnboarding/${id}`, {
    headers: { Authorization: `Bearer ${firestoreToken}`, 'x-goog-user-project': PROJECT_ID },
  });
  if (response.ok) throw new Error(`${name} already exists; running again would undo its logo and settings.`);
  if (response.status !== 404) throw new Error(`Firestore ${id}: ${response.status} ${await response.text()}`);
  for (const { key } of people) {
    const email = `${key}@${slug}.test`;
    if (saved[email]) continue;
    const exists = await auth.getUserByEmail(email).then(() => true, (error) => {
      if (error.code === 'auth/user-not-found') return false;
      throw error;
    });
    if (exists) throw new Error(`${email} exists, but its password is not in ${ACCOUNTS_FILE} here.`);
  }
}

const selected = videoKeys.length ? videoKeys.map((key) => VIDEO_ORGANIZATIONS[key]) : ORGANIZATIONS;
if (videoKeys.length) {
  for (const organization of selected) await checkVideoOrganization(organization);
  // Kept before the accounts exist, so that a run that stops halfway can be repeated.
  for (const { slug, people } of selected) {
    for (const { key } of people) saved[`${key}@${slug}.test`] ??= randomBytes(12).toString('base64url');
  }
  fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(saved, null, 2) + '\n');
}
for (const organization of selected) {
  await seedOrganization(organization);
}
fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(saved, null, 2) + '\n');
console.log(`Done. Demo sign-ins (email and password) are in ${ACCOUNTS_FILE}.`);
console.log('Roles reach the sign-in token through syncClaimsOnMembershipWrite once functions are deployed.');
