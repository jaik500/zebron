import { DocumentSnapshot, Firestore } from "firebase-admin/firestore";

/**
 * Progress of people in the Zebron courses a manager assigned to them.
 *
 * Progress in an organization's own course is kept under
 * "<orgId>__<courseId>"; progress in a Zebron course under "<courseId>",
 * wherever it was taken, and its French copy ("<courseId>-fr") counts as the
 * same course. Only assigned people and courses are read, never a person's
 * other Zebron courses: those stay private to them.
 */
export interface AssignedCourse {
  userId: string;
  courseId: string;
}

export interface ZebronProgress {
  progress: DocumentSnapshot;
  exam: DocumentSnapshot;
  /** Lessons finished in either language: both copies use the same lesson ids. */
  lessonIds: string[];
}

const ID = /^[A-Za-z0-9_-]{1,128}$/;
/** Documents fetched in one request. */
const BATCH = 300;

/** The two language copies of a Zebron course: "x" and "x-fr" (scripts/lib/seed-program.mjs). */
export const courseCopies = (courseId: string): string[] =>
  courseId.endsWith("-fr") ? [courseId, courseId.slice(0, -3)] : [courseId, `${courseId}-fr`];

/** A finished course: completed and, when it has a final exam, passed. */
export const zebronCourseDone = (progress: DocumentSnapshot, exam: DocumentSnapshot | undefined): boolean =>
  progress.get("status") === "completed" && (progress.get("finalExam") !== true || exam?.get("passed") === true);

export const assignedKey = (item: AssignedCourse): string => `${item.userId}/${item.courseId}`;

/** `items`: assignments without progress in a course of the organization. */
export async function readAssignedZebronProgress(db: Firestore, organizationId: string, items: AssignedCourse[]): Promise<Map<string, ZebronProgress>> {
  const valid = items.filter((item) => ID.test(item.userId) && ID.test(item.courseId));
  const courseIds = [...new Set(valid.map((item) => item.courseId))];
  const own = await getMany(db, courseIds.map((id) => `organizations/${organizationId}/courses/${id}`));
  const ownIds = new Set(own.filter((snapshot) => snapshot.exists).map((snapshot) => snapshot.id));

  const wanted = [...new Set(valid.filter((item) => !ownIds.has(item.courseId)).map(assignedKey))].flatMap((key) => {
    const [userId, courseId] = key.split("/");
    return courseCopies(courseId).map((copy) => ({ key, userId, courseId: copy }));
  });
  const progress = await getMany(db, wanted.map((item) => `users/${item.userId}/courseProgress/${item.courseId}`));
  const started = wanted.map((item, index) => ({ ...item, progress: progress[index] })).filter((item) => item.progress.exists);
  const exams = await getMany(db, started.map((item) => `users/${item.userId}/courseExams/${item.courseId}`));

  // Both languages started: the finished one counts, otherwise the one further on.
  const result = new Map<string, ZebronProgress>();
  const rank = (entry: ZebronProgress) => zebronCourseDone(entry.progress, entry.exam) ? 1000 : Number(entry.progress.get("percent") ?? 0);
  started.forEach((item, index) => {
    const lessons = item.progress.get("completedLessonIds");
    const next: ZebronProgress = { progress: item.progress, exam: exams[index], lessonIds: Array.isArray(lessons) ? lessons.map(String) : [] };
    const other = result.get(item.key);
    result.set(item.key, other ?
      { ...(rank(next) > rank(other) ? next : other), lessonIds: [...new Set([...other.lessonIds, ...next.lessonIds])] } :
      next);
  });
  return result;
}

async function getMany(db: Firestore, paths: string[]): Promise<DocumentSnapshot[]> {
  const found: DocumentSnapshot[] = [];
  for (let index = 0; index < paths.length; index += BATCH) {
    found.push(...await db.getAll(...paths.slice(index, index + BATCH).map((path) => db.doc(path))));
  }
  return found;
}
