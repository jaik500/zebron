import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import {
  Timestamp,
  collection,
  collectionGroup,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';

import { firestore } from '../../../../core/services/firebase-config';

/**
 * Admin → Learning activity: live, platform-wide learning data for platform
 * administrators (Zebron's own courses and every organization's).
 *
 * Three live listeners, newest first, each capped so the page stays fast:
 *   - course progress   collection group users/{uid}/courseProgress (updatedAt)
 *   - test results      quizResults (createdAt): Test Center tests and course final exams
 *   - certificates      certificates (issuedAt)
 *
 * Firestore rules let only platform administrators list these (see
 * firestore.rules: the {path=**}/courseProgress group rule, quizResults and
 * certificates). Names of learners and organizations are read once each and
 * kept for the session.
 *
 * Provided by the page (providers: [LearningActivityService]): listening
 * starts on start() and stops when the page closes.
 */

export interface ProgressRow {
  id: string;
  userId: string;
  learnerName: string;
  organizationId: string | null;
  courseId: string;
  courseTitle: string;
  percent: number;
  status: 'in_progress' | 'completed';
  lessonsDone: number;
  lessonCount: number;
  startedAt: Date | null;
  completedAt: Date | null;
  updatedAt: Date | null;
}

export interface TestResultRow {
  id: string;
  userId: string;
  organizationId: string | null;
  quizName: string;
  score: number;
  correct: number;
  total: number;
  /** exam (graded on the server) or practice. */
  mode: string;
  /** test-center or course (a course's final exam). */
  source: string;
  completedAt: Date | null;
}

export interface CertificateRow {
  code: string;
  userId: string;
  learnerName: string;
  organizationId: string | null;
  courseTitle: string;
  providerName: string;
  score: number | null;
  revoked: boolean;
  issuedAt: Date | null;
}

/** How many of each are kept live (the newest). */
export const ACTIVITY_LIMITS = { progress: 1000, results: 500, certificates: 300 } as const;

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const number = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0);
const date = (value: unknown): Date | null => (value instanceof Timestamp ? value.toDate() : null);

@Injectable()
export class LearningActivityService {
  private readonly destroyRef = inject(DestroyRef);
  private stops: (() => void)[] = [];

  readonly progress = signal<ProgressRow[]>([]);
  readonly results = signal<TestResultRow[]>([]);
  readonly certificates = signal<CertificateRow[]>([]);
  /** Each listener has delivered its first data. */
  readonly loaded = signal({ progress: false, results: false, certificates: false });
  readonly error = signal<string | null>(null);
  /** When anything last changed (shown as "Updated 12:04"). */
  readonly updatedAt = signal<Date | null>(null);

  /** Names read so far: user id → name, organization id → name. */
  readonly userNames = signal<ReadonlyMap<string, string>>(new Map());
  readonly organizationNames = signal<ReadonlyMap<string, string>>(new Map());
  private readonly pendingUsers = new Set<string>();
  private readonly pendingOrganizations = new Set<string>();

  constructor() {
    this.destroyRef.onDestroy(() => this.stop());
  }

  start(): void {
    if (this.stops.length) return;

    this.stops.push(
      onSnapshot(
        query(collectionGroup(firestore, 'courseProgress'), orderBy('updatedAt', 'desc'), limit(ACTIVITY_LIMITS.progress)),
        (snapshot) => {
          const rows = snapshot.docs.map((item): ProgressRow => {
            const data = item.data();
            // users/{uid}/courseProgress/{id}: the owner is in the path when the field is missing.
            const userId = text(data['userId']) || item.ref.parent.parent?.id || '';
            const completed = Array.isArray(data['completedLessonIds']) ? data['completedLessonIds'].length : 0;
            return {
              id: item.ref.path,
              userId,
              learnerName: text(data['learnerName']),
              organizationId: text(data['organizationId']) || null,
              courseId: text(data['courseId']),
              courseTitle: text(data['courseTitle']) || 'Untitled course',
              percent: Math.max(0, Math.min(100, number(data['percent']))),
              status: data['status'] === 'completed' ? 'completed' : 'in_progress',
              lessonsDone: completed,
              lessonCount: number(data['lessonCount']),
              startedAt: date(data['startedAt']),
              completedAt: date(data['completedAt']),
              updatedAt: date(data['updatedAt']),
            };
          });
          this.progress.set(rows);
          this.markLoaded('progress');
          this.needNames(rows.filter((row) => !row.learnerName).map((row) => row.userId), rows.map((row) => row.organizationId));
        },
        (error) => this.fail('course progress', error),
      ),
    );

    this.stops.push(
      onSnapshot(
        query(collection(firestore, 'quizResults'), orderBy('createdAt', 'desc'), limit(ACTIVITY_LIMITS.results)),
        (snapshot) => {
          const rows = snapshot.docs.map((item): TestResultRow => {
            const data = item.data();
            return {
              id: item.id,
              userId: text(data['userId']),
              organizationId: text(data['organizationId']) || null,
              quizName: text(data['quizName']) || 'Test',
              score: Math.round(number(data['scorePercentage'])),
              correct: number(data['correctAnswers']),
              total: number(data['totalQuestions']),
              mode: text(data['mode']) || 'practice',
              source: text(data['source']) || 'test-center',
              completedAt: date(data['completedAt']) ?? date(data['createdAt']),
            };
          });
          this.results.set(rows);
          this.markLoaded('results');
          this.needNames(rows.map((row) => row.userId), rows.map((row) => row.organizationId));
        },
        (error) => this.fail('test results', error),
      ),
    );

    this.stops.push(
      onSnapshot(
        query(collection(firestore, 'certificates'), orderBy('issuedAt', 'desc'), limit(ACTIVITY_LIMITS.certificates)),
        (snapshot) => {
          const rows = snapshot.docs.map((item): CertificateRow => {
            const data = item.data();
            return {
              code: item.id,
              userId: text(data['userId']),
              learnerName: text(data['learnerName']),
              organizationId: text(data['organizationId']) || null,
              courseTitle: text(data['courseTitle']) || 'Course',
              providerName: text(data['providerName']) || 'Zebron',
              score: typeof data['score'] === 'number' ? Math.round(data['score']) : null,
              revoked: data['revoked'] === true,
              issuedAt: date(data['issuedAt']),
            };
          });
          this.certificates.set(rows);
          this.markLoaded('certificates');
          this.needNames([], rows.map((row) => row.organizationId));
        },
        (error) => this.fail('certificates', error),
      ),
    );
  }

  stop(): void {
    this.stops.forEach((stop) => stop());
    this.stops = [];
  }

  /** A learner's name: from the row, else their profile, else a short id. */
  learnerName(userId: string, fromRow = ''): string {
    return fromRow || this.userNames().get(userId) || (userId ? `Learner ${userId.slice(0, 6)}` : 'Unknown learner');
  }

  /** "Zebron" for Zebron's own courses and tests. */
  organizationName(organizationId: string | null): string {
    if (!organizationId) return 'Zebron';
    return this.organizationNames().get(organizationId) || 'Organization';
  }

  private markLoaded(key: 'progress' | 'results' | 'certificates'): void {
    this.loaded.update((state) => ({ ...state, [key]: true }));
    this.updatedAt.set(new Date());
    this.error.set(null);
  }

  private fail(what: string, error: unknown): void {
    console.error(`[Learning activity] ${what}`, error);
    const message = error instanceof Error ? error.message : String(error);
    this.error.set(`Couldn't load ${what}: ${message}`);
  }

  /** Reads names not seen yet (one document each, once per session). */
  private needNames(userIds: string[], organizationIds: (string | null)[]): void {
    const users = [...new Set(userIds.filter(Boolean))].filter(
      (id) => !this.userNames().has(id) && !this.pendingUsers.has(id),
    );
    const organizations = [...new Set(organizationIds.filter((id): id is string => !!id))].filter(
      (id) => !this.organizationNames().has(id) && !this.pendingOrganizations.has(id),
    );

    for (const id of users) {
      this.pendingUsers.add(id);
      void getDoc(doc(firestore, 'users', id))
        .then((snapshot) => {
          const data = snapshot.data() ?? {};
          const name =
            text(data['displayName']) ||
            [text(data['firstName']), text(data['lastName'])].filter(Boolean).join(' ') ||
            text(data['email']);
          if (name) {
            this.userNames.update((map) => new Map(map).set(id, name));
          }
        })
        .catch(() => undefined);
    }

    for (const id of organizations) {
      this.pendingOrganizations.add(id);
      void getDoc(doc(firestore, 'organizations', id))
        .then((snapshot) => {
          const name = text(snapshot.data()?.['name']);
          if (name) {
            this.organizationNames.update((map) => new Map(map).set(id, name));
          }
        })
        .catch(() => undefined);
    }
  }
}
