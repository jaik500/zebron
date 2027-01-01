/* eslint-disable max-len */
/**
 * Zebron EduCore: the calendar, announcements, clubs and library of a school
 * (ZEB-EDU-ARC-002 phases B and F). Nothing is sent to anybody: people read it
 * when they open EduCore or their portal.
 */
import {DocumentReference, FieldValue} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import {Data, EducoreError, may, refuseRole} from "./educore-core";
import {DayOff, LIFE_LIMITS, SchoolEvent, checkAnnouncement, checkBook, checkClub, checkDayOff, checkEvent, checkWeek, readPdf} from "./educore-life-core";
import {Context, audit, gone, id, need, newId, rolesOf, today} from "./educore-store";

const now = () => FieldValue.serverTimestamp();
const full = (max: number) => new EducoreError("ZEDU-SET-003", "The limit is {max}.", "failed-precondition", {max});
/** storage.rules: everyone in the organization opens it, nobody writes it; families get it from educorePortal. */
export const schoolFile = (organizationId: string, file: string) => getStorage().bucket().file(`organizations/${organizationId}/schools/${file}`);

async function classIdsOf(context: Context): Promise<Set<string>> {
  const found = await context.school.collection("classes").where("yearId", "==", String(context.schoolData.currentYearId || "-")).select().get();
  return new Set(found.docs.map((item) => item.id));
}
/** The record to change, or a new one under the id of the request: a second press adds nothing twice. */
function target(context: Context, collection: string, data: Data, key: string): {ref: DocumentReference; fresh: boolean} {
  const fresh = !data[key];
  return {ref: context.school.collection(collection).doc(id(fresh ? data.requestId : data[key])), fresh};
}
async function save(context: Context, ref: DocumentReference, fresh: boolean, values: Data, max: number): Promise<void> {
  if (fresh && (await ref.parent.count().get()).data().count >= max) throw full(max);
  await context.home.db.runTransaction(async (transaction) => {
    const before = await transaction.get(ref);
    if (!fresh && !before.exists) throw gone();
    if (before.exists) transaction.update(ref, {...values, updatedAt: now(), updatedBy: context.caller.uid});
    else transaction.create(ref, {...values, createdAt: now(), updatedAt: now(), createdBy: context.caller.uid, byName: context.caller.name});
  });
}

// ------------------------------------------------------------ calendar

async function saveHours(context: Context, data: Data): Promise<Data> {
  need(context, "news");
  const yearId = id(data.yearId);
  const week = checkWeek(data.week);
  if (!(await context.school.collection("years").doc(yearId).get()).exists) throw gone();
  await context.school.collection("calendar").doc(yearId).set({week, updatedAt: now()}, {merge: true});
  await audit(context.home, context.caller, "updated", "calendar", yearId, String(context.schoolData.name), "Opening hours of the school changed");
  return {ok: true};
}

/** Adds, changes or takes away (remove: true) one event or day off of a year. */
async function saveDate(context: Context, data: Data): Promise<Data> {
  need(context, "news");
  const yearId = id(data.yearId);
  const field = data.list === "daysOff" ? "daysOff" : "events";
  const itemId = id(data.itemId || data.requestId);
  const item = data.remove === true ? null : field === "daysOff" ? checkDayOff(data.item, itemId) : checkEvent(data.item, itemId);
  const ref = context.school.collection("calendar").doc(yearId);
  await context.home.db.runTransaction(async (transaction) => {
    const [year, calendar] = await transaction.getAll(context.school.collection("years").doc(yearId), ref);
    if (!year.exists) throw gone();
    if (item && (item.from < String(year.get("startsOn")) || item.to > String(year.get("endsOn")))) {
      throw new EducoreError("ZEDU-NEW-001", "This day is not in the school year {year}.", "invalid-argument", {year: String(year.get("name"))});
    }
    const others = ((calendar.get(field) ?? []) as (DayOff | SchoolEvent)[]).filter((entry) => entry.id !== itemId);
    if (item && others.length >= LIFE_LIMITS[field]) throw full(LIFE_LIMITS[field]);
    transaction.set(ref, {[field]: (item ? [...others, item] : others).sort((a, b) => a.from.localeCompare(b.from)), updatedAt: now()}, {merge: true});
  });
  await audit(context.home, context.caller, item ? "updated" : "deleted", "calendar", yearId, String(context.schoolData.name), `School calendar: ${field === "daysOff" ? "day off" : "event"} ${item ? `saved, ${item.from}` : "removed"}`);
  return {itemId};
}

/** The public holidays at once. Days that are off already stay as they are. */
async function addDaysOff(context: Context, data: Data): Promise<Data> {
  need(context, "news");
  const yearId = id(data.yearId);
  const rows = Array.isArray(data.items) ? data.items.slice(0, LIFE_LIMITS.daysOff) : [];
  const ref = context.school.collection("calendar").doc(yearId);
  const added = await context.home.db.runTransaction(async (transaction) => {
    const [year, calendar] = await transaction.getAll(context.school.collection("years").doc(yearId), ref);
    if (!year.exists) throw gone();
    const before = (calendar.get("daysOff") ?? []) as DayOff[];
    const items = rows.map((row) => checkDayOff(row, newId()))
      .filter((item) => item.from >= year.get("startsOn") && item.to <= year.get("endsOn") && !before.some((other) => other.from <= item.from && item.to <= other.to));
    if (before.length + items.length > LIFE_LIMITS.daysOff) throw full(LIFE_LIMITS.daysOff);
    if (items.length) transaction.set(ref, {daysOff: [...before, ...items].sort((a, b) => a.from.localeCompare(b.from)), updatedAt: now()}, {merge: true});
    return items.length;
  });
  if (added) await audit(context.home, context.caller, "updated", "calendar", yearId, String(context.schoolData.name), `School calendar: ${added} public holidays added`);
  return {added};
}

// ------------------------------------------------------------ announcements

async function saveAnnouncement(context: Context, data: Data): Promise<Data> {
  need(context, "news");
  const {ref, fresh} = target(context, "announcements", data, "announcementId");
  const values = checkAnnouncement(data.announcement, await classIdsOf(context), today());
  await save(context, ref, fresh, {...values}, LIFE_LIMITS.announcements);
  await audit(context.home, context.caller, fresh ? "created" : "updated", "announcement", ref.id, values.title.en, `Announcement ${fresh ? "published" : "changed"}`);
  return {announcementId: ref.id};
}

async function deleteAnnouncement(context: Context, data: Data): Promise<Data> {
  need(context, "news");
  const ref = context.school.collection("announcements").doc(id(data.announcementId));
  const found = await ref.get();
  if (!found.exists) throw gone();
  await ref.delete();
  await audit(context.home, context.caller, "deleted", "announcement", ref.id, String(found.get("title.en")), "Announcement deleted", true);
  return {ok: true};
}

// ------------------------------------------------------------ clubs

async function saveClub(context: Context, data: Data): Promise<Data> {
  need(context, "news");
  const {ref, fresh} = target(context, "clubs", data, "clubId");
  const values = checkClub(data.club);
  const leaderUid = data.leaderUid ? id(data.leaderUid) : "";
  const leader = leaderUid ? await context.school.collection("staff").doc(leaderUid).get() : null;
  if (leader && !rolesOf(leader).length) throw new EducoreError("ZEDU-NEW-001", "Choose the person in charge from the people of the school.");
  const members = fresh ? 0 : Number((await ref.get()).get("memberCount") ?? 0);
  if (values.places !== null && values.places < members) throw new EducoreError("ZEDU-NEW-003", "The club already has {count} pupils.", "failed-precondition", {count: members});
  await save(context, ref, fresh, {...values, leaderUid, leaderName: String(leader?.get("name") ?? ""), ...(fresh ? {memberCount: 0} : {})}, LIFE_LIMITS.clubs);
  await audit(context.home, context.caller, fresh ? "created" : "updated", "club", ref.id, values.en, `Club ${fresh ? "added" : "changed"}`);
  return {clubId: ref.id};
}

/** The office, and the person in charge of this club. */
async function clubFor(context: Context, data: Data): Promise<DocumentReference> {
  const ref = context.school.collection("clubs").doc(id(data.clubId));
  const club = await ref.get();
  if (!club.exists) throw gone();
  if (!may(context.roles, "news") && club.get("leaderUid") !== context.caller.uid) throw refuseRole();
  return ref;
}
const membersRef = (context: Context, clubId: string) => context.school.collection("clubMembers").doc(clubId);

/** Names are read fresh: clubMembers holds ids only, and no browser reads it. */
async function namesOf(context: Context, clubId: string): Promise<Data> {
  const pupilIds = ((await membersRef(context, clubId).get()).get("pupilIds") ?? []) as string[];
  if (!pupilIds.length) return {members: []};
  const found = await context.home.db.getAll(...pupilIds.map((pupilId) => context.school.collection("pupils").doc(pupilId)));
  return {
    members: found.filter((pupil) => pupil.exists).map((pupil) => ({
      id: pupil.id, number: String(pupil.get("number")), name: `${pupil.get("lastName")} ${pupil.get("firstName")}`.trim(),
      className: String(((pupil.get("enrolments") ?? []) as Data[]).slice(-1)[0]?.className ?? ""),
    })).sort((a, b) => a.name.localeCompare(b.name)),
  };
}
async function clubMembers(context: Context, data: Data): Promise<Data> {
  return namesOf(context, (await clubFor(context, data)).id);
}

async function setMember(context: Context, club: DocumentReference, pupilId: string, joins: boolean): Promise<void> {
  const members = membersRef(context, club.id);
  await context.home.db.runTransaction(async (transaction) => {
    const [found, list] = await transaction.getAll(club, members);
    if (!found.exists) throw gone();
    const before = (list.get("pupilIds") ?? []) as string[];
    if (before.includes(pupilId) === joins) return;
    const max = (found.get("places") as number | null) ?? LIFE_LIMITS.clubMembers;
    if (joins && before.length >= max) throw new EducoreError("ZEDU-NEW-003", "This club has no place left: {max} pupils.", "failed-precondition", {max});
    const pupilIds = joins ? [...before, pupilId] : before.filter((item) => item !== pupilId);
    transaction.set(members, {pupilIds, updatedAt: now()});
    transaction.update(club, {memberCount: pupilIds.length, updatedAt: now()});
  });
}
/** Puts a pupil in a club by their number, or takes one out (removeId). */
async function changeMember(context: Context, data: Data): Promise<Data> {
  const club = await clubFor(context, data);
  if (data.removeId) await setMember(context, club, id(data.removeId), false);
  else {
    const number = String(data.number ?? "").trim().toUpperCase();
    const known = number && !number.includes("/") && number.length <= 40 ? await context.school.collection("pupilNumbers").doc(number).get() : null;
    const pupil = known?.exists ? await context.school.collection("pupils").doc(String(known.get("pupilId"))).get() : null;
    if (!pupil || pupil.get("status") !== "active") throw new EducoreError("ZEDU-NEW-002", "No pupil of the school has this number.", "not-found");
    await setMember(context, club, pupil.id, true);
  }
  return namesOf(context, club.id);
}
/** A pupil who leaves the school leaves its clubs. */
export async function leaveClubs(context: Context, pupilId: string): Promise<void> {
  const found = await context.school.collection("clubMembers").where("pupilIds", "array-contains", pupilId).select().get();
  for (const item of found.docs) await setMember(context, context.school.collection("clubs").doc(item.id), pupilId, false);
}

// ------------------------------------------------------------ library

async function saveBook(context: Context, data: Data): Promise<Data> {
  need(context, "news");
  const {organizationId} = context.home;
  const {ref, fresh} = target(context, "library", data, "bookId");
  const values = checkBook(data.book, await classIdsOf(context));
  const bytes = data.file ? readPdf(data.file) : null;
  if (data.file && !bytes) throw new EducoreError("ZEDU-NEW-004", "The file could not be saved. Use a PDF of at most 5 MB.");
  const before = String((await ref.get()).get("file") ?? "");
  const file = bytes ? `${context.school.id}__library_${newId()}.pdf` : data.removeFile === true ? "" : before;
  if (bytes) await schoolFile(organizationId, file).save(bytes, {contentType: "application/pdf", resumable: false, metadata: {cacheControl: "private, max-age=3600"}});
  await save(context, ref, fresh, {...values, file}, LIFE_LIMITS.library);
  if (before && before !== file) await schoolFile(organizationId, before).delete({ignoreNotFound: true}).catch(() => undefined);
  await audit(context.home, context.caller, fresh ? "created" : "updated", "library", ref.id, values.en, `School library: entry ${fresh ? "added" : "changed"}`);
  return {bookId: ref.id};
}

async function deleteBook(context: Context, data: Data): Promise<Data> {
  need(context, "news");
  const ref = context.school.collection("library").doc(id(data.bookId));
  const found = await ref.get();
  if (!found.exists) throw gone();
  await ref.delete();
  if (found.get("file")) await schoolFile(context.home.organizationId, String(found.get("file"))).delete({ignoreNotFound: true}).catch(() => undefined);
  await audit(context.home, context.caller, "deleted", "library", ref.id, String(found.get("en")), "School library: entry deleted", true);
  return {ok: true};
}

export const LIFE_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {
  saveHours, saveDate, addDaysOff, saveAnnouncement, deleteAnnouncement, saveClub, clubMembers, changeMember, saveBook, deleteBook,
};
