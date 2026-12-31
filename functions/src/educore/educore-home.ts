/* eslint-disable max-len */
/**
 * Zebron EduCore: the school home (ZEB-EDU-ARC-002 phase A). The layout is a
 * field of the school, read when EduCore opens. Two small summaries keep the
 * page cheap: summaries/results_{year}_{term} follows every closing of a term;
 * summaries/fees_{year} is worked out when somebody looks, once an hour at most.
 */
import {DocumentReference, DocumentSnapshot, FieldValue, Timestamp, Transaction, getFirestore} from "firebase-admin/firestore";
import {Data, FeeLine} from "./educore-core";
import {ClassSummary, aboutCopy, checkHome, classSummary, feesSummary} from "./educore-home-core";
import {TermResults} from "./educore-results";
import {Context, Home, audit, educoreHome, id, need, rolesOf, today} from "./educore-store";

const HOUR = 3_600_000;
const now = () => FieldValue.serverTimestamp();
const summaryRef = (school: DocumentReference, name: string) => school.collection("summaries").doc(name);

export const countTeachers = (staff: readonly DocumentSnapshot[]): number => staff.filter((person) => rolesOf(person).includes("teacher")).length;

/** The page About our school is the organization's: its motto and photo are copied to each of its schools. */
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
    console.warn("EduCore: motto and photo not copied.", error);
  }
}

async function saveHome(context: Context, data: Data): Promise<Data> {
  need(context, "settings");
  const home = checkHome(data.home);
  // Also brings a school opened before the home page up to date.
  const [staff, about] = await Promise.all([
    context.school.collection("staff").select("roles").get(),
    getFirestore().doc(`organizations/${context.home.organizationId}/aboutViews/staff`).get(),
  ]);
  await context.school.update({home, teacherCount: countTeachers(staff.docs), about: aboutCopy(about.data()), updatedAt: now()});
  await audit(context.home, context.caller, "updated", "home", context.school.id, String(context.schoolData.name), `School home arranged: ${home.widgets.length} blocks`);
  return {ok: true};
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

export const HOME_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {saveHome, sumResults, sumFees};
