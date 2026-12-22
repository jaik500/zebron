import { describe, expect, it } from 'vitest';
import { indexingChange, isListedOnZebron } from '../../functions/src/job-indexing';

const open = { title: 'Officer', status: 'active', jobOrigin: 'platform', sourceName: '' };

describe('Google job notifications', () => {
  it('announces a job when it opens and withdraws it when it closes or is deleted', () => {
    expect(indexingChange(undefined, open)).toBe('URL_UPDATED');
    expect(indexingChange({ ...open, status: 'draft' }, open)).toBe('URL_UPDATED');
    expect(indexingChange(open, { ...open, status: 'closed' })).toBe('URL_DELETED');
    expect(indexingChange(open, undefined)).toBe('URL_DELETED');
  });

  it('updates only when something shown on the page changes', () => {
    expect(indexingChange(open, { ...open, title: 'Senior officer' })).toBe('URL_UPDATED');
    expect(indexingChange(open, { ...open, featured: true })).toBeNull();
    expect(indexingChange({ ...open, status: 'draft' }, { ...open, status: 'closed' })).toBeNull();
  });

  it('skips copies of other sites\u2019 jobs', () => {
    expect(isListedOnZebron({ ...open, jobOrigin: 'external' })).toBe(false);
    expect(isListedOnZebron({ ...open, source: 'usajobs' })).toBe(false);
    expect(isListedOnZebron({ ...open, sourceName: 'USAJOBS' })).toBe(false);
    expect(indexingChange(undefined, { ...open, sourceName: 'USAJOBS' })).toBeNull();
  });
});
