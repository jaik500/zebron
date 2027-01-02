/* eslint-disable max-len */
/** Zebron EduCore: a school, its years, subjects, classes, marking scale and people. */
import {DocumentSnapshot, FieldPath, FieldValue, getFirestore} from "firebase-admin/firestore";
import {isDemoOrganization} from "../demo/demo-core";
import {OrganizationCaller} from "../organization-caller";
import {
  Data, EducoreError, LIMITS, Role, STARTING_PARTS, STARTING_SCALE, STARTING_SUBJECTS, Scale, Teaching, checkClass, checkRoles, checkScale, checkSchool, checkSubject, checkTeaching, checkYear, markKeys, mayGive,
} from "./educore-core";
import {countTeachers, readAbout} from "./educore-home";
import {Context, Home, audit, gone, id, need, newId, rolesOf} from "./educore-store";

const now = () => FieldValue.serverTimestamp();
const limit = (max: number) => new EducoreError("ZEDU-SET-003", "The limit is {max}.", "failed-precondition", {max});

/** The organization's owner opens a school, with its first school year and starting values to change. */
export async function createSchool(home: Home, caller: OrganizationCaller, data: Data): Promise<Data> {
  const school = checkSchool(data.school);
  const year = checkYear(data.year, newId);
  const schools = home.tenant.collection("schools");
  // The same request sent twice opens one school.
  const ref = schools.doc(id(data.requestId));
  const about = await readAbout(home.organizationId);
  const created = await home.db.runTransaction(async (transaction) => {
    const [existing, all] = [await transaction.get(ref), await transaction.get(schools.select())];
    if (existing.exists) return false;
    if (all.size >= LIMITS.schools) throw limit(LIMITS.schools);
    const firstYear = ref.collection("years").doc();
    transaction.set(firstYear, {...year, updatedAt: now()});
    transaction.set(ref, {
      ...school, scale: STARTING_SCALE, markParts: STARTING_PARTS, currentYearId: firstYear.id, nextNumber: 1, pupilCount: 0, teacherCount: 0, memberUids: [], about,
      createdBy: caller.uid, createdAt: now(), updatedAt: now(),
    });
    STARTING_SUBJECTS.forEach((subject, index) => transaction.set(ref.collection("subjects").doc(`start-${index + 1}`), {...subject, active: true, updatedAt: now()}));
    return true;
  });
  if (created) await audit(home, caller, "created", "school", ref.id, school.name, `School added: ${school.name}`, true);
  return {schoolId: ref.id};
}

async function saveSchool(context: Context, data: Data): Promise<Data> {
  need(context, "settings");
  const school = checkSchool(data.school);
  await context.school.update({...school, updatedAt: now()});
  await audit(context.home, context.caller, "updated", "school", context.school.id, school.name, `School details changed: ${school.name}`);
  return {ok: true};
}

async function saveScale(context: Context, data: Data): Promise<Data> {
  need(context, "settings");
  const scale = checkScale(data.scale);
  const max = (context.schoolData.scale as Scale).max;
  if (scale.max !== max) {
    const used = await context.school.collection("marks").where("yearId", "==", String(context.schoolData.currentYearId)).limit(1).get();
    if (!used.empty) throw new EducoreError("ZEDU-SET-007", "Marks out of {max} were already entered this school year, so the highest mark stays.", "failed-precondition", {max});
  }
  await context.school.update({scale, updatedAt: now()});
  await audit(context.home, context.caller, "updated", "scale", context.school.id, String(context.schoolData.name), `Marking scale changed (out of ${scale.max}, pass mark ${scale.pass})`, true);
  return {ok: true};
}

async function saveYear(context: Context, data: Data): Promise<Data> {
  need(context, "settings");
  const year = checkYear(data.year, newId);
  const years = context.school.collection("years");
  const ref = data.yearId ? years.doc(id(data.yearId)) : years.doc();
  await context.home.db.runTransaction(async (transaction) => {
    const [school, all] = [await transaction.get(context.school), await transaction.get(years)];
    if (data.yearId && !all.docs.some((item) => item.id === ref.id)) throw gone();
    if (!data.yearId && all.size >= LIMITS.years) throw limit(LIMITS.years);
    if (all.docs.some((item) => item.id !== ref.id && item.get("name") === year.name)) throw new EducoreError("ZEDU-SET-004", "There is already one with this name.", "already-exists");
    const terms = new Set(year.terms.map((term) => term.id));
    const removed = ((all.docs.find((item) => item.id === ref.id)?.get("terms") ?? []) as {id: string}[]).filter((term) => !terms.has(term.id));
    for (const term of removed) {
      const used = await transaction.get(context.school.collection("marks").where("termId", "==", term.id).limit(1));
      if (!used.empty) throw new EducoreError("ZEDU-SET-006", "Marks were entered in a term you removed, so it stays.", "failed-precondition");
    }
    transaction.set(ref, {...year, updatedAt: now()});
    if (!school.get("currentYearId")) transaction.update(context.school, {currentYearId: ref.id, updatedAt: now()});
  });
  await audit(context.home, context.caller, data.yearId ? "updated" : "created", "year", ref.id, year.name, `School year ${data.yearId ? "changed" : "added"}: ${year.name}`);
  return {yearId: ref.id};
}

/** The year the school works in now. */
async function setYear(context: Context, data: Data): Promise<Data> {
  need(context, "settings");
  const year = await context.school.collection("years").doc(id(data.yearId)).get();
  if (!year.exists) throw gone();
  await context.school.update({currentYearId: year.id, updatedAt: now()});
  await audit(context.home, context.caller, "updated", "year", year.id, String(year.get("name")), `Current school year: ${year.get("name")}`, true);
  return {ok: true};
}

async function saveSubject(context: Context, data: Data): Promise<Data> {
  need(context, "settings");
  const subject = checkSubject(data.subject);
  const subjects = context.school.collection("subjects");
  const ref = data.subjectId ? subjects.doc(id(data.subjectId)) : subjects.doc();
  await context.home.db.runTransaction(async (transaction) => {
    const all = await transaction.get(subjects);
    if (data.subjectId && !all.docs.some((item) => item.id === ref.id)) throw gone();
    if (!data.subjectId && all.size >= LIMITS.subjects) throw limit(LIMITS.subjects);
    if (all.docs.some((item) => item.id !== ref.id && (item.get("en") === subject.en || item.get("fr") === subject.fr))) {
      throw new EducoreError("ZEDU-SET-004", "There is already one with this name.", "already-exists");
    }
    transaction.set(ref, {...subject, updatedAt: now()});
  });
  await audit(context.home, context.caller, data.subjectId ? "updated" : "created", "subject", ref.id, subject.en, `Subject ${data.subjectId ? "changed" : "added"}: ${subject.en}`);
  return {subjectId: ref.id};
}

/** The marks a teacher may read in the other classes. */
const otherKeys = (teacher: DocumentSnapshot, classId: string): string[] => ((teacher.get("markKeys") ?? []) as string[]).filter((key) => !key.startsWith(`${classId}_`));

async function saveClass(context: Context, data: Data): Promise<Data> {
  need(context, "settings");
  const classes = context.school.collection("classes");
  const ref = data.classId ? classes.doc(id(data.classId)) : classes.doc();
  const name = await context.home.db.runTransaction(async (transaction) => {
    const [before, subjects] = [await transaction.get(ref), await transaction.get(context.school.collection("subjects").select())];
    if (data.classId && !before.exists) throw gone();
    // A class stays in its year.
    const yearId = before.exists ? String(before.get("yearId")) : id(data.yearId);
    const [year, others] = [await transaction.get(context.school.collection("years").doc(yearId)), await transaction.get(classes.where("yearId", "==", yearId).select("sortName"))];
    if (!year.exists) throw gone();
    if (!before.exists && others.size >= LIMITS.classes) throw limit(LIMITS.classes);
    const values = checkClass(data.class, new Set(subjects.docs.map((item) => item.id)));
    if (others.docs.some((item) => item.id !== ref.id && item.get("sortName") === values.sortName)) throw new EducoreError("ZEDU-SET-004", "There is already one with this name.", "already-exists");
    // A subject taken off the class is taken off its teachers too.
    const offered = values.subjects.map((subject) => subject.subjectId);
    const teachers = before.exists ? (await transaction.get(context.school.collection("staff").where("classIds", "array-contains", ref.id))).docs : [];
    transaction.set(ref, {...values, yearId, pupilCount: before.get("pupilCount") ?? 0, updatedAt: now()});
    for (const teacher of teachers) {
      const teaching = (teacher.get("teaching") as Teaching[]).flatMap((item) => {
        if (item.classId !== ref.id || !item.subjectIds.length) return [item];
        const left = item.subjectIds.filter((subject) => offered.includes(subject));
        // Nothing left to teach there: the link goes (an empty list would mean the whole class).
        return left.length ? [{...item, subjectIds: left}] : [];
      });
      const here = markKeys(teaching.filter((item) => item.classId === ref.id), new Map([[ref.id, offered]]));
      transaction.update(teacher.ref, {teaching, classIds: teaching.map((item) => item.classId), markKeys: [...otherKeys(teacher, ref.id), ...here], updatedAt: now()});
    }
    return values.name;
  });
  await audit(context.home, context.caller, data.classId ? "updated" : "created", "class", ref.id, name, `Class ${data.classId ? "changed" : "added"}: ${name}`);
  return {classId: ref.id};
}

/** A class added by mistake: only while nobody is or was in it, so the pupils' history stays readable. */
async function deleteClass(context: Context, data: Data): Promise<Data> {
  need(context, "settings");
  const ref = context.school.collection("classes").doc(id(data.classId));
  const name = await context.home.db.runTransaction(async (transaction) => {
    const [found, teachers] = [await transaction.get(ref), await transaction.get(context.school.collection("staff").where("classIds", "array-contains", ref.id))];
    if (!found.exists) throw gone();
    if (Number(found.get("pupilCount") ?? 0) > 0 || found.get("used") === true) throw new EducoreError("ZEDU-SET-005", "Pupils are or were in this class, so it stays.", "failed-precondition");
    transaction.delete(ref);
    transaction.delete(context.school.collection("classFees").doc(ref.id));
    for (const teacher of teachers.docs) {
      const teaching = (teacher.get("teaching") as {classId: string}[]).filter((item) => item.classId !== ref.id);
      transaction.update(teacher.ref, {teaching, classIds: teaching.map((item) => item.classId), markKeys: otherKeys(teacher, ref.id), updatedAt: now()});
    }
    return String(found.get("name"));
  });
  await audit(context.home, context.caller, "deleted", "class", ref.id, name, `Class deleted: ${name}`);
  return {ok: true};
}

// ------------------------------------------------------------ people

/** The staff a demo is filled with (demo-educore.ts): they have no account, so they are no members. */
const isInvented = (context: Context, uid: string): boolean => uid.startsWith("demo-") && isDemoOrganization(context.home.organizationId);

/** The organization's active members, to give a role to: name and account only. */
async function people(context: Context): Promise<Data> {
  need(context, "people");
  const platform = getFirestore();
  const members = await platform.collection("organizationMemberships").where("organizationId", "==", context.home.organizationId).where("active", "==", true).limit(500).get();
  const uids = members.docs.map((item) => String(item.get("userId")));
  const names = new Map<string, string>();
  for (let start = 0; start < uids.length; start += 30) {
    const users = await platform.collection("users").where(FieldPath.documentId(), "in", uids.slice(start, start + 30)).select("displayName", "firstName", "lastName").get();
    for (const user of users.docs) names.set(user.id, nameOf(user.data()));
  }
  if (isDemoOrganization(context.home.organizationId)) {
    for (const item of (await context.school.collection("staff").select("name").get()).docs) {
      if (!isInvented(context, item.id)) continue;
      uids.push(item.id);
      names.set(item.id, String(item.get("name") ?? ""));
    }
  }
  return {people: uids.map((uid) => ({uid, name: names.get(uid) ?? ""})).filter((person) => person.name).sort((a, b) => a.name.localeCompare(b.name))};
}

const nameOf = (user: Data): string => String(user.displayName || [user.firstName, user.lastName].filter(Boolean).join(" ")).trim();

async function saveStaff(context: Context, data: Data): Promise<Data> {
  need(context, "people");
  const uid = id(data.uid);
  const roles = checkRoles(data.roles);
  const platform = getFirestore();
  const [membership, user] = await platform.getAll(platform.doc(`organizationMemberships/${uid}_${context.home.organizationId}`), platform.doc(`users/${uid}`));
  const invented = isInvented(context, uid) ? await context.school.collection("staff").doc(uid).get() : null;
  if (membership.get("active") !== true && !invented?.exists) throw new EducoreError("ZEDU-ACC-003", "This person is not an active member of your organization. Invite them first, under Organization Management.", "failed-precondition");
  const name = invented ? String(invented.get("name") ?? "") : nameOf(user.data() ?? {});
  const ref = context.school.collection("staff").doc(uid);
  await context.home.db.runTransaction(async (transaction) => {
    const [before, all, classes] = [
      await transaction.get(ref), await transaction.get(context.school.collection("staff").select("roles")), await transaction.get(context.school.collection("classes").select("subjects")),
    ];
    if (!mayGive(context.roles, rolesOf(before), roles)) throw new EducoreError("ZEDU-ACC-004", "Only an owner gives or takes away the roles owner, head and bursar.", "permission-denied");
    if (!before.exists && all.size >= LIMITS.staff) throw limit(LIMITS.staff);
    const offered = new Map(classes.docs.map((item) => [item.id, ((item.get("subjects") ?? []) as {subjectId: string}[]).map((subject) => subject.subjectId)]));
    const teaching = roles.includes("teacher") ? checkTeaching(data.teaching, offered) : [];
    transaction.set(ref, {name, roles, teaching, classIds: teaching.map((item) => item.classId), markKeys: markKeys(teaching, offered), updatedBy: context.caller.uid, updatedAt: now()});
    transaction.update(context.school, {memberUids: FieldValue.arrayUnion(uid), teacherCount: countTeachers(all.docs.filter((item) => item.id !== uid)) + (roles.includes("teacher") ? 1 : 0)});
  });
  await audit(context.home, context.caller, "updated", "staff", uid, name, `Roles in ${context.schoolData.name}: ${roles.join(", ")}`, true);
  return {ok: true};
}

async function removeStaff(context: Context, data: Data): Promise<Data> {
  need(context, "people");
  const ref = context.school.collection("staff").doc(id(data.uid));
  const name = await context.home.db.runTransaction(async (transaction) => {
    const [before, all] = [await transaction.get(ref), await transaction.get(context.school.collection("staff").select("roles"))];
    if (!before.exists) throw gone();
    const none: Role[] = [];
    if (!mayGive(context.roles, rolesOf(before), none)) throw new EducoreError("ZEDU-ACC-004", "Only an owner gives or takes away the roles owner, head and bursar.", "permission-denied");
    transaction.delete(ref);
    transaction.update(context.school, {memberUids: FieldValue.arrayRemove(ref.id), teacherCount: countTeachers(all.docs.filter((item) => item.id !== ref.id))});
    return String(before.get("name") ?? "");
  });
  await audit(context.home, context.caller, "deleted", "staff", ref.id, name, `Has no role in ${context.schoolData.name} any more`, true);
  return {ok: true};
}

export const SCHOOL_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {
  saveSchool, saveScale, saveYear, setYear, saveSubject, saveClass, deleteClass, people, saveStaff, removeStaff,
};
