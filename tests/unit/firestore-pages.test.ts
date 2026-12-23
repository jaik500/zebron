import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { detachedText, readInPages as readOnServer } from '../../src/server/firestore-pages';
import { readInPages as readInFunctions } from '../../functions/src/firestore-pages';

/** A query over `total` documents that records the size of every page it serves. */
function fakeQuery(total: number) {
  const all = Array.from({ length: total }, (_, index) => ({ id: String(index).padStart(5, '0') }));
  const pages: number[] = [];
  const build = (limit: number, after: { id: string } | null): unknown => ({
    orderBy: () => build(limit, after),
    limit: (count: number) => build(count, after),
    startAfter: (document: { id: string }) => build(limit, document),
    get: async () => {
      const start = after ? all.findIndex((document) => document.id === after.id) + 1 : 0;
      const docs = all.slice(start, start + limit);
      pages.push(docs.length);
      return { docs };
    },
  });
  return { query: build(Infinity, null) as never, pages, all };
}

describe.each([
  ['web server', readOnServer],
  ['functions', readInFunctions],
])('readInPages (%s)', (_name, readInPages) => {
  it.each([0, 1, 299, 300, 301, 900])('reads each of %i documents once, at most 300 at a time', async (total) => {
    const { query, pages, all } = fakeQuery(total);
    const seen: string[] = [];
    expect(await readInPages(query, (document: { id: string }) => void seen.push(document.id))).toBe(total);
    expect(seen).toEqual(all.map((document) => document.id));
    expect(Math.max(...pages)).toBeLessThanOrEqual(300);
  });
});

describe('detachedText', () => {
  it('keeps the text, accents and emoji included', () => {
    expect(detachedText('Infirmière à Douala… 🩺')).toBe('Infirmière à Douala… 🩺');
  });
});

describe('the admin job list (server.ts)', () => {
  it('reads every field compactJob uses, except the description', () => {
    const server = readFileSync('src/server.ts', 'utf8').replace(/\r\n/g, '\n');
    const body = (name: string) => server.slice(server.indexOf(`function ${name}(`)).split('\n}\n')[0];
    const used = [...(body('compactJob') + body('jobExpiry')).matchAll(/data\['(\w+)'\]/g)].map((match) => match[1]);
    const list = server.slice(server.indexOf('const COMPACT_JOB_FIELDS')).split('];')[0];
    const read = [...list.matchAll(/'(\w+)'/g)].map((match) => match[1]);
    expect(read.sort()).toEqual([...new Set(used)].filter((field) => field !== 'description').sort());
  });
});
