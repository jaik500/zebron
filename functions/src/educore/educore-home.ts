/* eslint-disable max-len */
/**
 * Zebron EduCore: the school home (ZEB-EDU-ARC-002 phase A). The layout is a
 * field of the school, read when EduCore opens. Two small summaries keep the
 * page cheap: summaries/results_{year}_{term} follows every closing of a term;
 * summaries/fees_{year} is worked out when somebody looks, once an hour at most.
 */
import {DocumentReference, DocumentSnapshot, FieldValue, Timestamp, Transaction, getFirestore} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import {readPhoto} from "../inventory/inventory-core";
import {Data, EducoreError, FeeLine} from "./educore-core";
import {AboutCopy, ClassSummary, aboutCopy, checkHome, classSummary, feesSummary} from "./educore-home-core";
import {TermResults} from "./educore-results";
import {Context, Home, audit, educoreHome, id, need, newId, rolesOf, today} from "./educore-store";

const HOUR = 3_600_000;
const IMAGE_MAX_BYTES = 1024 * 1024;
/** storage.rules: everyone in the organization opens it, nobody writes it. */
const imagePath = (organizationId: string, file: string) => `organizations/${organizationId}/schools/${file}`;
const now = () => FieldValue.serverTimestamp();
const summaryRef = (school: DocumentReference, name: string) => school.collection("summaries").doc(name);

export const countTeachers = (staff: readonly DocumentSnapshot[]): number => staff.filter((person) => rolesOf(person).includes("teacher")).length;

/** The page About our school is the organization's: its motto, photo and school rules are copied to each of its schools. */
async function copyAbout(home: Home, view: Data): Promise<void> {
  const about = aboutCopy(view);
  const schools = await home.tenant.collection("schools").select().get();
  await Promise.all(schools.docs.map((school) => school.ref.update({about})));
}

/** After a change of the page About our school. A failure here never stops that page. */
export async function aboutChanged(organizationId: string, view: Data): Promise<void> {
  try {
    const home = await educoreHome(organizationId);
    if (home) await copyAbout(home, view);
  } catch (error) {
    console.warn("EduCore: motto, photo and rules not copied.", error);
  }
}

/** For a school opened after the page was written. */
export async function readAbout(organizationId: string): Promise<AboutCopy> {
  return aboutCopy((await getFirestore().doc(`organizations/${organizationId}/aboutViews/staff`).get()).data());
}

async function saveHome(context: Context, data: Data): Promise<Data> {
  need(context, "settings");
  const home = checkHome(data.home);
  // Also brings a school opened before the home page up to date.
  const [staff, about] = await Promise.all([
    context.school.collection("staff").select("roles").get(),
    readAbout(context.home.organizationId),
  ]);
  await context.school.update({home, teacherCount: countTeachers(staff.docs), about, updatedAt: now()});
  await audit(context.home, context.caller, "updated", "home", context.school.id, String(context.schoolData.name), `School home arranged: ${home.widgets.length} blocks`);
  return {ok: true};
}

/** The image on the school's home. An empty `photo` takes it away. Each one has a new name, so browsers may keep it. */
async function saveImage(context: Context, data: Data): Promise<Data> {
  need(context, "settings");
  const {organizationId} = context.home;
  const picture = data.photo ? readPhoto(data.photo, IMAGE_MAX_BYTES) : null;
  if (data.photo && !picture) throw new EducoreError("ZEDU-HOM-002", "The picture could not be saved. Use a JPEG, PNG or WebP picture of at most 1 MB.");
  const bucket = getStorage().bucket();
  const image = picture ? `${context.school.id}__${newId()}.${picture.contentType.split("/")[1]}` : "";
  if (picture) {
    await bucket.file(imagePath(organizationId, image)).save(picture.bytes, {
      contentType: picture.contentType, resumable: false, metadata: {cacheControl: "private, max-age=31536000, immutable"},
    });
  }
  const before = String(context.schoolData.image ?? "");
  await context.school.update({image, updatedAt: now()});
  if (before) await bucket.file(imagePath(organizationId, before)).delete({ignoreNotFound: true}).catch(() => undefined);
  await audit(context.home, context.caller, "updated", "home", context.school.id, String(context.schoolData.name), image ? "Image of the school changed" : "Image of the school removed");
  return {image};
}

async function closedClasses(school: DocumentReference, termId: string, transaction: Transaction): Promise<Record<string, ClassSummary>> {
  const kept = await transaction.get(school.collection("classResults").where("termId", "==", termId));
  return Object.fromEntries(kept.docs.map((item) => [String(item.get("classId")), classSummary(item.data() as TermResults)]));
}

/**
 * The summary of a term with one class put in, or taken out (null). A term
 * closed before summaries existed is summed up whole. Only reads: the
 * transaction calls the returned function with its writes.
 */
export async function summarize(school: DocumentReference, transaction: Transaction, yearId: string, termId: string, classId: string, results: TermResults | null): Promise<() => void> {
  const ref = summaryRef(school, `results_${yearId}_${termId}`);
  const found = await transaction.get(ref);
  const classes = found.exists ? found.get("classes") as Record<string, ClassSummary> : await closedClasses(school, termId, transaction);
  if (results) classes[classId] = classSummary(results);
  else delete classes[classId];
  return () => {
    transaction.set(ref, {yearId, termId, classes, updatedAt: now()});
  };
}

/** Makes the summary of a term that has none yet. */
async function sumResults(context: Context, data: Data): Promise<Data> {
  need(context, "results");
  const [yearId, termId] = [id(data.yearId), id(data.termId)];
  const ref = summaryRef(context.school, `results_${yearId}_${termId}`);
  await context.home.db.runTransaction(async (transaction) => {
    if ((await transaction.get(ref)).exists) return;
    transaction.set(ref, {yearId, termId, classes: await closedClasses(context.school, termId, transaction), updatedAt: now()});
  });
  return {ok: true};
}

/** The fees of the current year: one read per pupil and account, so once an hour at most. */
async function sumFees(context: Context): Promise<Data> {
  need(context, "seeFees");
  const yearId = id(context.schoolData.currentYearId);
  const ref = summaryRef(context.school, `fees_${yearId}`);
  const before = await ref.get();
  if (before.exists && Date.now() - (before.get("at") as Timestamp).toMillis() < HOUR) return {ok: true};
  const of = (name: string) => context.school.collection(name).where("yearId", "==", yearId);
  const [pupils, lists, accounts] = await Promise.all([
    of("pupils").where("status", "==", "active").select("classId").get(), of("classFees").select("lines").get(), of("pupilAccounts").select("pupilId", "paid", "discount").get(),
  ]);
  const sum = feesSummary(
    pupils.docs.map((item) => ({id: item.id, classId: String(item.get("classId"))})),
    new Map(lists.docs.map((item) => [item.id, (item.get("lines") ?? []) as FeeLine[]])),
    new Map(accounts.docs.map((item) => [String(item.get("pupilId")), {paid: Number(item.get("paid") ?? 0), discount: Number(item.get("discount") ?? 0)}])),
    today(),
  );
  await ref.set({yearId, ...sum, at: Timestamp.now()});
  return {ok: true};
}

export const HOME_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {saveHome, saveImage, sumResults, sumFees};
