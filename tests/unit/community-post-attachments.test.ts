import { describe, expect, it } from 'vitest';

import {
  cleanResource,
  fitWithin,
  imageFileProblem,
  isZebronPath,
  linkHost,
  normalizeLink,
} from '../../src/app/features/community/components/post-attachments/post-attachments';

/** Community posts: photos and a shared resource. */
describe('Community post attachments', () => {
  it('accepts JPEG, PNG and WebP photos up to 15 MB', () => {
    expect(imageFileProblem({ type: 'image/jpeg', size: 1000 })).toBeNull();
    expect(imageFileProblem({ type: 'image/gif', size: 1000 })).toMatch(/JPEG/);
    expect(imageFileProblem({ type: 'image/png', size: 16 * 1024 * 1024 })).toMatch(/15 MB/);
  });

  it('shrinks photos to fit, never enlarging', () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(1000, 5000, 1600)).toEqual({ width: 320, height: 1600 });
  });

  it('cleans up web addresses: https only, public hosts, no sign-in details', () => {
    expect(normalizeLink('example.com/guide')).toBe('https://example.com/guide');
    expect(normalizeLink('http://example.com')).toBe('https://example.com/');
    expect(normalizeLink('javascript:alert(1)')).toBeNull();
    expect(normalizeLink('ftp://example.com')).toBeNull();
    expect(normalizeLink('https://localhost/x')).toBeNull();
    expect(normalizeLink('https://user:pass@example.com')).toBeNull();
    expect(linkHost('https://www.python.org/doc/')).toBe('python.org');
  });

  it('knows Zebron pages', () => {
    expect(isZebronPath('/resources/npower-maryland')).toBe(true);
    expect(isZebronPath('/courses/abc123')).toBe(true);
    expect(isZebronPath('/partner/org/org1/courses/c1')).toBe(true);
    expect(isZebronPath('//evil.example/x')).toBe(false);
    expect(isZebronPath('/admin/users')).toBe(false);
  });

  it('checks a resource before it is saved', () => {
    expect(cleanResource({ kind: 'link', title: '  Python docs ', url: 'docs.python.org/3/' })).toEqual({
      kind: 'link',
      title: 'Python docs',
      url: 'https://docs.python.org/3/',
    });
    expect(cleanResource({ kind: 'course', title: 'Intro', url: '/courses/c1', refId: 'c1', description: '' })).toEqual({
      kind: 'course',
      title: 'Intro',
      url: '/courses/c1',
      refId: 'c1',
    });
    expect(cleanResource({ kind: 'resource', title: 'X', url: 'https://example.com' })).toBeNull();
    expect(cleanResource({ kind: 'link', title: '', url: 'https://example.com' })).toBeNull();
  });
});
