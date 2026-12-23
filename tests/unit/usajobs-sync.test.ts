import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  jobs: new Map<string, Record<string, unknown>>(),
  state: null as Record<string, unknown> | null,
  events: [] as string[],
  largestBatch: 0,
}));

process.env['USAJOBS_API_KEY'] = 'test';
process.env['USAJOBS_USER_AGENT'] = 'test';
vi.mock('../../functions/src/platform-admin-authorization', () => ({ requirePlatformAdministrator: async () => undefined }));
vi.mock('../../functions/node_modules/firebase-admin/lib/esm/firestore/index.js', () => {
  class Timestamp {
    constructor(private readonly ms: number) {}
    static now = () => new Timestamp(Date.now());
    static fromMillis = (ms: number) => new Timestamp(ms);
    toMillis = () => this.ms;
    toDate = () => new Date(this.ms);
  }
  const ref = (id: string) => ({ id });
  const activeImports = {
    where: (): unknown => activeImports,
    select: (): unknown => activeImports,
    get: async () => ({
      docs: [...db.jobs]
        .filter(([, job]) => job['status'] === 'active')
        .map(([id, job]) => ({ id, ref: ref(id), data: () => job })),
    }),
  };
  const firestore = {
    collection: (name: string) =>
      name === 'jobs'
        ? { doc: ref, ...activeImports }
        : {
            doc: () => ({
              get: async () => ({ exists: db.state !== null, data: () => db.state }),
              set: async (value: Record<string, unknown>) => void (db.state = value),
            }),
          },
    getAll: async (...args: { id?: string }[]) =>
      args.filter((arg) => arg.id).map((arg) => ({ exists: db.jobs.has(arg.id!), data: () => db.jobs.get(arg.id!) })),
    batch: () => {
      const writes: [string, Record<string, unknown>][] = [];
      const add = (target: { id: string }, value: Record<string, unknown>) => void writes.push([target.id, value]);
      return {
        set: add,
        update: add,
        commit: async () => {
          db.events.push('save');
          db.largestBatch = Math.max(db.largestBatch, writes.length);
          for (const [id, value] of writes) db.jobs.set(id, { ...db.jobs.get(id), ...value });
        },
      };
    },
  };
  return { getFirestore: () => firestore, Timestamp, FieldValue: { serverTimestamp: () => 'now' } };
});

import { runUsajobsSync, syncUsajobsJobs, triggerUsajobsSync } from '../../functions/src/job-aggregation/usajobs';

const listing = (id: string, series: string, title = 'Specialist') => ({
  MatchedObjectId: id,
  MatchedObjectDescriptor: {
    PositionTitle: title,
    PositionURI: `https://www.usajobs.gov/job/${id}`,
    OrganizationName: 'Agency',
    JobCategory: [{ Code: series, Name: 'Series' }],
    JobGrade: [{ Code: 'GS' }],
    UserArea: { Details: { LowGrade: '09', HighGrade: '11' } },
  },
});

/** What USAJOBS holds for each search, by the first series the search asks for. */
let available: Record<string, ReturnType<typeof listing>[]>;

beforeEach(() => {
  db.jobs.clear();
  db.state = null;
  db.events = [];
  db.largestBatch = 0;
  available = {};
  vi.stubGlobal('fetch', async (address: string) => {
    const query = new URL(address).searchParams;
    db.events.push('read');
    const all = available[query.get('JobCategoryCode')!.split(';')[0]] ?? [];
    const size = Number(query.get('ResultsPerPage'));
    const start = (Number(query.get('Page')) - 1) * size;
    return {
      ok: true,
      json: async () => ({
        SearchResult: { SearchResultCountAll: all.length, SearchResultItems: all.slice(start, start + size) },
      }),
    };
  });
});

describe('USAJOBS sync', () => {
  it('imports the newest 500 of a field, saving each page of 100 before reading the next', async () => {
    available['2210'] = Array.from({ length: 730 }, (_, index) => listing(`it-${index}`, '2210'));
    const result = await runUsajobsSync(null);
    expect(result).toMatchObject({ imported: 500, updated: 0, returned: 500, totalAvailable: 730 });
    expect(db.jobs.size).toBe(500);
    expect(db.largestBatch).toBe(100);
    expect(db.events.slice(0, 10)).toEqual(Array(5).fill(['read', 'save']).flat());
    expect(db.state).toMatchObject({ initialized: true, lastImportedCount: 500, lastResultCount: 500 });
  });

  it('keeps a listing found by two searches once, and updates it next time', async () => {
    const shared = listing('shared', '2210');
    available['2210'] = [shared];
    available['0180'] = [shared, listing('nurse', '0610')];
    expect(await runUsajobsSync(null)).toMatchObject({ imported: 2, returned: 2 });
    expect(await runUsajobsSync('admin')).toMatchObject({ imported: 0, updated: 2 });
  });

  it('leaves out executive jobs and closes their earlier copy', async () => {
    db.jobs.set('external_usajobs_boss', { status: 'active', title: 'Director', sectors: ['it'] });
    available['2210'] = [listing('boss', '2210', 'Director of IT'), listing('ok', '2210')];
    expect(await runUsajobsSync(null)).toMatchObject({ imported: 1, skippedExecutive: 1, closedExecutive: 1 });
    expect(db.jobs.get('external_usajobs_boss')).toMatchObject({ status: 'closed', closedReason: 'level' });
  });

  it('runs with 512 MiB, on schedule and by hand', () => {
    expect(syncUsajobsJobs.__endpoint).toMatchObject({ availableMemoryMb: 512 });
    expect(triggerUsajobsSync.__endpoint).toMatchObject({ availableMemoryMb: 512 });
  });
});
