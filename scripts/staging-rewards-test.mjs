// A rewards campaign with made-up members, on STAGING (zebron-staging) only.
//
//   node scripts/staging-rewards-test.mjs setup    switch the test campaign on, join the members
//   node scripts/staging-rewards-test.mjs day      one day of activity (run it once a day)
//   node scripts/staging-rewards-test.mjs points   run the nightly points job now
//   node scripts/staging-rewards-test.mjs report   show everybody's points
//   node scripts/staging-rewards-test.mjs stop     switch the test campaign off
//   node scripts/staging-rewards-test.mjs admin      make Grace a platform administrator of staging
//   node scripts/staging-rewards-test.mjs admin-off  take the role away again
//
// Needs the demo people of scripts/seed-staging-demo.mjs and the same gcloud
// sign-in. Joining, invitations, active days and post views go through the
// real functions, signed in as each demo person. Posts, reactions, a course
// and an exam are written directly. `setup` also writes the campaign, with
// the fields Admin -> Rewards saves, because staging starts with no platform
// admin. seed-staging-demo.mjs also takes Grace's role away when it runs.
//
// Marie (owner@douala-supermarket.test) is left out on purpose: join with her
// account to try the form by hand.
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';

import { DEFAULT_PROGRAM, addDays, checkProgram, dayStartMs, doualaDay } from '../functions/src/rewards-policy.ts';

const PROJECT_ID = 'zebron-staging';
const ACCOUNTS_FILE = 'scripts/.staging-demo-accounts.local.json';
const DOCUMENTS = `projects/${PROJECT_ID}/databases/(default)/documents`;
const NEWCOMER = 'newcomer@rewards-test.test';
const TEST_NAME = 'Rewards test (staging)';

/** Made-up numbers in the 600 000 xxx range the demo organizations use. */
const MEMBERS = {
  paul: { email: 'manager@douala-supermarket.test', number: '600000401', operator: 'mtn' },
  aicha: { email: 'cashier@douala-supermarket.test', number: '600000402', operator: 'orange' },
  joy: { email: 'teacher@bright-future-academy.test', number: '600000403', operator: 'mtn' },
  kevin: { email: 'student@bright-future-academy.test', number: '600000404', operator: 'orange' },
  newcomer: { email: NEWCOMER, number: '600000405', operator: 'mtn' },
};
/** Not a member of the campaign: staff cannot take part. */
const ADMIN = 'owner@douala-beauty-salon.test';
/** Not in the program: they only read and react. */
const READERS = ['staff@douala-beauty-salon.test', 'owner@douala-beauty-salon.test', 'owner@bright-future-academy.test'];

const token = execSync('gcloud auth print-access-token', { encoding: 'utf8', shell: true }).trim();
const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'x-goog-user-project': PROJECT_ID };
const apiKey = /projectId: 'zebron-staging'/.test(fs.readFileSync('src/app/core/environment/environments.ts', 'utf8'))
  ? fs.readFileSync('src/app/core/environment/environments.ts', 'utf8').split('staging: {')[1].match(/apiKey: '([^']+)'/)[1]
  : null;
if (!apiKey) throw new Error('The staging settings were not found in environments.ts.');
const accounts = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8'));

async function request(url, body, method = body ? 'POST' : 'GET', extra = headers) {
  const response = await fetch(url, { method, headers: extra, body: body && JSON.stringify(body) });
  const text = await response.text();
  const json = text ? JSON.parse(text) : {};
  if (!response.ok) throw Object.assign(new Error(json.error?.message ?? `HTTP ${response.status}`), { status: response.status });
  return json;
}

const toValue = (value) => {
  if (value === null || value === undefined) return { nullValue: null };
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (typeof value === 'string') return { stringValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toValue) } };
  return { mapValue: { fields: toFields(value) } };
};
const toFields = (object) => Object.fromEntries(Object.entries(object).map(([key, value]) => [key, toValue(value)]));
const fromValue = (value) => {
  if ('integerValue' in value) return Number(value.integerValue);
  if ('mapValue' in value) return fromFields(value.mapValue.fields);
  if ('arrayValue' in value) return (value.arrayValue.values ?? []).map(fromValue);
  return Object.values(value)[0];
};
const fromFields = (fields = {}) => Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, fromValue(value)]));

/** Merges fields into a document. */
const write = (path, data) => request(`https://firestore.googleapis.com/v1/${DOCUMENTS}:commit`, {
  writes: [{ update: { name: `${DOCUMENTS}/${path}`, fields: toFields(data) }, updateMask: { fieldPaths: Object.keys(data) } }],
});
async function read(path) {
  try {
    return fromFields((await request(`https://firestore.googleapis.com/v1/${DOCUMENTS}/${path}`)).fields);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

const sessions = new Map();
/** Signs a demo person in: { uid, idToken }. */
async function signIn(email) {
  if (!sessions.has(email)) {
    const result = await request(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
      { email, password: accounts[email], returnSecureToken: true }, 'POST', { 'Content-Type': 'application/json' });
    sessions.set(email, { uid: result.localId, idToken: result.idToken });
  }
  return sessions.get(email);
}
/** Calls a staging function as a demo person. */
async function callAs(email, name, data) {
  const { idToken } = await signIn(email);
  return (await request(`https://us-central1-${PROJECT_ID}.cloudfunctions.net/${name}`, { data }, 'POST',
    { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` })).result;
}

const today = doualaDay(Date.now());
const at = (day, hour) => new Date(dayStartMs(day) + hour * 3600000);

/** A public post with three readers reacting. */
async function post(email, day, when) {
  const { uid } = await signIn(email);
  const profile = await read(`communityProfiles/${uid}`) ?? {};
  const id = `rewardstest_${uid.slice(0, 8)}_${day}`;
  if (await read(`communityPosts/${id}`)) return id;
  await write(`communityPosts/${id}`, {
    authorId: uid,
    author: { id: uid, displayName: profile.displayName ?? 'Demo', photoUrl: profile.photoUrl ?? null, firstName: profile.firstName ?? '', lastName: profile.lastName ?? '' },
    topicId: 'general', topicName: 'General',
    title: `Rewards test ${day}`, content: 'Test post for the rewards campaign on staging.',
    mediaUrls: [], tags: [], status: 'published', moderationStatus: 'approved',
    commentCount: 0, viewCount: 0, organizationId: null, country: 'CM',
    reactionCounts: { love: 0, laugh: 0, celebrate: 0, support: 0, helpful: 0, like: READERS.length },
    createdAt: when, updatedAt: when,
  });
  for (const reader of READERS) {
    const { uid: userId } = await signIn(reader);
    await write(`communityPosts/${id}/reactions/${userId}`, { type: 'like', userId, createdAt: when });
  }
  return id;
}

async function ensureNewcomer() {
  if (!accounts[NEWCOMER]) {
    accounts[NEWCOMER] = randomBytes(12).toString('base64url');
    fs.writeFileSync(ACCOUNTS_FILE, `${JSON.stringify(accounts, null, 2)}\n`);
  }
  const admin = `https://identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts`;
  const found = await request(`${admin}:lookup`, { email: [NEWCOMER] });
  if (found.users?.length) return;
  const created = await request(admin, { email: NEWCOMER, password: accounts[NEWCOMER], displayName: 'Nadia Essomba Demo', emailVerified: true });
  const now = new Date();
  await write(`users/${created.localId}`, { email: NEWCOMER, displayName: 'Nadia Essomba Demo', platformRole: 'user', role: 'user', demo: true, createdAt: now, updatedAt: now });
  await write(`communityProfiles/${created.localId}`, { displayName: 'Nadia Essomba Demo', firstName: 'Nadia', lastName: 'Essomba Demo', currentCountry: 'Cameroon', city: 'Douala', createdAt: now, updatedAt: now });
}

async function setup() {
  const stored = await read('rewardProgram/current');
  if (stored && stored.name !== TEST_NAME) throw new Error('Staging has another campaign already. Nothing was changed.');
  if (!stored) {
    // From yesterday, so the first points show at once, until the newcomer
    // is 7 days old and the invitation can count.
    const checked = checkProgram({ ...DEFAULT_PROGRAM, name: TEST_NAME, active: true, startDate: addDays(today, -1), endDate: addDays(today, 7) });
    if (!checked.ok) throw new Error(checked.message);
    const { lastProcessedDay, ...program } = checked.value;
    await write('rewardProgram/current', { ...program, updatedAt: new Date(), updatedBy: 'staging-rewards-test' });
    console.log(`Campaign on: ${program.startDate} to ${program.endDate}`);
  } else if (!stored.active) {
    await write('rewardProgram/current', { active: true });
    console.log('Campaign on again');
  }
  await ensureNewcomer();

  for (const [key, member] of Object.entries(MEMBERS)) {
    const { uid } = await signIn(member.email);
    if (key === 'newcomer') {
      const inviter = await read(`rewardMembers/${(await signIn(MEMBERS.paul.email)).uid}`);
      console.log('Invitation from Paul:', await callAs(member.email, 'rewardsAction', { action: 'attachInvite', code: inviter.inviteCode }));
    }
    if ((await read(`rewardMembers/${uid}`))?.enrolled) continue;
    await callAs(member.email, 'rewardsAction', {
      action: 'join', payoutNumber: member.number, operator: member.operator, birthDate: '1995-04-12', acceptRules: true,
    });
    console.log(`${key} joined`);
  }

  // Yesterday's activity, so the points job has something to work out now.
  const program = await read('rewardProgram/current');
  const first = program.startDate;
  const when = at(first, 12);
  const helpful = await post(MEMBERS.paul.email, addDays(first, -1), at(addDays(first, -1), 12));
  const paul = await signIn(MEMBERS.paul.email);
  for (const reader of READERS) {
    const { uid: userId } = await signIn(reader);
    const path = `communityPosts/${helpful}/views/${userId}`;
    if (!(await read(path))) await write(path, { userId, postId: helpful, authorId: paul.uid, lastViewedAt: when });
  }
  const kevin = await signIn(MEMBERS.kevin.email);
  await write(`users/${kevin.uid}/courseProgress/rewards_test_course`, { userId: kevin.uid, courseId: 'rewards_test_course', status: 'completed', completedAt: when });
  await write('quizResults/rewards_test_exam', { userId: kevin.uid, quizId: 'rewards_test_quiz', scorePercentage: 80, mode: 'exam', completedAt: when });
  await write('quizResults/rewards_test_failed_exam', { userId: kevin.uid, quizId: 'rewards_test_quiz_2', scorePercentage: 60, mode: 'exam', completedAt: when });
}

async function day() {
  for (const key of ['paul', 'kevin', 'newcomer']) {
    console.log(`${key} active today:`, await callAs(MEMBERS[key].email, 'rewardsAction', { action: 'activeDay' }));
  }
  for (const key of ['paul', 'newcomer']) {
    const postId = await post(MEMBERS[key].email, today, new Date());
    for (const reader of READERS) await callAs(reader, 'recordCommunityPostView', { postId });
    console.log(`${key} posted; ${READERS.length} people opened and liked it`);
  }
}

async function points() {
  const before = (await read('rewardProgram/current'))?.lastProcessedDay ?? '';
  await request(`https://cloudscheduler.googleapis.com/v1/projects/${PROJECT_ID}/locations/us-central1/jobs/firebase-schedule-computeRewardPoints-us-central1:run`, {});
  for (let i = 0; i < 18; i++) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    const done = (await read('rewardProgram/current'))?.lastProcessedDay ?? '';
    if (done !== before) return console.log(`Points worked out up to ${done}`);
  }
  console.log(`No new day to work out (last: ${before || 'none'})`);
}

async function report() {
  const program = await read('rewardProgram/current');
  if (!program) return console.log('No campaign on staging.');
  console.log(`${program.name}: ${program.active ? 'on' : 'off'}, ${program.startDate} to ${program.endDate}, worked out to ${program.lastProcessedDay || 'nothing yet'}`);
  for (const [key, { email }] of Object.entries(MEMBERS)) {
    const { uid } = await signIn(email);
    const member = await read(`rewardMembers/${uid}`);
    if (!member) { console.log(`${key}: not joined`); continue; }
    console.log(`${key}: ${member.points} points, ${member.qualified ? 'qualified' : 'not qualified yet'}, active days ${(member.activeDays ?? []).length}`, JSON.stringify(member.byAction ?? {}));
  }
}

async function stop() {
  const stored = await read('rewardProgram/current');
  if (stored?.name !== TEST_NAME) throw new Error('The test campaign is not on staging. Nothing was changed.');
  await write('rewardProgram/current', { active: false });
  console.log('Campaign off');
}

async function setAdmin(on) {
  const { uid } = await signIn(ADMIN);
  const user = await read(`users/${uid}`);
  if (user?.email !== ADMIN || user.demo !== true) throw new Error('Not the demo account. Nothing was changed.');
  await write(`users/${uid}`, { platformRole: on ? 'platform-admin' : 'user', updatedAt: new Date() });
  console.log(`${ADMIN} is ${on ? 'now' : 'no longer'} a platform administrator of ${PROJECT_ID}`);
}

const steps = { setup, day, points, report, stop, admin: () => setAdmin(true), 'admin-off': () => setAdmin(false) };
const step = steps[process.argv[2]];
if (!step) {
  console.log('Use: setup, day, points, report, stop, admin or admin-off');
  process.exit(1);
}
await step();
