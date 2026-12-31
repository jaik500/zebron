// Reviews of a Market seller and a service with made-up people, on STAGING (zebron-staging) only.
//
//   node scripts/staging-reviews-test.mjs setup    Paul sells a stool and offers a service
//   node scripts/staging-reviews-test.mjs check    refusals, reviews, "Who bought it?", a reply and the stars
//   node scripts/staging-reviews-test.mjs french   the same reviews in French, for French pictures
//   node scripts/staging-reviews-test.mjs clean    remove everything the two steps made
//
// Needs the demo people of scripts/seed-staging-demo.mjs and
// scripts/staging-rewards-test.mjs, and a gcloud sign-in. Items, services and
// reviews go through the real functions, signed in as each demo person; only
// the conversations are written directly, in the shape ChatService writes.
// STAGING_ACCOUNTS: the accounts file, when it is in another checkout.
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const PROJECT_ID = 'zebron-staging';
const ACCOUNTS_FILE = process.env.STAGING_ACCOUNTS ?? 'scripts/.staging-demo-accounts.local.json';
const DOCUMENTS = `projects/${PROJECT_ID}/databases/(default)/documents`;
const NOTES = 'stagingTests/reviews';
const ITEM = 'review-test-stool';
const ITEM_TITLE = 'Wooden stool (demo)';
const SECOND = 'review-test-stool-2';
const SECOND_TITLE = 'Small stool (demo)';
const SERVICE_TITLE = 'Shop shelves arranged (demo)';
const SELLER = 'manager@douala-supermarket.test';
/** joy is named as the buyer; nadia only wrote; kevin got no answer. */
const BUYERS = {
  joy: 'teacher@bright-future-academy.test',
  nadia: 'newcomer@rewards-test.test',
  kevin: 'student@bright-future-academy.test',
};

const token = execSync('gcloud auth print-access-token', { encoding: 'utf8', shell: true }).trim();
const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'x-goog-user-project': PROJECT_ID };
const apiKey = fs.readFileSync('src/app/core/environment/environments.ts', 'utf8').split('staging: {')[1].match(/apiKey: '([^']+)'/)[1];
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
const write = (path, data) => request(`https://firestore.googleapis.com/v1/${DOCUMENTS}:commit`, {
  writes: [{ update: { name: `${DOCUMENTS}/${path}`, fields: toFields(data) } }],
});
const remove = (path) => request(`https://firestore.googleapis.com/v1/${DOCUMENTS}/${path}`, undefined, 'DELETE');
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
const review = (email, data) => callAs(email, 'reviewAction', 'save', { language: 'en', tags: [], text: '', ...data });
const market = (action, data) => callAs(SELLER, 'marketItemAction', action, data);

async function refused(label, promise, words) {
  let message = null;
  await promise.catch((error) => { message = error.message.trim(); });
  if (message === null) throw new Error(`FAILED ${label}: it was accepted`);
  if (!message.includes(words)) throw new Error(`FAILED ${label}: refused with "${message}"`);
  console.log(`ok  ${label}: "${message}"`);
}
function expect(label, value) {
  if (!value) throw new Error(`FAILED ${label}`);
  console.log(`ok  ${label}`);
}

async function listStool(seller, id, title, price) {
  const bucket = `${PROJECT_ID}.firebasestorage.app`;
  const path = `marketItems/${seller.uid}/${id}/stool.jpg`;
  // A drawing, so that nobody takes it for a real offer.
  const upload = await fetch(`https://firebasestorage.googleapis.com/v0/b/${bucket}/o?name=${encodeURIComponent(path)}`, {
    method: 'POST',
    headers: { Authorization: `Firebase ${seller.idToken}`, 'Content-Type': 'image/jpeg' },
    body: fs.readFileSync('scripts/staging-reviews-stool.jpg'),
  });
  const stored = await upload.json();
  if (!upload.ok) throw new Error(`Photo: ${JSON.stringify(stored).slice(0, 200)}`);
  const url = `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(path)}?alt=media&token=${stored.downloadTokens}`;
  await market('save', {
    id, title, category: 'home', description: 'An invented item for a test. Not for sale.', price, currency: 'XAF',
    condition: 'used', country: 'CM', city: 'Douala', neighbourhood: 'Akwa', delivery: false, photos: [{ url, path, width: 900, height: 900 }],
  });
}

async function setup() {
  const seller = await signIn(SELLER);
  if (!(await read(`serviceSellers/${seller.uid}`))?.marketRulesVersion) {
    await market('seller', { accept: true, birthDate: '1990-05-14', country: 'CM' });
  }
  await listStool(seller, ITEM, ITEM_TITLE, 7500);
  // Stays for sale, so that visitors can open the seller's page.
  await listStool(seller, SECOND, SECOND_TITLE, 5000);
  const service = await callAs(SELLER, 'serviceListingAction', 'save', {
    title: SERVICE_TITLE, category: 'business', description: 'An invented service for a test. Nobody offers this work.', country: 'CM', city: 'Douala',
    mode: 'onsite', price: 15000, currency: 'XAF', deliveryDays: 2, languages: ['English', 'French'], portfolio: [],
  });
  await write(NOTES, { serviceId: service.id, sellerId: seller.uid });
  console.log(`Ready: /market/${ITEM} and /services/${service.id}`);
}

const conversationPath = (key) => `communityConversations/review-test-${key}`;
async function converse(key, answered, { serviceId, sellerId }) {
  const { uid } = await signIn(BUYERS[key]);
  const [buyer, seller] = await Promise.all([read(`communityProfiles/${uid}`), read(`communityProfiles/${sellerId}`)]);
  const start = Date.now() - 600000;
  const card = { kind: 'market', id: ITEM, title: ITEM_TITLE, price: 7500, currency: 'XAF', photoUrl: '', sellerId };
  const service = { kind: 'service', id: serviceId, title: SERVICE_TITLE, price: 15000, currency: 'XAF', photoUrl: '', sellerId };
  const messages = [[uid, 'Hello, I am interested in your service.', service], [uid, 'Hello, is this still available?', card]];
  if (answered) messages.push([sellerId, 'Hello! Yes, it is.', null]);
  const [lastSender, lastText] = messages.at(-1);
  await write(conversationPath(key), {
    type: 'direct', participantIds: [uid, sellerId].sort(), item: card,
    participantInfo: [{ userId: uid, displayName: buyer?.displayName ?? key }, { userId: sellerId, displayName: seller?.displayName ?? 'Seller' }],
    lastMessage: lastText, lastMessageSenderId: lastSender, lastMessageAt: new Date(start + messages.length * 1000), createdAt: new Date(start), updatedAt: new Date(start),
  });
  for (const [index, [senderId, content, item]] of messages.entries()) {
    await write(`${conversationPath(key)}/messages/${index}`, { senderId, content, createdAt: new Date(start + index * 1000), ...(item ? { item } : {}) });
  }
}

async function check() {
  const notes = await read(NOTES);
  if (!notes) throw new Error('Run setup first.');
  const shop = { type: 'market-seller', itemKey: `m-${notes.sellerId}` };
  const service = { type: 'service', itemKey: notes.serviceId };
  await refused('seller, before writing', review(BUYERS.joy, { ...shop, rating: 5 }), 'once you have written to them about an item');
  await refused('service, before writing', review(BUYERS.joy, { ...service, rating: 5 }), 'once you have written to the provider');
  await refused('his own shop', review(SELLER, { ...shop, rating: 5 }), "can't review yourself");
  await Promise.all([converse('joy', true, notes), converse('nadia', true, notes), converse('kevin', false, notes)]);
  await refused('no answer yet', review(BUYERS.kevin, { ...shop, rating: 5 }), 'they have answered');

  await review(BUYERS.nadia, { ...shop, rating: 4, tags: ['quick-replies'], text: 'He answered within a few minutes and was polite.' });
  await market('status', { id: ITEM, status: 'sold' });
  const { buyers } = await market('buyers', { id: ITEM });
  expect(`Who bought it? lists the ${buyers.length} people who wrote: ${buyers.map((buyer) => buyer.name).join(', ')}`, buyers.length === 3);
  const { uid: joy } = await signIn(BUYERS.joy);
  await market('buyer', { id: ITEM, buyerId: joy });
  await refused('naming a buyer twice', market('buyer', { id: ITEM, buyerId: joy }), 'already said who bought');
  await review(BUYERS.joy, { ...shop, rating: 5, tags: ['as-described', 'friendly'], text: 'The stool was exactly as on the photo, and we met in a busy place.' });
  const id = `${shop.type}_${shop.itemKey}_${joy}`;
  const stored = await read(`reviews/${id}`);
  expect(`the buyer's review: ${stored?.status}, ${stored?.evidence}, "${stored?.about}"`, stored?.evidence === 'purchase' && stored.about === ITEM_TITLE);
  await callAs(SELLER, 'reviewAction', 'reply', { id, text: 'Thank you. Enjoy the stool!' });
  expect('the seller replied', (await read(`reviews/${id}`)).reply?.text);

  await review(BUYERS.nadia, { ...service, rating: 5, tags: ['good-work', 'on-time'], text: 'The shelves were arranged on time and the shop looks good.' });
  await review(BUYERS.joy, { ...service, rating: 4, tags: ['fair-price'] });
  for (const [key, email] of Object.entries(BUYERS)) {
    const { uid } = await signIn(email);
    for (const item of [shop, service]) {
      const found = await read(`reviews/${item.type}_${item.itemKey}_${uid}`);
      console.log(`    ${key}, ${item.type}: ${found ? `${found.status}, ${found.evidence}` : 'no review'}`);
    }
  }
  const stars = (await read('reviewSummaries/marketSellers'))?.sellers?.[shop.itemKey];
  console.log('    seller stars', stars, 'service stars', (await read(`serviceListings/${notes.serviceId}`)).rating);
  console.log(`Look at /market/seller/${notes.sellerId} and /services/${notes.serviceId}`);
}

/** The same reviews in French, for the French pictures. */
async function french() {
  const notes = await read(NOTES);
  if (!notes) throw new Error('Run setup and check first.');
  const shop = { type: 'market-seller', itemKey: `m-${notes.sellerId}`, language: 'fr' };
  const service = { type: 'service', itemKey: notes.serviceId, language: 'fr' };
  await review(BUYERS.nadia, { ...shop, rating: 4, tags: ['quick-replies'], text: 'Il a répondu en quelques minutes et il était poli.' });
  await review(BUYERS.joy, { ...shop, rating: 5, tags: ['as-described', 'friendly'], text: 'Le tabouret était exactement comme sur la photo. Rendez-vous dans un lieu fréquenté.' });
  const { uid } = await signIn(BUYERS.joy);
  await callAs(SELLER, 'reviewAction', 'reply', { id: `${shop.type}_${shop.itemKey}_${uid}`, text: 'Merci. Profitez bien du tabouret !' });
  await review(BUYERS.nadia, { ...service, rating: 5, tags: ['good-work', 'on-time'], text: 'Les étagères ont été rangées à temps et la boutique est belle.' });
  console.log('The reviews are in French.');
}

async function clean() {
  const notes = await read(NOTES);
  if (!notes) throw new Error('Nothing to remove.');
  const attempt = (label, promise) => promise.catch((error) => console.log(`${label}: ${error.message}`));
  for (const [key, email] of Object.entries(BUYERS)) {
    const { uid } = await signIn(email);
    for (const id of [`market-seller_m-${notes.sellerId}_${uid}`, `service_${notes.serviceId}_${uid}`]) {
      if (await read(`reviews/${id}`)) await attempt(id, callAs(email, 'reviewAction', 'delete', { id }));
    }
    for (const index of [0, 1, 2]) await remove(`${conversationPath(key)}/messages/${index}`);
    await remove(conversationPath(key));
  }
  await attempt('item', market('delete', { id: ITEM }));
  await attempt('second item', market('delete', { id: SECOND }));
  await attempt('service', callAs(SELLER, 'serviceListingAction', 'delete', { id: notes.serviceId }));
  await remove(`marketSales/${ITEM}`);
  await remove(NOTES);
  console.log('Removed.');
}

const step = { setup, check, french, clean }[process.argv[2]];
if (!step) throw new Error('Use setup, check, french or clean.');
await step();
