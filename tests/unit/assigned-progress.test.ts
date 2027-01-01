import { describe, expect, it } from 'vitest';

import { CourseProgress, assignedState, courseCopies, isOffered } from '../../src/app/features/courses/course.model';

type Kept = Record<string, Partial<CourseProgress>>;
const state = (kept: Kept, exams: Record<string, boolean> = {}, lessonId: string | null = null, courseId = 'course1') =>
  assignedState(
    { organizationId: 'org1', courseId, lessonId },
    (id) => (kept[id] ? ({ status: 'in_progress', completedLessonIds: [], percent: 0, finalExam: false, ...kept[id] } as CourseProgress) : undefined),
    (id) => (id in exams ? { passed: exams[id] } : undefined),
  );
const finished = { status: 'completed', percent: 100 } as const;

describe('how an assigned course stands', () => {
  it('finds a Zebron course under its own id', () => expect(state({ course1: { percent: 40 } })).toEqual({ done: false, percent: 40 }));
  it("prefers the organization's own course", () => expect(state({ course1: finished, org1__course1: { percent: 10 } })).toEqual({ done: false, percent: 10 }));
  it('does not take another course or organization', () => expect(state({ org2__course1: finished, course2: finished })).toEqual({ done: false, percent: 0 }));
  it('counts the copy in the other language, both ways', () => {
    expect(state({ 'course1-fr': finished })).toEqual({ done: true, percent: 100 });
    expect(state({ course1: finished }, {}, null, 'course1-fr')).toEqual({ done: true, percent: 100 });
  });
  it('wants the exam of the copy that was finished', () => {
    const kept: Kept = { 'course1-fr': { ...finished, finalExam: true } };
    expect(state(kept).done).toBe(false);
    expect(state(kept, { course1: true }).done).toBe(false);
    expect(state(kept, { 'course1-fr': true }).done).toBe(true);
  });
  it('counts one lesson in either language', () => {
    expect(state({ 'course1-fr': { completedLessonIds: ['l1'] } }, {}, 'l1').done).toBe(true);
    expect(state({ 'course1-fr': { completedLessonIds: ['l1'] } }, {}, 'l2').done).toBe(false);
  });
});

describe('Zebron courses an organization offers', () => {
  it('knows the two copies', () => {
    expect(courseCopies('sales')).toEqual(['sales', 'sales-fr']);
    expect(courseCopies('sales-fr')).toEqual(['sales-fr', 'sales']);
  });
  it('offers both languages when one is ticked, and nothing else', () => {
    expect(isOffered('sales-fr', new Set(['sales']))).toBe(true);
    expect(isOffered('sales', new Set(['sales-fr']))).toBe(true);
    expect(isOffered('marketing', new Set(['sales']))).toBe(false);
  });
});
