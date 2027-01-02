// Shop orders (ZEB-PLT-ARC-012) with made-up people, on STAGING (zebron-staging) only.
//
//   node scripts/staging-shop-orders-test.mjs on       switch online orders on for Douala Supermarket
//   node scripts/staging-shop-orders-test.mjs setup    invented settings and products, saved by its manager
//   node scripts/staging-shop-orders-test.mjs check    delivery, pickup, refusals, cancellation, last piece, same order twice
//   node scripts/staging-shop-orders-test.mjs late     an order nobody answers; run `after` 20 minutes later
//   node scripts/staging-shop-orders-test.mjs after    that order must be cancelled by itself
//   node scripts/staging-shop-orders-test.mjs answer <order> <step> [value]   one step of the shop (minutes, courier or code)
//   node scripts/staging-shop-orders-test.mjs measure  one action in each minute (7 minutes), to read their cost with `reads`
//   node scripts/staging-shop-orders-test.mjs reads    reads and writes of zebron-pos in the last 30 minutes, by minute
//   node scripts/staging-shop-orders-test.mjs off      switch online orders off again
//
// Needs the demo people of scripts/seed-staging-demo.mjs and a gcloud sign-in.
// Every step goes through the real functions, signed in as a demo person; only
// on and off write the switch directly, as staging has no demo administrator.
// STAGING_ACCOUNTS: the accounts file, when it is in another checkout.
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';

const PROJECT = 'zebron-staging';
const SITE = 'https://zebron--zebron-staging.us-east4.hosted.app';
const ACCOUNTS = JSON.parse(fs.readFileSync(process.env.STAGING_ACCOUNTS ?? 'scripts/.staging-demo-accounts.local.json', 'utf8'));
const MANAGER = 'manager@douala-supermarket.test';
const CASHIER = 'cashier@douala-supermarket.test';
const ANNA = 'teacher@bright-future-academy.test';
const BEN = 'newcomer@rewards-test.test';
const NOTE = '.angular/staging-shop-order.txt';

const token = execSync('gcloud auth print-access-token', { encoding: 'utf8', shell: true }).trim();
const google = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'x-goog-user-project': PROJECT };
const apiKey = fs.readFileSync('src/app/core/environment/environments.ts', 'utf8').split('staging: {')[1].match(/apiKey: '([^']+)'/)[1];
const json = async (url, body, headers = { 'Content-Type': 'application/json' }, method = body ? 'POST' : 'GET') => {
  const answer = await fetch(url, { method, headers, body: body && JSON.stringify(body) });
  const value = await answer.json().catch(() => ({}));
  if (!answer.ok) throw Object.assign(new Error(value.error?.message ?? `HTTP ${answer.status}`), { details: value.error?.details ?? {}, status: answer.status });
  return value;
};

const signedIn = new Map();
const signIn = (email) => {
  if (!signedIn.has(email)) {
    signedIn.set(email, json(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`, { email, password: ACCOUNTS[email], returnSecureToken: true }));
  }
  return signedIn.get(email);
};
const times = [];
async function call(email, op, data = {}) {
  const headers = { 'Content-Type': 'application/json', ...(email ? { Authorization: `Bearer ${(await signIn(email)).idToken}` } : {}) };
  const start = Date.now();
  try {
    return (await json(`https://us-central1-${PROJECT}.cloudfunctions.net/shopAction`, { data: { op, ...data } }, headers)).result;
  } finally {
    times.push([op, Date.now() - start]);
  }
}
async function refused(label, promise, id) {
  const error = await promise.then(() => null, (reason) => reason);
  if (!error) throw new Error(`FAILED ${label}: accepted`);
  if (!error.message.includes(id)) throw new Error(`FAILED ${label}: "${error.message}"`);
  console.log(`ok  ${label}: ${error.message.slice(0, 90)}`);
  return error;
}
function expect(label, value) {
  if (!value) throw new Error(`FAILED ${label}`);
  console.log(`ok  ${label}`);
}

// ------------------------------------------------------------ the shop
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/zebron-pos/documents`;
async function organization() {
  const found = await json(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:runQuery`, {
    structuredQuery: { from: [{ collectionId: 'organizationMemberships' }], where: { fieldFilter: { field: { fieldPath: 'userId' }, op: 'EQUAL', value: { stringValue: (await signIn(MANAGER)).localId } } }, limit: 5 },
  }, google);
  const roles = found.flatMap((entry) => (entry.document ? [entry.document.fields] : []));
  return roles.find((entry) => entry.role.stringValue === 'org_manager' && !entry.organizationId.stringValue.startsWith('demo_')).organizationId.stringValue;
}
async function allow(on) {
  const id = await organization();
  await json(`${BASE}/tenants/${id}?updateMask.fieldPaths=shopOrders&currentDocument.exists=true`, { fields: { shopOrders: { booleanValue: on } } }, google, 'PATCH');
  console.log(`Online orders ${on ? 'on' : 'off'} for ${id}`);
}

async function shop() {
  const organizationId = await organization();
  const now = await call(MANAGER, 'setup', { organizationId });
  return { organizationId, storeId: now.storeId, settings: now.settings, as: (op, data) => call(MANAGER, op, { organizationId, storeId: now.storeId, ...data }) };
}

async function setup() {
  const { organizationId, storeId, as } = await shop();
  const { products } = await as('products');
  const good = products.filter((product) => !product.why);
  console.log(`${products.length} products, ${good.length} possible; not possible: ${products.filter((product) => product.why).map((product) => `${product.en} (${product.why})`).join(', ') || 'none'}`);
  const day = { from: '07:00', to: '22:00' };
  const { settings } = await as('save', {
    settings: {
      receive: true, paused: false, name: 'Kolaba Market', phone: '+237 670 00 00 00', district: 'Akwa', city: 'Douala', hours: [day, day, day, day, day, day, day], pickup: true,
      areas: [{ name: 'Akwa', fee: 500, minimum: 2000 }, { name: 'Bonapriso', fee: 1000, minimum: 5000 }, { name: 'Deïdo', fee: 1000, minimum: 5000 }],
      products: good.slice(0, 40).map((product) => product.id), allowedGoods: true,
    },
  });
  console.log(`${organizationId} ${storeId}\n${SITE}/shop/${settings.address}: ${settings.products.length} products`);
}

// ------------------------------------------------------------ orders
const newId = () => randomBytes(12).toString('hex');
async function page(address) {
  const answer = await fetch(`${SITE}/api/shop/${address}`);
  return { status: answer.status, value: await answer.json(), bytes: Number(answer.headers.get('content-length') ?? 0) };
}
const orderOf = ({ organizationId, storeId }, goods, more = {}) => {
  const lines = goods.map(([good, qty]) => ({ productId: good.i, qty }));
  const sum = goods.reduce((total, [good, qty]) => total + good.p * qty, 0);
  return { organizationId, storeId, orderId: newId(), lines, way: 'delivery', area: 'Akwa', landmark: 'Invented: blue gate behind the pharmacy', phone: '+237 690 00 00 00', note: '', pay: 'cash', adult: true, language: 'en', total: sum + 500, ...more };
};

async function check() {
  const place = await shop();
  const { as } = place;
  const fresh = await call(null, 'page', { address: place.settings.address });
  const goods = fresh.goods.filter((good) => good.a && good.p >= 500);
  const many = (good) => [good, Math.ceil(2000 / good.p)];
  const [first, second] = goods;
  expect('the page has names, prices and no stock', first.f && first.p && !JSON.stringify(fresh).includes('stock'));

  // Delivery, to the end.
  const input = orderOf(place, [many(first), [second, 1]]);
  const sent = await call(ANNA, 'send', input);
  expect(`delivery ${sent.order.no} sent, no code yet`, sent.order.status === 'sent' && !sent.order.code && !sent.again);
  expect('the same order again is one order', (await call(ANNA, 'send', input)).order.no === sent.order.no);
  await refused('another person reads it', call(BEN, 'order', { orderId: input.orderId }), 'ZORD-ORD-016');
  await refused('a cashier answers', call(CASHIER, 'answer', { organizationId: place.organizationId, storeId: place.storeId, orderId: input.orderId, step: 'accept', minutes: 20 }), 'ZORD-ACC-002');
  await refused('somebody else answers', call(BEN, 'answer', { organizationId: place.organizationId, storeId: place.storeId, orderId: input.orderId, step: 'accept', minutes: 20 }), 'ZORD-ACC-002');
  const accepted = await as('answer', { orderId: input.orderId, step: 'accept', minutes: 20 });
  expect('accepted; the shop does not see the code', accepted.order.status === 'accepted' && !('code' in accepted.order));
  const { order: mine } = await call(ANNA, 'order', { orderId: input.orderId });
  await refused('the customer cancels too late', call(ANNA, 'cancel', { orderId: input.orderId }), 'ZORD-ORD-015');
  await as('answer', { orderId: input.orderId, step: 'ready' });
  await as('answer', { orderId: input.orderId, step: 'leave', courier: 'Samuel' });
  await refused('a wrong code', as('answer', { orderId: input.orderId, step: 'done', code: mine.code === '0000' ? '0001' : '0000' }), 'ZORD-ORD-020');
  expect('delivered with the code', (await as('answer', { orderId: input.orderId, step: 'done', code: mine.code })).order.status === 'delivered');

  // Pickup.
  const pickup = orderOf(place, [[first, 1]], { way: 'pickup', area: '', landmark: '', total: first.p, language: 'fr' });
  await call(BEN, 'send', pickup);
  await as('answer', { orderId: pickup.orderId, step: 'accept', minutes: 5 });
  await as('answer', { orderId: pickup.orderId, step: 'ready' });
  const { order: waiting } = await call(BEN, 'order', { orderId: pickup.orderId });
  expect('picked up', (await as('answer', { orderId: pickup.orderId, step: 'done', code: waiting.code })).order.status === 'picked_up');

  // Refused, then cancelled by the customer.
  const no = orderOf(place, [many(first)]);
  await call(ANNA, 'send', no);
  await as('answer', { orderId: no.orderId, step: 'refuse', reason: 'missing', words: '' });
  expect('refused with the reason', (await call(ANNA, 'order', { orderId: no.orderId })).order.reason === 'missing');
  const stop = orderOf(place, [many(first)]);
  await call(ANNA, 'send', stop);
  expect('cancelled by the customer', (await call(ANNA, 'cancel', { orderId: stop.orderId })).order.status === 'cancelled');

  // A changed price, a district not served, a paused shop.
  await refused('another total than the customer saw', call(ANNA, 'send', orderOf(place, [many(first)], { total: 1 })), 'ZORD-ORD-003');
  await refused('a district not served', call(ANNA, 'send', orderOf(place, [many(first)], { area: 'Paris' })), 'ZORD-ORD-008');
  await as('pause', { paused: true });
  await refused('a paused shop', call(ANNA, 'send', orderOf(place, [many(first)])), 'ZORD-ORD-001');
  await as('pause', { paused: false });

  // Two phones, the same last pieces. The stock is only known here: the page never says it.
  const shelf = await json(`${BASE}/tenants/${place.organizationId}/stores/${place.storeId}/products?pageSize=300`, undefined, google);
  const stock = new Map(shelf.documents.map(({ name, fields }) => [name.split('/').pop(), Number(fields.stock?.integerValue ?? fields.stock?.doubleValue ?? 0)]));
  const last = goods.filter((good) => stock.get(good.i) >= 1 && stock.get(good.i) <= 50).sort((a, b) => stock.get(a.i) - stock.get(b.i))[0];
  if (last) {
    const all = () => orderOf(place, [[last, stock.get(last.i)]], { way: 'pickup', area: '', landmark: '', total: last.p * stock.get(last.i) });
    const both = [all(), all()];
    const results = await Promise.allSettled([call(ANNA, 'send', both[0]), call(BEN, 'send', both[1])]);
    expect(`two phones order the last ${stock.get(last.i)} of ${last.e}: one gets it`, results.filter((entry) => entry.status === 'fulfilled').length === 1 && results.some((entry) => entry.reason?.message.includes('ZORD-ORD-002')));
    const won = results[0].status === 'fulfilled' ? 0 : 1;
    await call([ANNA, BEN][won], 'cancel', { orderId: both[won].orderId });
  } else console.log('--  no product with 1 to 50 pieces: last piece not tried');
  const seen = await page(place.settings.address);
  expect(`the web server answers the page (${seen.bytes || JSON.stringify(seen.value).length} bytes)`, seen.status === 200 && seen.value.goods.length > 0);

  const by = Map.groupBy(times, ([op]) => op);
  console.log([...by].map(([op, list]) => `${op} ${Math.round(list.map(([, ms]) => ms).sort((a, b) => a - b)[Math.floor(list.length / 2)])} ms (${list.length})`).join(', '));
}

async function late() {
  const place = await shop();
  const fresh = await call(null, 'page', { address: place.settings.address });
  const good = fresh.goods.find((entry) => entry.a);
  const order = orderOf(place, [[good, 1]], { way: 'pickup', area: '', landmark: '', total: good.p });
  const { order: sent } = await call(BEN, 'send', order);
  fs.mkdirSync('.angular', { recursive: true });
  fs.writeFileSync(NOTE, order.orderId);
  console.log(`Order ${sent.no} waits for no answer until ${new Date(sent.answerBy).toISOString()}`);
}
async function after() {
  const { order } = await call(BEN, 'order', { orderId: fs.readFileSync(NOTE, 'utf8') });
  console.log(order.status, order.reason, order.history.map((step) => `${step.status} ${new Date(step.at).toISOString()} ${step.who}`).join(' | '));
  expect('cancelled by itself', order.status === 'cancelled' && order.reason === 'no_answer' && order.history.at(-1).who === 'system');
}

async function answer(orderId, step, value) {
  const { as } = await shop();
  const { order } = await as('answer', { orderId, step, minutes: Number(value) || 20, courier: value ?? 'Samuel', code: value ?? '', reason: 'missing' });
  console.log(order.no, order.status);
}

async function measure() {
  const place = await shop();
  const { as } = place;
  const { goods } = await call(null, 'page', { address: place.settings.address });
  const [one, two, three] = goods.filter((good) => good.a && good.p >= 400);
  await signIn(ANNA);
  const order = orderOf(place, [[one, 1], [two, 1], [three, 1]], { way: 'pickup', area: '', landmark: '', total: one.p + two.p + three.p });
  const { orderId } = order;
  let code = '';
  const actions = {
    'send, 3 products': () => call(ANNA, 'send', order),
    accept: () => as('answer', { orderId, step: 'accept', minutes: 20 }),
    'open an order': async () => { ({ code } = (await call(ANNA, 'order', { orderId })).order); },
    'My orders': () => call(ANNA, 'mine'),
    'the shop opens its list': () => as('orders'),
    ready: () => as('answer', { orderId, step: 'ready' }),
    done: () => as('answer', { orderId, step: 'done', code }),
  };
  for (const [label, action] of Object.entries(actions)) {
    // The middle of a minute, so that nothing falls into the next one.
    await new Promise((resolve) => setTimeout(resolve, 60_000 - (Date.now() % 60_000) + 20_000));
    const start = Date.now();
    await action();
    console.log(new Date(start).toISOString().slice(11, 19), label, `${Date.now() - start} ms`);
  }
}

async function reads() {
  // Whole minutes, so that a count belongs to the action of that minute.
  const end = new Date(Math.floor(Date.now() / 60_000) * 60_000);
  const start = new Date(end - 30 * 60_000);
  for (const kind of ['read_ops_count', 'write_ops_count']) {
    const filter = `metric.type="firestore.googleapis.com/document/${kind}" AND resource.labels.database_id="zebron-pos"`;
    const query = new URLSearchParams({ filter, 'interval.startTime': start.toISOString(), 'interval.endTime': end.toISOString(), 'aggregation.alignmentPeriod': '60s', 'aggregation.perSeriesAligner': 'ALIGN_DELTA', 'aggregation.crossSeriesReducer': 'REDUCE_SUM' });
    const found = await json(`https://monitoring.googleapis.com/v3/projects/${PROJECT}/timeSeries?${query}`, undefined, google);
    console.log(kind, (found.timeSeries?.[0]?.points ?? []).filter((point) => point.value.int64Value !== '0').map((point) => `${point.interval.endTime.slice(11, 19)}=${point.value.int64Value}`).reverse().join(' ') || 'none');
  }
}

const steps = { on: () => allow(true), off: () => allow(false), setup, check, late, after, measure, reads, answer: () => answer(...process.argv.slice(3)) };
const step = steps[process.argv[2]];
if (!step) throw new Error(`Say one of: ${Object.keys(steps).join(', ')}`);
await step();
