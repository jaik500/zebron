import { describe, expect, it } from 'vitest';

import { assignedProgressId } from '../../src/app/features/courses/course.model';

const id = (...kept: string[]) => assignedProgressId('org1', 'course1', (key) => kept.includes(key));

describe('where the progress of an assigned course is kept', () => {
  it('finds a Zebron course under its own id', () => expect(id('course1')).toBe('course1'));
  it("prefers the organization's own course", () => expect(id('course1', 'org1__course1')).toBe('org1__course1'));
  it('does not take another course or organization', () => expect(id('org2__course1', 'course2')).toBe('org1__course1'));
});
