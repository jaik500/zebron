// A Quiz of the Week with made-up people, on STAGING (zebron-staging) only.
//
//   node scripts/staging-quiz-test.mjs admin      make Grace a platform administrator of staging
//   node scripts/staging-quiz-test.mjs open       Grace prepares a quiz with prizes; it opens in one minute
//   node scripts/staging-quiz-test.mjs answer     six demo people answer; five have five right answers
//   node scripts/staging-quiz-test.mjs flexible   badges only: four mixed questions, a correction, two people answer; then next, next
//   node scripts/staging-quiz-test.mjs again <id> after flexible: scores, past questions, use the quiz again
//   node scripts/staging-quiz-test.mjs next       move on: open -> checking -> picking -> finished, without waiting for days
//   node scripts/staging-quiz-test.mjs pick       three of them give their details and pick a number
//   node scripts/staging-quiz-test.mjs refuse     Grace refuses the requests to redeem; no money is paid
//   node scripts/staging-quiz-test.mjs report     show the quiz and the points
//   node scripts/staging-quiz-test.mjs remove <id> remove a test quiz that has not opened
//   node scripts/staging-quiz-test.mjs off        prizes off again
//   node scripts/staging-quiz-test.mjs admin-off  take Grace's role away again
//
// Needs the demo people of scripts/seed-staging-demo.mjs and
// scripts/staging-rewards-test.mjs, and the same gcloud sign-in. Everything
// goes through the real functions, signed in as each demo person; only `next`
// writes directly: it moves the times of the test quiz.
//
// Marie (owner@douala-supermarket.test) is left out on purpose: play with her
// account by hand.
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const PROJECT_ID = 'zebron-staging';
const ACCOUNTS_FILE = process.env.STAGING_ACCOUNTS ?? 'scripts/.staging-demo-accounts.local.json';
const DOCUMENTS = `projects/${PROJECT_ID}/databases/(default)/documents`;
const TEST_CHECKER = 'Test on staging (no teacher)';

const ADMIN = 'owner@douala-beauty-salon.test';
/** Made-up numbers in the 600 000 xxx range the demo organizations use. */
const PLAYERS = {
  paul: { email: 'manager@douala-supermarket.test', nickname: 'Etoile237', number: '600000401', operator: 'mtn' },
  aicha: { email: 'cashier@douala-supermarket.test', nickname: 'Mimosa', number: '600000402', operator: 'orange' },
  joy: { email: 'teacher@bright-future-academy.test', nickname: '', number: '600000403', operator: 'mtn' },
  kevin: { email: 'student@bright-future-academy.test' },
  nadia: { email: 'newcomer@rewards-test.test' },
  // One wrong answer.
  staff: { email: 'staff@douala-beauty-salon.test', wrong: true },
};

const q = (en, fr, choices, answer, whyEn, whyFr) => ({
  text: { en, fr }, choices: choices.map(([a, b]) => ({ en: a, fr: b ?? a })), answer, explanation: { en: whyEn, fr: whyFr },
});
const QUESTIONS = [
  q('What is 15% of 200?', 'Combien font 15 % de 200 ?', [['15'], ['30'], ['35'], ['45']], 1, '10% of 200 is 20 and 5% is 10: 20 + 10 = 30.', '10 % de 200 font 20 et 5 % font 10 : 20 + 10 = 30.'),
  q('Which gas do plants take from the air to make their food?', 'Quel gaz les plantes prennent-elles dans l’air pour fabriquer leur nourriture ?', [['Oxygen', 'L’oxygène'], ['Nitrogen', 'L’azote'], ['Carbon dioxide', 'Le dioxyde de carbone'], ['Hydrogen', 'L’hydrogène']], 2, 'In photosynthesis, plants use carbon dioxide, water and light.', 'Pendant la photosynthèse, les plantes utilisent le dioxyde de carbone, l’eau et la lumière.'),
  q('What is the highest mountain in Cameroon?', 'Quelle est la plus haute montagne du Cameroun ?', [['Mount Cameroon', 'Le mont Cameroun'], ['Mount Oku', 'Le mont Oku'], ['Mount Manengouba', 'Le mont Manengouba'], ['Mount Bamboutos', 'Les monts Bamboutos']], 0, 'Mount Cameroon is about 4,040 m high.', 'Le mont Cameroun atteint environ 4 040 m.'),
  q('A rectangle is 8 cm long and 5 cm wide. What is its area?', 'Un rectangle mesure 8 cm de long et 5 cm de large. Quelle est son aire ?', [['13 cm²'], ['26 cm²'], ['40 cm²'], ['45 cm²']], 2, 'Area = length × width = 8 × 5 = 40 cm².', 'Aire = longueur × largeur = 8 × 5 = 40 cm².'),
  q('Which part of a computer keeps your files when it is switched off?', 'Quelle partie de l’ordinateur garde vos fichiers quand il est éteint ?', [['The memory (RAM)', 'La mémoire vive (RAM)'], ['The screen', 'L’écran'], ['The processor', 'Le processeur'], ['The disk', 'Le disque']], 3, 'The disk keeps data without power; the RAM is emptied.', 'Le disque garde les données sans courant ; la RAM se vide.'),
];

const token = execSync('gcloud auth print-access-token', { encoding: 'utf8', shell: true }).trim();
const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'x-goog-user-project': PROJECT_ID };
const apiKey = fs.readFileSync('src/app/core/environment/environments.ts', 'utf8').split('staging: {')[1].match(/apiKey: '([^']+)'/)[1];
const accounts = JSON.parse(fs.readFileSync(ACCOUNTS_FILE, 'utf8'));

async function request(url, body, method = body ? 'POST' : 'GET', extra = headers) {
  const response = await fetch(url, { method, headers: extra, body: body && JSON.stringify(body) });
  const text = await response.text();
  const json = text ? JSON.parse(text) : {};
  if (!response.ok) throw Object.assign(new Error(`${json.error?.message ?? `HTTP ${response.status}`} ${json.error?.details?.id ?? ''}`), { status: response.status });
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
async function signIn(email) {
  if (!sessions.has(email)) {
    const result = await request(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`,
      { email, password: accounts[email], returnSecureToken: true }, 'POST', { 'Content-Type': 'application/json' });
    sessions.set(email, { uid: result.localId, idToken: result.idToken });
  }
  return sessions.get(email);
}
async function callAs(email, name, action, data = {}) {
  const { idToken } = await signIn(email);
  return (await request(`https://us-central1-${PROJECT_ID}.cloudfunctions.net/${name}`, { data: { action, ...data } }, 'POST',
    { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` })).result;
}
const play = (email, action, data) => callAs(email, 'weeklyQuizAction', action, data);
const manage = (action, data) => callAs(ADMIN, 'weeklyQuizAdminAction', action, data);

async function open() {
  const { settings } = await manage('overview');
  await manage('saveSettings', { settings: { ...settings, prizesOn: true }, rulesChecked: true });
  const { weekId } = await manage('createQuiz');
  const { problems } = await manage('saveDraft', { weekId, questions: QUESTIONS, checkedBy: TEST_CHECKER });
  if (problems.length) throw new Error(problems.join('\n'));
  await manage('schedule', { weekId, opensAt: Date.now() + 60000 });
  console.log(`Quiz ${weekId} opens in one minute`);
}

async function answer() {
  for (const [key, person] of Object.entries(PLAYERS)) {
    const { quiz } = await play(person.email, 'state');
    if (quiz?.phase !== 'open') throw new Error(`The quiz is not open (${quiz?.phase ?? 'none'}).`);
    if (quiz.answered) { console.log(`${key}: already answered`); continue; }
    const answers = quiz.questions.map((shown) => {
      const known = QUESTIONS.find((question) => question.text.en === shown.text.en);
      return shown.choices.findIndex((choice) => choice.en === known.choices[known.answer].en);
    });
    if (person.wrong) answers[0] = (answers[0] + 1) % 4;
    await play(person.email, 'submit', { weekId: quiz.weekId, answers, ageOk: true, inCameroon: true, language: 'fr' });
    console.log(`${key}: answered`);
  }
}

/** Four questions: true or false, six choices, four and three choices. The first one has a mistake, corrected in "flexible". */
const say = (en, fr) => ({ en, fr });
const MIXED = [
  { text: say('Lake Chad is a sea.', 'Le lac Tchad est une mer.'), choices: [say('True', 'Vrai'), say('False', 'Faux')], answer: 0, explanation: say('It is a lake.', 'C’est un lac.') },
  { text: say('How many sides does a hexagon have?', 'Combien de côtés a un hexagone ?'), choices: ['3', '4', '5', '6', '7', '8'].map((n) => say(n, n)), answer: 3, explanation: say('Hexa means six.', 'Hexa veut dire six.') },
  { text: say('What is 12 x 12?', 'Combien font 12 x 12 ?'), choices: ['124', '132', '144', '156'].map((n) => say(n, n)), answer: 2, explanation: say('12 x 12 = 144.', '12 x 12 = 144.') },
  { text: say('Which one is a planet?', 'Laquelle est une planète ?'), choices: [say('The Moon', 'La Lune'), say('Mars', 'Mars'), say('The Sun', 'Le Soleil')], answer: 1, explanation: say('Mars is the fourth planet.', 'Mars est la quatrième planète.') },
];
function check(label, value) {
  if (!value) throw new Error(`FAILED ${label}`);
  console.log(`ok  ${label}`);
}
async function refused(label, promise, words) {
  const message = await promise.then(() => '', (error) => error.message);
  check(`${label}: "${message}"`, message.includes(words));
}

/** Any number of questions, a correction while someone has the page open, and a quiz used again. Badges only. */
async function flexible() {
  const { settings } = await manage('overview');
  await manage('saveSettings', { settings: { ...settings, prizesOn: false } });
  const { weekId } = await manage('createQuiz');
  const draft = { weekId, questions: MIXED, checkedBy: TEST_CHECKER, pass: 3 };
  check('the draft is complete', !(await manage('saveDraft', draft)).problems.length);
  await manage('schedule', { weekId, opensAt: Date.now() });
  const [first, second] = Object.values(PLAYERS);
  const right = (quiz, wrong = 0) => quiz.questions.map((shown, index) => {
    const known = MIXED.find((question) => question.text.en === shown.text.en);
    const answer = known === MIXED[0] ? 'False' : known.choices[known.answer].en;
    const at = shown.choices.findIndex((choice) => choice.en === answer);
    return index < wrong ? (at + 1) % shown.choices.length : at;
  });
  const submit = (person, quiz, wrong) => play(person.email, 'submit', { weekId, version: quiz.version, answers: right(quiz, wrong), ageOk: true, inCameroon: true, language: 'fr' });
  const old = (await play(first.email, 'state', { fresh: true })).quiz;
  check(`${old.total} questions, ${old.pass} right for the badge`, old.weekId === weekId && old.total === 4 && old.pass === 3);
  check('nobody has played: it can be corrected', (await manage('quiz', { weekId })).editable);
  const corrected = MIXED.map((question, index) => (index ? question : { ...question, answer: 1 }));
  await manage('editQuiz', { ...draft, questions: corrected });
  await refused('the page opened before the correction', submit(first, old), 'corrected a moment ago');
  await submit(first, (await play(first.email, 'state', { fresh: true })).quiz, 1);
  await submit(second, (await play(second.email, 'state', { fresh: true })).quiz, 2);
  await refused('a correction after an answer', manage('editQuiz', { ...draft, questions: corrected }), 'already sent answers');
  console.log(`Now: next, next, then "again ${weekId}"`);
}

/** After "flexible" and two times "next". */
async function again() {
  const from = process.argv[3];
  const [first, second] = Object.values(PLAYERS);
  const scores = await Promise.all([first, second].map(async (person) => (await play(person.email, 'past', { weekId: from })).quiz));
  check(`scores ${scores.map((quiz) => quiz.score)}, badges ${scores[0].perfect}`, scores[0].score === 3 && scores[1].score === 2 && scores[0].perfect === 1);
  const past = (await manage('pastQuestions')).questions;
  check(`${past.length} past questions`, past.some((item) => item.text.en === MIXED[1].text.en));
  const { weekId } = await manage('createQuiz', { from });
  const copy = await manage('quiz', { weekId });
  check('the copy has the questions, marked as used', copy.questions.length === 4 && copy.pass === 3 && copy.usedAt.every(Boolean) && !copy.checkedBy);
  const { settings } = await manage('overview');
  await manage('saveDraft', { weekId, questions: MIXED, checkedBy: TEST_CHECKER, pass: 4 });
  await manage('saveSettings', { settings: { ...settings, prizesOn: true }, rulesChecked: true });
  await refused('used questions with prizes', manage('schedule', { weekId, opensAt: Date.now() + 86400000 }), 'not complete');
  await manage('saveSettings', { settings: { ...settings, prizesOn: false } });
  await manage('deleteDraft', { weekId });
}

/** Moves the test quiz to its next time, then runs the job. */
async function next() {
  const settings = await read('pickSettings/current');
  const item = settings?.schedule?.[0];
  if (!item) throw new Error('No quiz is running.');
  const week = await read(`pickWeekly/${item.weekId}`);
  if (week.checkedBy !== TEST_CHECKER) throw new Error('This is not the test quiz. Nothing was changed.');
  const key = { scheduled: 'closesAt', checking: 'picksOpenAt', picking: 'endsAt' }[week.status];
  if (!key) throw new Error(`Nothing to move (${week.status}).`);
  const by = week[key] - (Date.now() - 3 * 60000);
  const times = {};
  for (const name of ['closesAt', 'picksOpenAt', 'endsAt']) if (week[name] >= week[key]) times[name] = week[name] - by;
  await write(`pickWeekly/${item.weekId}`, times);
  await write('pickSettings/current', { schedule: settings.schedule.map((entry) => (entry.weekId === item.weekId ? { ...entry, ...times, dueAt: 0 } : entry)) });
  console.log('Done:', (await manage('run')).done);
}

async function pick() {
  for (const [key, person] of Object.entries(PLAYERS).filter(([, one]) => one.number)) {
    const { quiz, me } = await play(person.email, 'state');
    if (!me.details) {
      await play(person.email, 'saveDetails', { nickname: person.nickname, payoutNumber: person.number, operator: person.operator, birthDate: '1995-04-12', acceptRules: true });
    }
    if (quiz.pick.number) { console.log(`${key}: already picked`); continue; }
    const free = Array.from({ length: quiz.pick.numbers }, (_, i) => i + 1).filter((n) => !quiz.pick.taken.includes(n));
    const number = free[Math.floor(Math.random() * free.length)];
    const result = await play(person.email, 'pick', { weekId: quiz.weekId, number });
    console.log(`${key}: number ${number}`, JSON.stringify(result));
  }
}

/** "Paid" without a reference must not be accepted; then each request is refused and the points come back. */
async function refuse() {
  for (const item of (await manage('requests')).asked) {
    await manage('answerRequest', { id: item.id, paid: true, method: 'airtime' })
      .then(() => { throw new Error('Paid was accepted without a reference.'); }, (error) => console.log('Not accepted:', error.message));
    await manage('answerRequest', { id: item.id, paid: false, reason: 'Test on staging' });
    console.log(`${item.name}: ${item.points} points refused`);
  }
}

async function report() {
  const { settings, quizzes, money, waiting } = await manage('overview');
  console.log('Prizes', settings.prizesOn ? 'on' : 'off', JSON.stringify({ money, waiting }));
  console.table(quizzes);
  for (const [key, person] of Object.entries(PLAYERS)) {
    const { me } = await play(person.email, 'points');
    console.log(`${key}: badges ${me.badges}, streak ${me.streak}, points ${me.balance}, asked ${me.asked}`);
  }
}

async function off() {
  const { settings } = await manage('overview');
  await manage('saveSettings', { settings: { ...settings, prizesOn: false } });
  console.log('Prizes off');
}

async function setAdmin(on) {
  const { uid } = await signIn(ADMIN);
  const user = await read(`users/${uid}`);
  if (user?.email !== ADMIN || user.demo !== true) throw new Error('Not the demo account. Nothing was changed.');
  await write(`users/${uid}`, { platformRole: on ? 'platform-admin' : 'user', updatedAt: new Date() });
  console.log(`${ADMIN} is ${on ? 'now' : 'no longer'} a platform administrator of ${PROJECT_ID}`);
}

/** Marie, who prepares quizzes by hand on the page; she must be a platform administrator. */
const PREPARED_BY = 'owner@douala-supermarket.test';

/** Removes a test quiz that has not opened: back to draft, then deleted. */
async function remove() {
  const weekId = process.argv[3];
  const week = await read(`pickWeekly/${weekId}`);
  if (week?.checkedBy !== TEST_CHECKER) throw new Error('This is not a test quiz. Nothing was changed.');
  if (week.status === 'scheduled') await callAs(PREPARED_BY, 'weeklyQuizAdminAction', 'backToDraft', { weekId });
  await callAs(PREPARED_BY, 'weeklyQuizAdminAction', 'deleteDraft', { weekId });
  console.log(`Quiz ${weekId} removed`);
}

const steps = { remove, open, answer, flexible, again, next, pick, refuse, report, off, admin: () => setAdmin(true), 'admin-off': () => setAdmin(false) };
const step = steps[process.argv[2]];
if (!step) {
  console.log(`Use: ${Object.keys(steps).join(', ')}`);
  process.exit(1);
}
await step();
