/* eslint-disable max-len */
/**
 * educorePortal (ZEB-EDU-ARC-002 phases C and E): the only way parents and
 * pupils read a school. They have no role in the organization and no access
 * rule. Every call checks the link between this account and this pupil again,
 * and only what the page shows is sent.
 *
 *   people                          my links, and the state of each
 *   link      code, number          uses an invitation; the office confirms it
 *   home      key                   the first page, in one small answer
 *   cards     key                   the report cards shown to families
 *   fees      key                   parents only: lines and receipts
 *   news, dates, clubs, library     key
 *   file      key, bookId           a PDF of the school library
 *   agree     key, agreed           a parent agrees to the pupil's own account, or takes it back
 */
import "../firebase-admin";

import {DocumentReference, DocumentSnapshot, FieldValue} from "firebase-admin/firestore";
import {CallableRequest, HttpsError, onCall} from "firebase-functions/v2/https";
import {isProduction} from "../environment";
import {OrganizationCaller} from "../organization-caller";
import {isPlatformAdministrator} from "../platform-admin-authorization";
import type {ReportCard} from "./educore-cards";
import {Data, EducoreError, Enrolment, FeeLine, Term} from "./educore-core";
import {Announcement, forFamily} from "./educore-life-core";
import {schoolFile} from "./educore-life";
import {directory, invitationRef, linkKey, personRef, stateOf} from "./educore-links";
import {LinkKind, PORTAL_LIMITS, PortalSettings, codeHash, familyCard, familyDates, familyFees, familyToday, portalSettings, refusalOf} from "./educore-portal-core";
import {Context, Home, audit, educoreHome, gone, id, need, today} from "./educore-store";

const HOUR = 3_600_000;
const now = () => FieldValue.serverTimestamp();
const text = (value: unknown): string => (typeof value === "string" ? value : "");
const nameOf = (pupil: DocumentSnapshot) => `${text(pupil.get("lastName"))} ${text(pupil.get("firstName"))}`.trim();
const placeOf = (pupil: DocumentSnapshot): Enrolment | undefined => ((pupil.get("enrolments") ?? []) as Enrolment[]).slice(-1)[0];

/** One pupil, as one member of the family may see them now. */
interface View {
  home: Home; school: DocumentReference; schoolData: Data; settings: PortalSettings;
  kind: LinkKind; rights: {cards: boolean; fees: boolean}; guardian: DocumentSnapshot | null;
  pupil: DocumentSnapshot; classId: string; className: string; yearId: string; day: string;
}
function viewOf(home: Home, school: DocumentSnapshot, pupil: DocumentSnapshot, kind: LinkKind, guardian: DocumentSnapshot | null): View {
  const place = placeOf(pupil);
  return {
    home, school: school.ref, schoolData: school.data() ?? {}, settings: portalSettings(school.get("portals")), kind, guardian,
    // Fees are for parents; a pupil never sees them, whatever was saved.
    rights: {cards: guardian?.get("rights.cards") !== false, fees: kind === "parent" && guardian?.get("rights.fees") !== false},
    pupil, classId: text(pupil.get("classId")) || (place?.classId ?? ""), className: place?.className ?? "", yearId: place?.yearId ?? "", day: today(),
  };
}

/** The state of the guardian's agreement: given on paper, or by a parent whose link still works. */
async function agreementHolds(school: DocumentReference, guardian: DocumentSnapshot): Promise<boolean> {
  const by = text(guardian.get("agreed.by"));
  if (!by || by === "paper") return by === "paper";
  return stateOf(await school.collection("guardians").doc(by).get()) === "active";
}

interface Found {view: View | null; refusal: EducoreError | null; school: string}
const KEY = /^([A-Za-z0-9_-]{1,128})\/([A-Za-z0-9_-]{1,128})\/([A-Za-z0-9_-]{1,128})$/;
/** The link behind a key, checked from the beginning at every call. */
async function open(uid: string, key: string): Promise<Found> {
  const parts = KEY.exec(key);
  const home = parts ? await educoreHome(parts[1]) : null;
  if (!parts || !home) return {view: null, refusal: gone(), school: ""};
  const school = home.tenant.collection("schools").doc(parts[2]);
  const [found, guardian] = await home.db.getAll(school, school.collection("guardians").doc(parts[3]));
  // Another account now, or nothing: the person learns no more than that.
  if (!found.exists || guardian.get("uid") !== uid) return {view: null, refusal: gone(), school: ""};
  const kind: LinkKind = guardian.get("kind") === "pupil" ? "pupil" : "parent";
  const pupilId = text(guardian.get("pupilId"));
  const [pupil, details] = await home.db.getAll(school.collection("pupils").doc(pupilId), school.collection("pupilDetails").doc(pupilId));
  if (!pupil.exists) return {view: null, refusal: gone(), school: ""};
  const view = viewOf(home, found, pupil, kind, guardian);
  const refusal = refusalOf({
    kind, state: stateOf(guardian), settings: view.settings, today: view.day, agreed: kind === "pupil" && await agreementHolds(school, guardian),
    pupil: {status: text(pupil.get("status")), leftOn: text(pupil.get("leftOn")), birthDate: text(details.get("birthDate"))},
  });
  return {view, refusal, school: text(found.get("name"))};
}

const linksOf = async (uid: string): Promise<string[]> => ((await personRef(uid).get()).get("links") ?? []) as string[];

async function people(uid: string): Promise<Data> {
  const links = (await linksOf(uid)).slice(0, PORTAL_LIMITS.children);
  const found = await Promise.all(links.map(async (key) => ({key, ...await open(uid, key)})));
  return {
    people: found.filter((item) => item.view).map(({key, view, refusal, school}) => ({
      key, school, kind: view?.kind,
      // Before the school confirms, and after it stops a link, not even the name.
      name: refusal || !view ? "" : nameOf(view.pupil), className: refusal ? "" : view?.className,
      problem: refusal ? {id: refusal.id, template: refusal.template} : null,
    })),
  };
}

/** Uses a paper code: this account then waits for the office. Wrong codes: five in an hour. */
async function link(uid: string, person: {name: string; email: string; verified: boolean}, data: Data): Promise<Data> {
  const me = personRef(uid);
  const hash = codeHash(data.code);
  const number = String(data.number ?? "").trim().toUpperCase();
  const at = Date.now();
  await directory().runTransaction(async (transaction) => {
    const tries = ((await transaction.get(me)).get("tries") ?? []) as number[];
    const recent = tries.filter((time) => at - time < HOUR);
    if (recent.length >= PORTAL_LIMITS.tries) throw new EducoreError("ZEDU-POR-003", "Too many wrong codes. Try again in an hour.", "failed-precondition");
    // Counted before looking, so that calls at the same time count too. A right code takes it back.
    transaction.set(me, {tries: [...recent, at], updatedAt: now()}, {merge: true});
  });
  const wrong = () => new EducoreError("ZEDU-POR-002", "This code and this pupil number do not go together, or the code is used or too old. Ask the school for a new one.", "not-found");
  const invitation = hash ? await invitationRef(hash).get() : null;
  if (!invitation?.exists || text(invitation.get("until")) < today()) throw wrong();
  const [organizationId, schoolId, guardianId] = ["organizationId", "schoolId", "guardianId"].map((field) => text(invitation.get(field)));
  const home = await educoreHome(organizationId);
  if (!home) throw wrong();
  const school = home.tenant.collection("schools").doc(schoolId);
  const ref = school.collection("guardians").doc(guardianId);
  const found = await home.db.runTransaction(async (transaction) => {
    const guardian = await transaction.get(ref);
    if (guardian.get("codeHash") !== hash || stateOf(guardian) !== "invited" || text(guardian.get("pupilNumber")).toUpperCase() !== number) throw wrong();
    const pupilId = text(guardian.get("pupilId"));
    const same = await transaction.get(school.collection("guardians").where("pupilId", "==", pupilId));
    if (same.docs.some((item) => item.id !== ref.id && item.get("uid") === uid && stateOf(item) !== "stopped")) throw new EducoreError("ZEDU-POR-010", "Your account is linked to this pupil already.", "already-exists");
    transaction.update(ref, {state: "waiting", uid, accountName: person.name, accountEmail: person.email, accountVerified: person.verified, codeHash: "", codeUntil: "", linkedOn: today(), updatedAt: now()});
    return guardian;
  });
  const key = linkKey(organizationId, schoolId, guardianId);
  await Promise.all([me.set({links: FieldValue.arrayUnion(key), tries: FieldValue.arrayRemove(at), updatedAt: now()}, {merge: true}), invitation.ref.delete()]);
  await audit(home, familyCaller(uid), "updated", "portal_link", ref.id, text(found.get("pupilNumber")), `Invitation used for pupil ${found.get("pupilNumber")}: waiting for the office`);
  return {key};
}
/** The school's log never names a parent or a pupil. */
const familyCaller = (uid: string): OrganizationCaller => ({uid, name: "Family portal", email: "", role: "", isPlatformAdmin: false});

// ------------------------------------------------------------ what a page shows

/** The published cards the head has shown to families, the newest first. */
async function cardsFor(view: View): Promise<(Data & {termId: string; version: number})[]> {
  if (!view.rights.cards) return [];
  const cards = (await view.school.collection("reportCards").where("pupilId", "==", view.pupil.id).get()).docs;
  if (!cards.length) return [];
  const places = [...new Set(cards.map((card) => `${card.get("classId")}_${card.get("termId")}`))];
  const states = await view.home.db.getAll(...places.map((place) => view.school.collection("classTerms").doc(place)));
  const shownVersion = new Map(states.map((state) => [state.id, {version: Number(state.get("shownToParents") ?? 0), on: text(state.get("shownOn"))}]));
  return cards.flatMap((card) => {
    const shown = shownVersion.get(`${card.get("classId")}_${card.get("termId")}`);
    if (!shown?.version || shown.version !== card.get("version")) return [];
    const {at: _at, ...kept} = card.data();
    return [{...familyCard(kept as unknown as ReportCard, view.settings), shownOn: shown.on}];
  }).sort((a, b) => b.publishedOn.localeCompare(a.publishedOn));
}

async function feesFor(view: View): Promise<(ReturnType<typeof familyFees> & {year: string}) | null> {
  if (!view.rights.fees || !view.classId || !view.yearId) return null;
  const [list, account, year] = await view.home.db.getAll(
    view.school.collection("classFees").doc(view.classId), view.school.collection("pupilAccounts").doc(`${view.pupil.id}_${view.yearId}`), view.school.collection("years").doc(view.yearId),
  );
  const lines = (list.get("lines") ?? []) as FeeLine[];
  return lines.length ? {...familyFees(lines, {paid: Number(account.get("paid") ?? 0), discount: Number(account.get("discount") ?? 0)}, view.day), year: text(year.get("name"))} : null;
}

async function newsFor(view: View): Promise<Data[]> {
  // One field is enough for the search; the rest is checked here.
  const found = await view.school.collection("announcements").where("until", ">=", view.day).orderBy("until").limit(100).get();
  return found.docs.map((item) => ({id: item.id, ...item.data()}) as unknown as Announcement & {id: string})
    .filter((item) => forFamily(item, view.kind, view.classId, view.day))
    .sort((a, b) => Number(b.important) - Number(a.important) || b.from.localeCompare(a.from))
    .map(({id: newsId, title, body, kind, important, from}) => ({id: newsId, title, body, kind, important, from}));
}

async function yearOf(view: View): Promise<{name: string; terms: Term[]; calendar: Data | null}> {
  const yearId = text(view.schoolData.currentYearId);
  if (!yearId) return {name: "", terms: [], calendar: null};
  const [year, calendar] = await view.home.db.getAll(view.school.collection("years").doc(yearId), view.school.collection("calendar").doc(yearId));
  return {name: text(year.get("name")), terms: (year.get("terms") ?? []) as Term[], calendar: calendar.data() ?? null};
}

/** What the card says in two lines. */
const inShort = (card: Data) => ({
  term: card.term, yearName: card.yearName, average: card.average, rank: card.rank, ranked: card.ranked, classAverage: card.classAverage, max: (card.scale as {max: number}).max, shownOn: card.shownOn,
});

async function homePage(view: View): Promise<Data> {
  const [cards, fees, news, year, accounts] = await Promise.all([
    cardsFor(view), feesFor(view), newsFor(view), yearOf(view),
    view.kind === "parent" && view.settings.pupils ? view.school.collection("guardians").where("pupilId", "==", view.pupil.id).where("kind", "==", "pupil").get() : null,
  ]);
  const account = accounts?.docs.find((item) => ["waiting", "active", "invited"].includes(stateOf(item)));
  const short = (pair: unknown) => Object.fromEntries(Object.entries((pair ?? {}) as Record<string, string>).map(([language, words]) => [language, words.length > 140 ? `${words.slice(0, 139)}…` : words]));
  return {
    kind: view.kind, name: nameOf(view.pupil), number: view.pupil.get("number"), className: view.className, left: view.pupil.get("status") !== "active",
    school: {name: view.schoolData.name, town: view.schoolData.town}, year: year.name, rights: view.rights, day: view.day,
    today: familyToday(year.terms, year.calendar, view.day), dates: familyDates(year.terms, year.calendar, view.day).slice(0, 4),
    card: cards[0] ? inShort(cards[0]) : null,
    fees: fees ? {left: fees.left, late: fees.late, lateSince: fees.lateSince, due: fees.due, paid: fees.paid} : null,
    news: news.slice(0, 3).map((item) => ({...item, body: short(item.body)})), newsCount: news.length,
    contact: view.settings.contact, care: view.settings.care,
    // Only whether it exists and whether somebody agreed: not who.
    pupilAccount: account ? {agreed: !!account.get("agreed")} : null,
  };
}

async function feesPage(view: View): Promise<Data> {
  if (!view.rights.fees) throw new EducoreError("ZEDU-POR-011", "The school does not show this to you. Ask its office.", "permission-denied");
  const [fees, payments] = await Promise.all([feesFor(view), view.school.collection("payments").where("pupilId", "==", view.pupil.id).get()]);
  return {
    fees, pay: view.settings.pay,
    // The amount and the day, never who paid or who received it.
    receipts: payments.docs.filter((item) => item.get("yearId") === view.yearId).map((item) => ({
      receipt: text(item.get("receipt")), day: text(item.get("day")), amount: Number(item.get("amount") ?? 0), method: text(item.get("method")), cancelled: !!item.get("cancelledOn"),
    })).sort((a, b) => b.receipt.localeCompare(a.receipt, "fr", {numeric: true})),
  };
}

async function clubsPage(view: View): Promise<Data> {
  const [clubs, mine] = await Promise.all([
    view.school.collection("clubs").where("active", "==", true).get(), view.school.collection("clubMembers").where("pupilIds", "array-contains", view.pupil.id).select().get(),
  ]);
  const own = new Set(mine.docs.map((item) => item.id));
  return {clubs: clubs.docs.map((item) => {
    const places = item.get("places") as number | null;
    return {
      id: item.id, en: item.get("en"), fr: item.get("fr"), kind: item.get("kind"), about: item.get("about"), when: item.get("when"), place: item.get("place"), leaderName: item.get("leaderName"),
      mine: own.has(item.id), free: places === null ? null : Math.max(0, places - Number(item.get("memberCount") ?? 0)),
    };
  }).sort((a, b) => Number(b.mine) - Number(a.mine) || String(a.en).localeCompare(String(b.en)))};
}

const booksFor = async (view: View) => (await view.school.collection("library").where("families", "==", true).limit(500).get()).docs
  .filter((item) => !(item.get("classIds") as string[]).length || (item.get("classIds") as string[]).includes(view.classId));
async function libraryPage(view: View): Promise<Data> {
  return {books: (await booksFor(view)).map((item) => ({
    id: item.id, en: item.get("en"), fr: item.get("fr"), shelf: item.get("shelf"), author: item.get("author"), link: item.get("link"), where: item.get("where"), copies: item.get("copies"), file: !!item.get("file"),
  })).sort((a, b) => String(a.en).localeCompare(String(b.en)))};
}
async function filePage(view: View, data: Data): Promise<Data> {
  const book = await view.school.collection("library").doc(id(data.bookId)).get();
  const classIds = (book.get("classIds") ?? []) as string[];
  if (!book.exists || book.get("families") !== true || !book.get("file") || (classIds.length && !classIds.includes(view.classId))) throw gone();
  const [bytes] = await schoolFile(view.home.organizationId, text(book.get("file"))).download();
  return {pdf: bytes.toString("base64")};
}

/** A parent agrees that the pupil opens their own account, or takes it back: at once. */
async function agree(view: View, data: Data): Promise<Data> {
  const guardian = view.guardian;
  if (view.kind !== "parent" || !guardian) throw gone();
  const agreed = data.agreed === true;
  const accounts = await view.school.collection("guardians").where("pupilId", "==", view.pupil.id).where("kind", "==", "pupil").get();
  const account = accounts.docs.find((item) => stateOf(item) !== "stopped");
  if (!account) throw gone();
  await account.ref.update({agreed: agreed ? {on: view.day, by: guardian.id} : null, updatedAt: now()});
  await audit(view.home, familyCaller(text(guardian.get("uid"))), "updated", "portal_link", account.id, text(view.pupil.get("number")), `A guardian ${agreed ? "agreed to" : "took back the agreement for"} the account of pupil ${view.pupil.get("number")}`, true);
  return {ok: true};
}

const PAGES: Record<string, (view: View, data: Data) => Promise<Data>> = {
  home: homePage,
  cards: async (view) => {
    if (!view.rights.cards) throw new EducoreError("ZEDU-POR-011", "The school does not show this to you. Ask its office.", "permission-denied");
    return {cards: await cardsFor(view)};
  },
  fees: feesPage,
  news: async (view) => ({news: await newsFor(view)}),
  dates: async (view) => {
    const year = await yearOf(view);
    return {year: year.name, dates: familyDates(year.terms, year.calendar, view.day), week: year.calendar?.week ?? null};
  },
  clubs: clubsPage, library: libraryPage, file: filePage, agree,
};
const own = (pages: typeof PAGES, op: string) => (Object.prototype.hasOwnProperty.call(pages, op) ? pages[op] : null);

/**
 * "What the parent sees" (educoreAction): the owner or the head opens a page of
 * a pupil as a parent or the pupil would. Logged; nothing can be changed here.
 */
async function previewPortal(context: Context, data: Data): Promise<Data> {
  need(context, "settings");
  const page = data.page === "agree" ? null : own(PAGES, String(data.page));
  const pupil = await context.school.collection("pupils").doc(id(data.pupilId)).get();
  if (!page || !pupil.exists) throw gone();
  const [school] = await context.home.db.getAll(context.school);
  const view = viewOf(context.home, school, pupil, data.kind === "pupil" ? "pupil" : "parent", null);
  if (data.page === "home") await audit(context.home, context.caller, "viewed", "portal", pupil.id, text(pupil.get("number")), `Portal of pupil ${pupil.get("number")} looked at as ${view.kind}`, true);
  return page(view, data);
}
export const PREVIEW_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {previewPortal};

export async function runEducorePortal(request: CallableRequest<unknown>): Promise<Data> {
  if (!request.auth) throw new HttpsError("unauthenticated", "You must be signed in.");
  const {uid, token} = request.auth;
  const data = (request.data ?? {}) as Data;
  const op = String(data.op);
  const page = own(PAGES, op);
  if (!page && op !== "people" && op !== "link") throw new HttpsError("invalid-argument", "Unknown action.");
  try {
    // Not released: no real family before the owner says so (ZEB-EDU-ARC-002 section 8).
    if (isProduction() && !await isPlatformAdministrator(request)) throw new EducoreError("ZEDU-ACC-005", "This application is a preview for Zebron's administrators only.", "permission-denied");
    if (op === "people") return await people(uid);
    if (op === "link") return await link(uid, {name: text(token.name).slice(0, 120), email: text(token.email).toLowerCase(), verified: token.email_verified === true}, data);
    const key = text(data.key);
    const {view, refusal} = await open(uid, key);
    if (!view || refusal) throw refusal ?? gone();
    if (op === "home" && view.guardian && view.guardian.get("lastVisit") !== view.day) await view.guardian.ref.update({lastVisit: view.day});
    return await (page as NonNullable<typeof page>)(view, data);
  } catch (error) {
    if (error instanceof EducoreError) throw new HttpsError(error.code, `${error.message} (${error.id})`, {id: error.id, template: error.template, params: error.params});
    throw error;
  }
}

export const educorePortal = onCall({region: "us-central1", memory: "512MiB", timeoutSeconds: 60}, runEducorePortal);
