import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { canShrink, shrinkBlogImage, shrunkSize } from '../../src/app/features/blog/blog-image';

describe('pictures of blog posts', () => {
  it('shrinks heavy still pictures only', () => {
    expect(canShrink({ type: 'image/png', size: 3_000_000 })).toBe(true);
    expect(canShrink({ type: 'image/jpeg', size: 100_000 })).toBe(false);
    for (const type of ['image/gif', 'image/svg+xml', 'video/mp4']) expect(canShrink({ type, size: 3_000_000 })).toBe(false);
  });
  it('keeps the shape and never enlarges', () => {
    expect(shrunkSize(3200, 1600)).toEqual({ width: 1600, height: 800 });
    expect(shrunkSize(1000, 2000)).toEqual({ width: 800, height: 1600 });
    expect(shrunkSize(640, 480)).toEqual({ width: 640, height: 480 });
  });
  it('sends the picture as it is when it cannot be shrunk', async () => {
    const file = new File([new Uint8Array(300_000)], 'broken.png', { type: 'image/png' });
    expect(await shrinkBlogImage(file)).toBe(file);
  });
  it('is used by the editor', () => {
    expect(readFileSync('src/app/features/blog/pages/blog-editor.component.ts', 'utf8')).toContain('await shrinkBlogImage(file)');
  });
});
