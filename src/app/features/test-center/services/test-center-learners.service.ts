import { Injectable, inject } from '@angular/core';

import { collection, getDocs, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { from, Observable } from 'rxjs';

import { firebaseFunctions, firestore } from '../../../core/services/firebase-config';
import { TrainingGroupService } from '../../training-groups/training-group.service';

import {
  LearnerAssessmentSummary,
  LearnerCourseProgress,
  LearnerDashboard,
  TestCenterLearner,
  timestampToDate
} from '../models/test-center-learner.model';

import { TestResult } from '../models/test-result.model';

/** What the pages show about a person. */
interface LearnerPerson {
  userId: string;
  name: string;
  email: string;
  photoURL: string | null;
  role: string;
}

/** The part of getOrganizationMemberProfile used here. */
interface MemberProfile {
  userId: string;
  displayName: string | null;
  email: string | null;
  photoUrl: string | null;
  role: string;
  active: boolean;
}

/**
 * Learners of one organization and their Test Center results (managers and
 * above, firestore.rules canReviewTestCenterResults).
 *
 * User profiles are private, so names come from the Cloud Functions that
 * return an organization's members, never from the users collection.
 */
@Injectable({
  providedIn: 'root'
})
export class TestCenterLearnersService {
  private readonly trainingGroups = inject(TrainingGroupService);

  /** Active members of one organization, with a summary of their results. */
  getLearners(
    organizationId: string
  ): Observable<TestCenterLearner[]> {
    return from(this.loadLearners(organizationId));
  }

  /** One learner of the organization; null when not an active member of it. */
  getLearnerDashboard(
    organizationId: string,
    userId: string
  ): Observable<LearnerDashboard | null> {
    return from(this.loadDashboard(organizationId, userId));
  }

  private async loadLearners(
    organizationId: string
  ): Promise<TestCenterLearner[]> {
    if (!organizationId) {
      return [];
    }

    // One query for the whole organization, not one per learner.
    const [people, results] = await Promise.all([
      this.trainingGroups.loadDirectory(organizationId),
      this.getResults(organizationId)
    ]);

    const resultsByUser = new Map<string, TestResult[]>();

    for (const result of results) {
      const existing = resultsByUser.get(result.userId) ?? [];
      existing.push(result);
      resultsByUser.set(result.userId, existing);
    }

    return people
      .filter(person => person.active)
      .map(person =>
        this.createLearner(
          { ...person, photoURL: null },
          organizationId,
          resultsByUser.get(person.userId) ?? []
        )
      );
  }

  private async loadDashboard(
    organizationId: string,
    userId: string
  ): Promise<LearnerDashboard | null> {
    if (!organizationId || !userId) {
      return null;
    }

    const [person, results] = await Promise.all([
      this.getPerson(organizationId, userId),
      this.getResults(organizationId, userId)
    ]);

    if (!person) {
      return null;
    }

    const learner = this.createLearner(person, organizationId, results);

    const assessments = results
      .map(result => this.toAssessmentSummary(result))
      .sort((a, b) =>
        (b.completedAt?.getTime() ?? 0) -
        (a.completedAt?.getTime() ?? 0)
      );

    return {
      learner,
      courses: this.buildCourseProgress(results),
      assessments,
      totalAssessments: assessments.length,
      averageScore: learner.averageScore,
      completedCourses: learner.completedQuizIds.length,
      lastActivityAt: assessments[0]?.completedAt ?? null
    };
  }

  private async getPerson(
    organizationId: string,
    userId: string
  ): Promise<LearnerPerson | null> {
    const callable = httpsCallable<
      { organizationId: string; userId: string },
      MemberProfile
    >(firebaseFunctions, 'getOrganizationMemberProfile');

    try {
      const { data } = await callable({ organizationId, userId });

      return data.active
        ? {
            userId: data.userId,
            name: data.displayName || data.email || 'Unnamed member',
            email: data.email ?? '',
            photoURL: data.photoUrl,
            role: data.role
          }
        : null;
    } catch (error: unknown) {
      if ((error as { code?: string }).code === 'functions/not-found') {
        return null;
      }

      throw error;
    }
  }

  /** Results recorded in this organization: everyone's, or one person's. */
  private async getResults(
    organizationId: string,
    userId?: string
  ): Promise<TestResult[]> {
    const snapshot = await getDocs(
      query(
        collection(firestore, 'quizResults'),
        where('organizationId', '==', organizationId),
        ...(userId ? [where('userId', '==', userId)] : [])
      )
    );

    return snapshot.docs.map(
      result => ({ ...result.data(), id: result.id }) as TestResult
    );
  }

  private createLearner(
    person: LearnerPerson,
    organizationId: string,
    results: TestResult[]
  ): TestCenterLearner {
    const scores = results
      .map(result => result.scorePercentage)
      .filter(score => Number.isFinite(score));

    const latestResult = [...results].sort(
      (a, b) =>
        (timestampToDate(b.completedAt)?.getTime() ?? 0) -
        (timestampToDate(a.completedAt)?.getTime() ?? 0)
    )[0];

    return {
      id: person.userId,
      userId: person.userId,
      organizationId,
      name: person.name,
      email: person.email,
      photoURL: person.photoURL,
      role: person.role,
      active: true,

      // Membership and results alone do not establish course enrollment.
      enrolledQuizIds: [],
      enrolledCourseNames: [],
      completedQuizIds: [],

      assessmentCount: results.length,

      averageScore: scores.length
        ? Math.round(
            scores.reduce((sum, score) => sum + score, 0) /
            scores.length
          )
        : null,

      latestScore:
        latestResult?.scorePercentage ?? null,

      lastAssessmentAt: latestResult
        ? timestampToDate(latestResult.completedAt)
        : null,

      status: results.length ? 'active' : 'not-started'
    };
  }

  private toAssessmentSummary(
    result: TestResult
  ): LearnerAssessmentSummary {
    return {
      id: result.id,
      attemptId: result.attemptId,
      quizId: result.quizId,
      quizName: result.quizName,
      scorePercentage: result.scorePercentage,
      correctAnswers: result.correctAnswers,
      incorrectAnswers: result.incorrectAnswers,
      unansweredQuestions: result.unansweredQuestions,
      totalQuestions: result.totalQuestions,
      completedAt: timestampToDate(result.completedAt),
      mode: result.mode
    };
  }

  private buildCourseProgress(
    results: TestResult[]
  ): LearnerCourseProgress[] {
    const grouped = new Map<string, TestResult[]>();

    for (const result of results) {
      const existing = grouped.get(result.quizId) ?? [];

      existing.push(result);

      grouped.set(result.quizId, existing);
    }

    return Array.from(grouped.entries()).map(
      ([quizId, courseResults]) => {
        const sorted = [...courseResults].sort(
          (a, b) =>
            (timestampToDate(b.completedAt)?.getTime() ?? 0) -
            (timestampToDate(a.completedAt)?.getTime() ?? 0)
        );

        const scores = courseResults.map(
          result => result.scorePercentage
        );

        const averageScore = scores.length
          ? Math.round(
              scores.reduce((sum, score) => sum + score, 0) /
              scores.length
            )
          : null;

        return {
          quizId,
          quizName: sorted[0].quizName,
          status: 'in-progress',
          assessmentCount: courseResults.length,
          averageScore,
          latestScore: sorted[0].scorePercentage,
          lastActivityAt:
            timestampToDate(sorted[0].completedAt)
        };
      }
    );
  }
}
