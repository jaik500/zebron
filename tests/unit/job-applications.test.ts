import { describe, expect, it } from 'vitest';

import { checkApplicationInput } from '../../functions/src/job-applications-core';

const UID = 'user-1';
const folder = `jobApplications/${UID}/job-1/`;
const valid = {
  jobId: 'job-1',
  name: '  Ada Lovelace ',
  email: 'Ada@Example.com',
  phone: '+237 6 99 00 00 00',
  city: 'Douala',
  coverLetter: 'Hello',
  cv: { path: `${folder}1-cv.pdf`, name: 'cv.pdf' },
  coverLetterFile: null,
};

describe('Apply on Zebron input checks', () => {
  it('accepts a complete application and tidies it', () => {
    const result = checkApplicationInput(valid, UID);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.name).toBe('Ada Lovelace');
      expect(result.value.email).toBe('ada@example.com');
      expect(result.value.coverLetterFile).toBeNull();
    }
  });

  it('needs a name, a valid email and a CV', () => {
    expect(checkApplicationInput({ ...valid, name: 'A' }, UID).ok).toBe(false);
    expect(checkApplicationInput({ ...valid, email: 'not-an-email' }, UID).ok).toBe(false);
    expect(checkApplicationInput({ ...valid, cv: null }, UID).ok).toBe(false);
  });

  it("refuses files outside the applicant's own folder for this job", () => {
    expect(checkApplicationInput({ ...valid, cv: { path: 'jobApplications/someone-else/job-1/cv.pdf', name: 'cv.pdf' } }, UID).ok).toBe(false);
    expect(checkApplicationInput({ ...valid, cv: { path: `jobApplications/${UID}/job-2/cv.pdf`, name: 'cv.pdf' } }, UID).ok).toBe(false);
    expect(checkApplicationInput({ ...valid, cv: { path: `${folder}../x/cv.pdf`, name: 'cv.pdf' } }, UID).ok).toBe(false);
    expect(checkApplicationInput({ ...valid, coverLetterFile: valid.cv }, UID).ok).toBe(false);
  });

  it('limits the written cover letter and checks the job id', () => {
    expect(checkApplicationInput({ ...valid, coverLetter: 'x'.repeat(5001) }, UID).ok).toBe(false);
    expect(checkApplicationInput({ ...valid, jobId: 'jobs/../x' }, UID).ok).toBe(false);
  });
});
