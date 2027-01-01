import { DocumentSnapshot, Firestore } from "firebase-admin/firestore";

/**
 * Progress of people in the Zebron courses a manager assigned to them.
 *
 * Progress in an organization's own course is kept under
 * "<orgId>__<courseId>"; progress in a Zebron course under "<courseId>",
 * wherever it was taken. Only assigned people and courses are read, never a
 * person's other Zebron courses: those stay private to them.
 */
export interface AssignedCourse {
  userId: string;
  courseId: string;
}

export interface ZebronProgress {
  progress: DocumentSnapshot;
  exam: DocumentSnapshot;
}

const ID = /^[A-Za-z0-9_-]{1,128}$/;
/** Documents fetched in one request. */
const BATCH = 300;

export const assignedKey = (item: AssignedCourse): string => `${item.userId}/${item.courseId}`;

/** `items`: assignments without progress in a course of the organization. */
export async function readAssignedZebronProgress(db: Firestore, organizationId: string, items: AssignedCourse[]): Promise<Map<string, ZebronProgress>> {
  const valid = items.filter((item) => ID.test(item.userId) && ID.test(item.courseId));
  const courseIds = [...new Set(valid.map((item) => item.courseId))];
  const own = await getMany(db, courseIds.map((id) => `organizations/${organizationId}/courses/${id}`));
  const ownIds = new Set(own.filter((snapshot) => snapshot.exists).map((snapshot) => snapshot.id));

  const wanted = [...new Set(valid.filter((item) => !ownIds.has(item.courseId)).map(assignedKey))].map((key) => {
    const [userId, courseId] = key.split("/");
    return { key, userId, courseId };
  });
  const progress = await getMany(db, wanted.map((item) => `users/${item.userId}/courseProgress/${item.courseId}`));
  const started = wanted.map((item, index) => ({ ...item, progress: progress[index] })).filter((item) => item.progress.exists);
  const exams = await getMany(db, started.map((item) => `users/${item.userId}/courseExams/${item.courseId}`));

  return new Map(started.map((item, index) => [item.key, { progress: item.progress, exam: exams[index] }]));
}

async function getMany(db: Firestore, paths: string[]): Promise<DocumentSnapshot[]> {
  const found: DocumentSnapshot[] = [];
  for (let index = 0; index < paths.length; index += BATCH) {
    found.push(...await db.getAll(...paths.slice(index, index + BATCH).map((path) => db.doc(path))));
  }
  return found;
}
