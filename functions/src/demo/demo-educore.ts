/* eslint-disable max-len */
/**
 * The example set of Zebron EduCore (ZEB-PLT-ARC-011 section 5): one invented
 * school with two classes, 20 pupils, fees, a closed term, report cards, and
 * the life of the school. Made through the application's own actions, so the
 * records have the form its pages expect. Payments are the exception: the
 * action gives today's date, and 30 of them one after the other take too long
 * (tests/integration/demo-space.test.ts compares their form with a real one).
 *
 * Every family name is a plant. No telephone number and no email address.
 * Amounts, marks and rules are invented: no advice.
 */
import {FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import {Names, staffView, startPage} from "../about-page-core";
import {EDUCORE_ACTIONS} from "../educore/educore-action";
import {Data, FeeLine, PAY_METHODS, Role, feeTotal, markKeys, pupilNumber, receiptNumber} from "../educore/educore-core";
import {countTeachers} from "../educore/educore-home";
import {checkDayOff, checkEvent, checkWeek} from "../educore/educore-life-core";
import {addDays} from "../educore/educore-portal-core";
import {createSchool} from "../educore/educore-school";
import {Context, educoreHome, today} from "../educore/educore-store";
import {Home} from "../inventory/inventory-store";
import {OrganizationCaller} from "../organization-caller";
import {DemoLanguage, each} from "./demo-inventory";

/** Bump when the examples change: a demo says which one filled it. */
export const EDUCORE_SET_VERSION = 2;
export const DEMO_SCHOOL = "demo-school";
const PREFIX = "DEMO";

/** The first ten are in the younger class. */
export const PUPILS: readonly {lastName: string; firstName: string; sex: "F" | "M"}[] = ([
  ["ACACIA", "Rose", "F"], ["AGAVE", "Yannick", "M"], ["BAOBAB", "Sandra", "F"], ["CACAO", "Boris", "M"], ["DAHLIA", "Carine", "F"],
  ["EUCALYPTUS", "Didier", "M"], ["FICUS", "Elise", "F"], ["GARDENIA", "Franck", "M"], ["HIBISCUS", "Grace", "F"], ["IRIS", "Herman", "M"],
  ["JASMIN", "Ines", "F"], ["KOLA", "Junior", "M"], ["LOTUS", "Kevine", "F"], ["MANIOC", "Landry", "M"], ["MORINGA", "Mireille", "F"],
  ["NEEM", "Noel", "M"], ["ORCHIS", "Olive", "F"], ["RAPHIA", "Patrick", "M"], ["SISAL", "Ruth", "F"], ["YUCCA", "Serge", "M"],
] as const).map(([lastName, firstName, sex]) => ({lastName, firstName, sex}));
const placeOf = (pupil: number): number => (pupil < 10 ? 0 : 1);
const pupilIdOf = (pupil: number): string => `demo-${pupil + 1}`;
const numberOf = (pupil: number): string => pupilNumber(PREFIX, pupil + 1);

/** The subjects every new school starts with (STARTING_SUBJECTS) and their coefficients; start-1 is mathematics. */
const SUBJECTS = ["start-1", "start-2", "start-3", "start-4", "start-5", "start-6"];
const COEFFICIENTS = [4, 4, 3, 2, 2, 1];
const HEAD = {uid: "demo-head", name: "Solange Exemple"};
const BURSAR = {uid: "demo-bursar", name: "Armand Exemple"};
const SCIENCES = {uid: "demo-teacher-1", name: "Nadine Exemple", subjects: ["start-1", "start-4", "start-6"]};
const LETTERS = {uid: "demo-teacher-2", name: "Victor Exemple", subjects: ["start-2", "start-3", "start-5"]};

/** The days of the example, counted in weeks from this Monday: the first term is over and the second has begun, whatever the date. */
export function schoolDays(day: string): {at: (week: number, weekday?: number) => string; year: Data} {
  const monday = addDays(day, -((new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7));
  const at = (week: number, weekday = 0) => addDays(monday, week * 7 + weekday);
  const [from, to] = [at(-14), at(22, 4)];
  const [first, last] = [from.slice(0, 4), to.slice(0, 4)];
  return {at, year: {
    name: first === last ? first : `${first}–${last}`, startsOn: from, endsOn: to,
    terms: [
      {id: "demo-term-1", en: "First term", fr: "1er trimestre", startsOn: from, endsOn: at(-3, 4)},
      {id: "demo-term-2", en: "Second term", fr: "2e trimestre", startsOn: at(-1), endsOn: at(10, 4)},
      {id: "demo-term-3", en: "Third term", fr: "3e trimestre", startsOn: at(13), endsOn: to},
    ],
  }};
}

/** Marks out of 20 in steps of a half: each pupil has a level of their own, and the same one in every demo. */
export const markOf = (pupil: number, subject: number, part: number): number =>
  Math.round(Math.min(19, Math.max(4, 8 + ((pupil * 7) % 10) * 0.9 + ((pupil * 3 + subject * 5 + part * 4) % 7 - 3) * 0.5)) * 2) / 2;

interface Paid {pupil: number; amount: number; day: string; cancelled?: true}
/** What the families paid, by day: some everything, some in parts, some late, one nothing. `amounts`: registration and two instalments of each class. */
export function paymentsOf(amounts: readonly (readonly number[])[], day: string): Paid[] {
  const {at} = schoolDays(day);
  const paid = PUPILS.flatMap((_, pupil): Paid[] => {
    const [registration, first, second] = amounts[placeOf(pupil)];
    const early = at(-14 + pupil % 2, pupil % 5);
    const later = at(-8 + pupil % 3, (pupil + 2) % 5);
    if (pupil === 7) return [];
    switch (pupil % 5) {
    case 0: return [{pupil, amount: registration + first, day: early}, {pupil, amount: second, day: later}];
    case 1: return [{pupil, amount: registration, day: early}, {pupil, amount: first, day: later}];
    case 2: return [{pupil, amount: registration, day: early}, {pupil, amount: first / 2, day: later}];
    case 3: return [{pupil, amount: registration, day: early}];
    default: return [{pupil, amount: registration + first, day: early}];
    }
  });
  // One typed for the wrong pupil, then cancelled; and two families who came today.
  paid.push({pupil: 3, amount: 10_000, day: at(-7, 1), cancelled: true}, {pupil: 2, amount: 5_000, day}, {pupil: 11, amount: 10_000, day});
  return paid.sort((a, b) => a.day.localeCompare(b.day));
}

/** What the steps of the filling share. */
interface Example {
  context: Omit<Context, "caller" | "roles">;
  say: (fr: string, en: string) => string;
  day: string;
  at: (week: number, weekday?: number) => string;
  yearId: string;
  classIds: string[];
  classNames: string[];
  as: (person: {uid: string; name: string}, roles: Role[]) => (op: string, data: Data) => Promise<Data>;
  head: (op: string, data: Data) => Promise<Data>;
}
const both = (en: string, fr: string) => ({en, fr});
const now = () => FieldValue.serverTimestamp();
const invented = ({uid, name}: {uid: string; name: string}): OrganizationCaller => ({uid, name, email: "", role: "org_staff", isPlatformAdmin: false});

/** The page About our school of the demo, with a motto and the school rules: the school home copies both. */
async function writeAbout(organizationId: string): Promise<void> {
  const organization = getFirestore().doc(`organizations/${organizationId}`);
  const page = startPage("school");
  const at = Date.now();
  const words: Record<string, Names> = {
    motto: both("Learn, share, grow.", "Apprendre, partager, grandir."),
    schoolrules: both("Be on time.\nRespect everyone.\nTake care of the books.", "Arriver à l’heure.\nRespecter chacun.\nPrendre soin des livres."),
  };
  const batch = getFirestore().batch();
  for (const section of page.sections) {
    if (words[section.id]) {
      section.draft.text = words[section.id];
      Object.assign(section, {published: structuredClone(section.draft), publishedAt: at, version: 1});
      if (section.rules) {
        batch.set(organization.collection("aboutVersions").doc(`${section.id}__1`), {
          sectionId: section.id, version: 1, content: section.published, publishedAt: at, publishedBy: HEAD.uid, publishedByName: HEAD.name,
        });
      }
    }
    batch.set(organization.collection("aboutSections").doc(section.id), section);
  }
  batch.set(organization.collection("aboutViews").doc("setup"), page.setup);
  batch.set(organization.collection("aboutViews").doc("staff"), {...staffView(page.setup, page.sections), updatedAt: at});
  batch.update(organization, {aboutPage: "on", aboutPageKind: "school"});
  await batch.commit();
}

/** Writes the school. The demo must be empty, with its tenant document written (syncPosTenant). */
export async function fillEducore({organizationId, db, tenant}: Home, language: DemoLanguage): Promise<void> {
  const say = (fr: string, en: string) => (language === "fr" ? fr : en);
  const home = {organizationId, db, tenant};
  const day = today();
  const {at, year} = schoolDays(day);
  const school = tenant.collection("schools").doc(DEMO_SCHOOL);
  // First: a new school copies the motto and the rules.
  await writeAbout(organizationId);
  await createSchool(home, invented(HEAD), {
    requestId: DEMO_SCHOOL, year, school: {name: say("Collège de l’Exemple (Démo)", "Example College (Demo)"), town: say("Ville-Exemple", "Exampletown"), language, numberPrefix: PREFIX},
  });
  const schoolData = (await school.get()).data() ?? {};
  const context = {home, school, schoolData};
  const as: Example["as"] = (person, roles) => async (op, data) => {
    try {
      return await EDUCORE_ACTIONS[op]({...context, caller: invented(person), roles}, data);
    } catch (error) {
      // Says which step of the example is wrong.
      throw new Error(`Example school, ${op} ${JSON.stringify(data).slice(0, 200)}: ${error instanceof Error ? error.message : error}`);
    }
  };
  const head = as(HEAD, ["owner", "head"]);
  const yearId = String(schoolData.currentYearId);
  const classNames = [say("6e A", "Form 1 A"), say("2nde A", "Form 5 A")];
  const classIds: string[] = [];
  for (const name of classNames) {
    const {classId} = await head("saveClass", {yearId, class: {name, subjects: SUBJECTS.map((subjectId, index) => ({subjectId, coefficient: COEFFICIENTS[index]}))}});
    classIds.push(String(classId));
  }
  const example: Example = {context, say, day, at, yearId, classIds, classNames, as, head};
  await writePeople(example);
  await writeFees(example);
  await writeMarks(example);
  await writeLife(example);
  await writeFamilies(example);

  const members = await getFirestore().collection("organizationMemberships").where("organizationId", "==", organizationId).where("active", "==", true).get();
  await joinDemoSchool(organizationId, new Map(members.docs.map((item) => [String(item.get("userId")), String(item.get("role"))])));
}

async function writePeople({context: {home, school}, say, day, at, yearId, classIds, classNames, head}: Example): Promise<void> {
  const birthYear = Number(day.slice(0, 4));
  const {added, problems} = await head("importPupils", {importId: "demo", rows: PUPILS.map((pupil, index) => ({
    ...pupil, line: index + 1, classId: classIds[placeOf(index)],
    // In the older class everybody is 16 or more: the student portal opens from that age.
    birthDate: `${birthYear - (placeOf(index) ? 17 : 12)}-${String(index % 12 + 1).padStart(2, "0")}-${String(index + 5).padStart(2, "0")}`,
    guardianName: `Parent ${say("Exemple", "Example")} ${pupil.lastName}`, guardianPhone: "",
  }))});
  if (added !== PUPILS.length) throw new Error(`Example school, pupils: ${JSON.stringify(problems)}`);

  const batch = home.db.batch();
  // They came on the first day of the school year, not today.
  PUPILS.forEach((_, pupil) => batch.update(school.collection("pupils").doc(pupilIdOf(pupil)), {
    enrolments: [{yearId, classId: classIds[placeOf(pupil)], className: classNames[placeOf(pupil)], from: at(-14), to: ""}],
  }));
  // saveStaff takes members of the organization only; these are invented.
  const offered = new Map(classIds.map((classId) => [classId, SUBJECTS]));
  const staff: {uid: string; name: string; roles: Role[]; subjects: string[]}[] = [
    {...HEAD, roles: ["head"], subjects: []}, {...BURSAR, roles: ["bursar", "registrar"], subjects: []}, {...SCIENCES, roles: ["teacher"]}, {...LETTERS, roles: ["teacher"]},
  ];
  for (const {uid, name, roles, subjects} of staff) {
    const teaching = subjects.length ? classIds.map((classId) => ({classId, subjectIds: subjects})) : [];
    batch.set(school.collection("staff").doc(uid), {name, roles, teaching, classIds: teaching.map((item) => item.classId), markKeys: markKeys(teaching, offered), updatedBy: HEAD.uid, updatedAt: now()});
  }
  batch.update(school, {memberUids: staff.map((person) => person.uid), teacherCount: 2});
  await batch.commit();
}

async function writeFees({context: {home, school}, say, day, at, yearId, classIds, classNames, as}: Example): Promise<void> {
  const amounts = [[10_000, 30_000, 30_000], [10_000, 40_000, 40_000]];
  const lists = amounts.map(([registration, first, second]): FeeLine[] => [
    {id: "demo-fee-1", ...both("Registration", "Inscription"), amount: registration, dueOn: at(-12, 4)},
    {id: "demo-fee-2", ...both("First instalment", "1re tranche"), amount: first, dueOn: at(-5, 4)},
    {id: "demo-fee-3", ...both("Second instalment", "2e tranche"), amount: second, dueOn: at(4, 4)},
  ]);
  const bursar = as(BURSAR, ["bursar"]);
  await Promise.all(classIds.map((classId, place) => bursar("saveFees", {classIds: [classId], lines: lists[place]})));

  const discounts: Record<number, number> = {13: 10_000};
  const paid = new Map<number, number>();
  const payments = paymentsOf(amounts, day);
  const batch = home.db.batch();
  payments.forEach(({pupil, amount, day: on, cancelled}, index) => {
    const place = placeOf(pupil);
    const before = paid.get(pupil) ?? 0;
    if (!cancelled) paid.set(pupil, before + amount);
    const method = PAY_METHODS[index % 4];
    batch.set(school.collection("payments").doc(`demo-payment-${index + 1}`), {
      receipt: receiptNumber(PREFIX, index + 1), pupilId: pupilIdOf(pupil), pupilNumber: numberOf(pupil), pupilName: `${PUPILS[pupil].lastName} ${PUPILS[pupil].firstName}`,
      yearId, classId: classIds[place], className: classNames[place],
      amount, method, reference: method === "cash" ? "" : `DEMO${String(index + 1).padStart(5, "0")}`, left: feeTotal(lists[place]) - (discounts[pupil] ?? 0) - before - amount,
      day: on, at: on === day ? Timestamp.now() : Timestamp.fromMillis(Date.parse(`${on}T08:00:00Z`) + index * 60_000), by: BURSAR.uid, byName: BURSAR.name,
      cancelledOn: cancelled ? on : "", cancelReason: cancelled ? say("Saisi pour le mauvais élève", "Entered for the wrong pupil") : "", cancelledByName: cancelled ? BURSAR.name : "",
    });
  });
  for (const [pupil, amount] of paid) {
    batch.set(school.collection("pupilAccounts").doc(`${pupilIdOf(pupil)}_${yearId}`), {
      pupilId: pupilIdOf(pupil), yearId, classId: classIds[placeOf(pupil)], active: true, paid: amount, updatedAt: now(),
      ...(discounts[pupil] ? {discount: discounts[pupil], discountReason: say("Deux enfants dans l’école", "Two children in the school"), discountBy: BURSAR.name} : {}),
    });
  }
  batch.update(school, {nextReceipt: payments.length + 1});
  await batch.commit();
}

/** The first term of both classes, closed; the second has only begun. */
async function writeMarks({context: {home, school}, say, at, classIds, as, head}: Example): Promise<void> {
  const remark = (mark: number) => (mark >= 15 ? say("Très bon travail", "Very good work") : mark < 9 ? say("Doit s’exercer davantage", "Needs more practice") : "");
  const sheets = [
    ...[0, 1].flatMap((place) => SUBJECTS.map((_, subject) => ({place, subject, closed: true}))),
    ...[[0, 0], [0, 1], [1, 0]].map(([place, subject]) => ({place, subject, closed: false})),
  ];
  await each(sheets, ({place, subject, closed}) => {
    const subjectId = SUBJECTS[subject];
    const pupils = PUPILS.map((_, pupil) => pupil).filter((pupil) => placeOf(pupil) === place);
    const forEach = <T>(value: (pupil: number) => T) => Object.fromEntries(pupils.map((pupil) => [pupilIdOf(pupil), value(pupil)]));
    return as(SCIENCES.subjects.includes(subjectId) ? SCIENCES : LETTERS, ["teacher"])("saveMarks", {
      classId: classIds[place], subjectId, termId: closed ? "demo-term-1" : "demo-term-2",
      marks: forEach((pupil) => (closed ? {
        // One pupil was absent with a good reason.
        tests: pupil === 4 && subject === 5 ? "abs" : markOf(pupil, subject, 0), exam: markOf(pupil, subject, 1),
      } : {tests: markOf(pupil, subject, 2)})),
      ...(closed ? {remarks: forEach((pupil) => remark(markOf(pupil, subject, 1)))} : {}),
    });
  });

  const terms = classIds.map((classId) => ({classId, termId: "demo-term-1", state: school.collection("classTerms").doc(`${classId}_demo-term-1`), results: school.collection("classResults").doc(`${classId}_demo-term-1`)}));
  // One after the other: both write the same summary.
  for (const {classId, termId} of terms) await head("closeTerm", {classId, termId});
  // In the last week of the term, not today.
  const [closedOn, publishedOn] = [at(-3, 3), at(-3, 4)];
  const closing = home.db.batch();
  for (const {state, results} of terms) for (const ref of [state, results]) closing.update(ref, {closedOn});
  await closing.commit();
  await Promise.all(terms.map(async ({classId, termId, results}) => {
    const pupils = (await results.get()).get("pupils") as {id: string; average: number | null}[];
    const comment = (average: number) => (average >= 14 ? say("Très bon trimestre, continuez ainsi.", "A very good term, keep it up.") :
      average >= 10 ? say("Trimestre satisfaisant.", "A satisfactory term.") : say("Des efforts sont attendus au prochain trimestre.", "More effort is expected next term."));
    await head("saveComments", {classId, termId, comments: Object.fromEntries(pupils.map((pupil) => [pupil.id, comment(pupil.average ?? 0)]))});
  }));
  // The cards of the older class wait for somebody to publish them.
  const [{classId, termId, state}] = terms;
  await head("publishCards", {classId, termId});
  await head("showCards", {classId, termId, show: true});
  const shown = home.db.batch();
  for (const card of (await school.collection("reportCards").select().get()).docs) shown.update(card.ref, {publishedOn});
  shown.update(state, {"cards.on": publishedOn, "shownOn": publishedOn});
  await shown.commit();
}

/** Calendar, announcements, clubs, library and the first page. */
async function writeLife({context: {school}, say, at, yearId, classIds, head}: Example): Promise<void> {
  const event = (id: string, names: {en: string; fr: string}, kind: string, from: string, more: Data) => checkEvent({...names, kind, from, ...more}, id);
  await school.collection("calendar").doc(yearId).set({
    week: checkWeek(Array.from({length: 7}, (_, weekday) => (weekday < 5 ? {open: "07:30", close: "15:30"} : null))),
    daysOff: [checkDayOff({...both("School festival: no lessons", "Fête de l’école : pas de cours"), from: at(6, 4)}, "demo-off-1")],
    events: [
      event("demo-event-1", both("Staff meeting", "Réunion du personnel"), "meeting", at(1, 2), {start: "15:45", place: say("Salle des professeurs", "Staff room")}),
      event("demo-event-2", both("Meeting with the parents", "Réunion avec les parents"), "meeting", at(2, 3), {start: "16:00", end: "17:30", place: say("Grande salle", "Main hall"), families: true}),
      event("demo-event-3", both("Sports day", "Journée sportive"), "sport", at(5, 4), {start: "08:00", place: say("Terrain de l’école", "School field"), families: true}),
      event("demo-event-4", both("Exams of the second term", "Examens du 2e trimestre"), "exam", at(9), {to: at(9, 4), families: true}),
    ],
    updatedAt: now(),
  });

  await each([
    {
      title: both("Meeting with the parents", "Réunion avec les parents"), body: both("The teachers receive the families in the main hall, from 4 p.m.", "Les enseignants reçoivent les familles dans la grande salle, à partir de 16 h."),
      kind: "event", important: true, until: at(2, 3), roles: ["registrar", "bursar", "teacher"], parents: true, pupils: true,
    },
    {
      title: both("Second instalment of the fees", "2e tranche des frais"), body: both("It can be paid at the school office, in one or several parts.", "Elle se paie au bureau de l’école, en une ou plusieurs fois."),
      kind: "fees", until: at(4, 4), roles: ["registrar", "bursar"], parents: true,
    },
    {
      title: both("Enter the marks of the tests", "Saisir les notes des contrôles"), body: both("Please enter the first tests of the second term this week.", "Merci de saisir cette semaine les premiers contrôles du 2e trimestre."),
      kind: "news", until: at(3, 4), roles: ["teacher"],
    },
  ], (announcement, index) => head("saveAnnouncement", {requestId: `demo-news-${index + 1}`, announcement}));

  await each([
    {leaderUid: SCIENCES.uid, members: [1, 3, 11, 15], club: {...both("Football club", "Club de football"), kind: "sport", when: say("Mercredi, 15 h 45", "Wednesday, 3:45 p.m."), place: say("Terrain de l’école", "School field"), places: 20}},
    {leaderUid: LETTERS.uid, members: [0, 8, 10], club: {...both("Reading club", "Club de lecture"), kind: "language", when: say("Vendredi, 15 h 45", "Friday, 3:45 p.m."), place: say("Bibliothèque", "Library"), places: 12}},
  ], async ({leaderUid, members, club}, index) => {
    const clubId = `demo-club-${index + 1}`;
    await head("saveClub", {requestId: clubId, leaderUid, club});
    for (const pupil of members) await head("changeMember", {clubId, number: numberOf(pupil)});
  });

  await each([
    {...both("Mathematics exercises", "Exercices de mathématiques"), shelf: "textbook", author: "A. Exemple", where: say("Étagère 1", "Shelf 1"), copies: 12, classIds: [classIds[0]], families: true},
    {...both("Tales for reading aloud", "Contes à lire à voix haute"), shelf: "textbook", author: "B. Exemple", where: say("Étagère 2", "Shelf 2"), copies: 8, families: true},
    {...both("Mathematics exam of last year", "Examen de mathématiques de l’an dernier"), shelf: "past_paper", where: say("Bureau", "Office"), copies: 20, classIds: [classIds[1]], families: true},
  ], (book, index) => head("saveBook", {requestId: `demo-book-${index + 1}`, book}));

  const roles: Role[] = ["owner", "head", "bursar", "registrar", "teacher"];
  const texts: Record<string, {en: string; fr: string}> = {
    welcome: both("An invented school to try everything: pupils, fees, marks and report cards.", "Une école inventée pour tout essayer : élèves, frais, notes et bulletins."),
  };
  // The blocks of a new school (STARTING_LAYOUTS in home-model.ts), with words of their own.
  const types = ["welcome", "today", "numbers", "portals", "myClasses", "feesYear", "announcements", "results", "events", "progress", "moneyToday", "clubs", "rules", "library"];
  await head("saveHome", {home: {widgets: types.map((type) => ({id: type, type, size: ["welcome", "numbers"].includes(type) ? "l" : "s", roles, lines: 5, text: texts[type]}))}});
}

/** Both portals are open to look at, but the demo makes no invitation (educore-links.ts): nobody from outside comes in. */
async function writeFamilies({context: {school}, say, day, head}: Example): Promise<void> {
  await head("savePortals", {portals: {
    parents: true, pupils: true, rank: true, contact: both("At the school office, Monday to Friday, 8 a.m. to 3 p.m.", "Au bureau de l’école, du lundi au vendredi, de 8 h à 15 h."),
    pay: both("At the school office. You receive a receipt.", "Au bureau de l’école. Vous recevez un reçu."),
  }});
  // One works, one waits for the office to confirm it, one was never invited.
  await each(["active", "waiting", "invited"], async (state, pupil) => {
    const guardianId = `demo-family-${pupil + 1}`;
    const name = `Parent ${say("Exemple", "Example")} ${PUPILS[pupil].lastName}`;
    await head("saveGuardian", {requestId: guardianId, pupilId: pupilIdOf(pupil), guardian: {kind: "parent", name, relation: pupil ? "father" : "mother"}});
    if (state === "invited") return;
    await school.collection("guardians").doc(guardianId).update({state, uid: guardianId, accountName: name, linkedOn: day, ...(state === "active" ? {confirmedBy: HEAD.uid, confirmedOn: day} : {})});
  });
}

/**
 * In EduCore only the organization's owner has a role by themself. In the demo
 * everybody who may enter gets one: managers and administrators the whole
 * office, staff the younger class as its teacher. Somebody who has a role in
 * the demo school keeps it, unless `again`.
 */
export async function joinDemoSchool(demoId: string, members: ReadonlyMap<string, string>, again = false): Promise<void> {
  const joining = [...members].filter(([, role]) => role !== "org_owner");
  if (!joining.length) return;
  const home = await educoreHome(demoId);
  if (!home) return;
  const school = home.tenant.collection("schools").doc(DEMO_SCHOOL);
  const [firstPupil, staff] = await Promise.all([school.collection("pupils").doc(pupilIdOf(0)).get(), school.collection("staff").select("roles").get()]);
  const fresh = joining.filter(([uid]) => again || !staff.docs.some((item) => item.id === uid));
  // No pupil: the school is not written yet, and its filling calls this again.
  if (!firstPupil.exists || !fresh.length) return;
  const platform = getFirestore();
  const classId = String(firstPupil.get("classId") ?? "");
  const [users, group] = await Promise.all([
    platform.getAll(...fresh.map(([uid]) => platform.doc(`users/${uid}`))), classId ? school.collection("classes").doc(classId).get() : null,
  ]);
  const offered = new Map([[classId, ((group?.get("subjects") ?? []) as {subjectId: string}[]).map((item) => item.subjectId)]]);
  const batch = home.db.batch();
  fresh.forEach(([uid, role], index) => {
    const teaching = role === "org_staff" && classId ? [{classId, subjectIds: []}] : [];
    const user = users[index];
    batch.set(school.collection("staff").doc(uid), {
      name: String(user.get("displayName") || [user.get("firstName"), user.get("lastName")].filter(Boolean).join(" ")).trim(), roles: role === "org_staff" ? ["teacher"] : ["head", "bursar", "registrar"],
      teaching, classIds: teaching.map((item) => item.classId), markKeys: markKeys(teaching, offered), updatedBy: "demo", updatedAt: now(),
    });
  });
  batch.update(school, {memberUids: FieldValue.arrayUnion(...fresh.map(([uid]) => uid))});
  await batch.commit();
  await school.update({teacherCount: countTeachers((await school.collection("staff").select("roles").get()).docs)});
}
