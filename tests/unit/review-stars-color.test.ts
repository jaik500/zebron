import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const files = ['src/app/shared/reviews', 'src/app/features/home/reviews', 'src/app/features/admin/pages/reviews'].flatMap((folder) =>
  readdirSync(folder).filter((name) => name.endsWith('.component.ts')).map((name) => join(folder, name)),
);

describe('review stars', () => {
  // Angular Material's own icon color wins over a plain text-… class, which
  // made a 1-star review look like a 5-star one. The "!" is what colors it.
  it.each(files)('%s colors its icons with !text-…', (file) => {
    const icons = readFileSync(file, 'utf8').match(/<mat-icon[^]*?<\/mat-icon/g) ?? [];
    for (const icon of icons) expect(icon).not.toMatch(/(?<!!)\btext-(amber|slate|emerald|rose)-\d/);
  });
});
