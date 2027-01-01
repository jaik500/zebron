import { readFileSync } from 'node:fs';
import type { Firestore } from 'firebase-admin/firestore';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BRAND_MARKS } from '../../src/app/core/config/brand-marks';
import { cameroonFeed, cameroonPosts, nextStarts, readHomeFeed, registerHomeFeed } from '../../src/server/home-feed';

type Row = Record<string, unknown>;
const document = (id: string, data: Row | undefined) => ({ id, data: () => data, get: (field: string) => data?.[field] });
/** Just enough of Firestore for the home page; `broken`: a collection that cannot be read. */
const store = (data: Record<string, Record<string, Row>>, broken = '') => {
  const query = (name: string, rows: [string, Row][]): Record<string, unknown> => {
    const fail = name === broken;
    return {
      where: (field: string, _is: string, value: unknown) => query(name, rows.filter(([, row]) => row[field] === value)),
      orderBy: (field: string) => query(name, [...rows].sort((a, b) => Number(time(b[1][field])) - Number(time(a[1][field])))),
      limit: (max: number) => query(name, rows.slice(0, max)),
      select: () => query(name, rows),
      count: () => ({ get: async () => (fail ? Promise.reject(new Error('down')) : { data: () => ({ count: rows.length }) }) }),
      get: async () => (fail ? Promise.reject(new Error('down')) : { size: rows.length, docs: rows.map(([id, row]) => document(id, row)) }),
    };
  };
  const time = (value: unknown) => (value as { toMillis: () => number } | undefined)?.toMillis() ?? 0;
  return {
    collection: (name: string) => query(name, Object.entries(data[name] ?? {})),
    doc: (path: string) => path,
    getAll: async (...refs: unknown[]) => refs.filter((ref): ref is string => typeof ref === 'string').map((path) => document(path.split('/')[1], data[path.split('/')[0]]?.[path.split('/')[1]])),
  } as unknown as Firestore;
};
const at = (ms: number) => ({ toMillis: () => ms });
const data = {
  resources: {
    a: { status: 'published', name: 'Food bank', slug: 'food-bank', createdAt: at(1), cost: { free: true }, email: 'private@example.org' },
    b: { status: 'published', name: 'Camp', slug: 'camp', createdAt: at(2), online: true, country: 'CM' },
    c: { status: 'draft', name: 'Hidden', slug: 'hidden', createdAt: at(3) },
  },
  jobs: {
    j: { status: 'active', title: 'Cook', organizationName: 'Inn', location: { city: 'Douala', country: 'Cameroon' }, workArrangement: 'remote', createdAt: at(1), applyEmail: 'x@example.org' },
    k: { status: 'closed', title: 'Old', createdAt: at(2) },
  },
  bootcamps: {
    b: { programs: [{ title: 'Coding', starts: [{ date: '2027-02-01' }, { date: '2026-01-01' }] }, { title: 'No dates' }] },
    c: { programs: [{ title: 'Secret', starts: [{ date: '2027-01-15' }] }] },
  },
};
const now = new Date('2027-01-10T12:00:00Z');

describe('home page lists (GET /api/home)', () => {
  afterEach(() => void vi.restoreAllMocks());

  it('sends the numbers and the newest lines', async () => {
    const feed = await readHomeFeed(store(data), now);
    expect(feed.counts).toEqual({ resources: 2, jobs: 1, bootcamps: 2 });
    expect(feed.resources).toEqual([
      { id: 'b', slug: 'camp', name: 'Camp', addedAt: 2, free: false, online: true, country: 'CM' },
      { id: 'a', slug: 'food-bank', name: 'Food bank', addedAt: 1, free: true, online: false, country: 'US' },
    ]);
    expect(feed.jobs).toEqual([{ id: 'j', title: 'Cook', organization: 'Inn', place: 'Douala', remote: true, country: 'CM' }]);
  });

  it('shows only classes of a published listing, and nothing private', async () => {
    const feed = await readHomeFeed(store(data), now);
    expect(feed.classes).toEqual([{ resourceId: 'b', slug: 'camp', program: 'Coding', school: 'Camp', date: '2027-02-01' }]);
    expect(JSON.stringify(feed)).not.toMatch(/example\.org|Hidden|Secret|Old/);
  });

  it('keeps the other parts when one cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const missing = vi.fn();
    const feed = await readHomeFeed(store(data, 'jobs'), now, missing);
    // The list and its number.
    expect(missing).toHaveBeenCalledTimes(2);
    expect(feed.jobs).toEqual([]);
    expect(feed.counts).toEqual({ resources: 2, jobs: 0, bootcamps: 2 });
    expect(feed.resources).toHaveLength(2);
  });

  it('never keeps an answer with gaps: the next visitor gets the right numbers', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let firestore = store(data, 'jobs');
    let answer!: (req: unknown, res: unknown) => Promise<void>;
    const app = { get: (_path: string, handler: typeof answer) => (answer = handler) };
    registerHomeFeed(app as never, { collection: (name: string) => firestore.collection(name), doc: (path: string) => firestore.doc(path), getAll: (...refs: never[]) => (firestore.getAll as (...all: never[]) => unknown)(...refs) } as unknown as Firestore);
    const visit = async () => {
      const headers: Record<string, string> = {};
      let body = '';
      await answer({ get: () => '' }, { setHeader: (name: string, value: string) => (headers[name] = value), send: (text: string) => (body = text) });
      return { jobs: JSON.parse(body).counts.jobs, cache: headers['Cache-Control'] };
    };
    expect(await visit()).toEqual({ jobs: 0, cache: 'no-store' });
    firestore = store(data);
    expect(await visit()).toMatchObject({ jobs: 1, cache: expect.stringContaining('max-age=300') });
  });

  it('sorts the starting dates and survives odd data', () => {
    expect(nextStarts([{ id: 'x', programs: null }, { id: 'y', programs: [null, { title: 'B', starts: [{ date: '2027-03-01' }, {}, null, { date: '2027-01-10' }] }] }], '2027-01-10').map((start) => start.date)).toEqual(['2027-01-10', '2027-03-01']);
  });
});

describe('numbers of the Cameroon page (GET /api/home/cameroon)', () => {
  const jobs = JSON.stringify({ jobs: [
    { organizationName: 'Inn', location: { country: 'Cameroon' } },
    { organizationName: 'Shop', organizationId: 'org1', location: { country: 'Cameroon' } },
    { organizationName: ' Shop ', location: { country: 'Cameroon' } },
    { organizationName: 'Elsewhere', location: { country: 'United States' } },
  ] });
  const directory = JSON.stringify({ locations: [{ id: 'p', country: 'Cameroon' }], resources: [{ id: '1', country: 'CM' }, { id: '2', locationId: 'p' }, { id: '3' }] });
  it('counts what is in Cameroon, most jobs first', () => {
    expect(cameroonFeed(jobs, directory)).toEqual({ jobs: 3, resources: 2, employers: [{ name: 'Shop', count: 2, organizationId: 'org1' }, { name: 'Inn', count: 1 }], posts: { en: [], fr: [] } });
  });
  it('says what it does not know', () => {
    expect(cameroonFeed(null, directory)).toEqual({ jobs: null, resources: 2, employers: [], posts: { en: [], fr: [] } });
  });
  it('names three articles in the reader\'s language, those for Cameroon first', () => {
    const post = (id: string, language: string, countries: string[] = [], translationOf: string | null = null) => ({ id, title: id, language, countries, translationOf, pinned: false });
    const posts = [post('us', 'en', ['US']), post('all', 'en'), post('tous', 'fr', [], 'all'), post('cm', 'en', ['CM']), post('cm-fr', 'fr', ['CM'], 'cm'), post('x', 'en'), post('y', 'en')];
    expect(cameroonPosts(posts, 'fr').map((item) => [item.id, item.forCameroon])).toEqual([['cm-fr', true], ['tous', false], ['x', false]]);
    expect(cameroonPosts(posts, 'en').map((item) => item.id)).toEqual(['cm', 'all', 'x']);
  });
  it('spares the phone the whole lists', () => {
    expect(readFileSync('src/app/features/cameroon/cameroon-home.component.ts', 'utf8')).not.toMatch(/getActiveJobs|getPublishedResources|getAllLocations|listPublished/);
  });
});

describe('home page on a slow phone', () => {
  const page = readFileSync('src/app/features/home/pages/home/home.component.ts', 'utf8');
  it('reads the lists from the server, not from the database', () => {
    expect(page).not.toMatch(/getDocs|getCountFromServer|collection\(/);
  });
  it('has no endless movement below large screens', () => {
    const phones = /@media \(max-width: 1023\.98px\) \{([\s\S]*?\n {6}\})/.exec(page)?.[1] ?? '';
    const endless = [...page.matchAll(/\.(home-[\w-]+) \{[^}]*infinite/g)].map((match) => match[1]);
    expect(endless.length).toBeGreaterThan(5);
    // Only on large screens anyway (the orbit), or only under the mouse (the heart).
    for (const name of endless.filter((item) => !/orbit|heart/.test(item))) expect(phones, name).toContain(`.${name}`);
    for (const ping of page.match(/class="[^"]*animate-ping[^"]*"/g) ?? []) expect(ping).toContain('max-lg:animate-none');
  });
  it('shows the moving pictures on the e standing still', () => {
    for (const mark of BRAND_MARKS) {
      if (!mark.image || !/animat/.test(readFileSync(`public${mark.image}`, 'utf8'))) continue;
      expect(mark.stillImage, mark.key).toBeTruthy();
      expect(readFileSync(`public${mark.stillImage}`, 'utf8')).not.toMatch(/animat/);
    }
  });
  it('waits with the reviews and the sponsored clip until they are near', () => {
    expect(page).toMatch(/@defer \(on viewport\(reviewsPlace\)[^{]*\{\s*<app-home-reviews \/>/);
    expect(page).toContain('sponsorNear() ? ad.poster : null');
  });
});
