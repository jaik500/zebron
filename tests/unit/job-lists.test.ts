import express from 'express';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';

import { jobListsOf, registerJobLists } from '../../src/server/job-lists';

const jobs = [
  { id: 'us', title: 'Nurse', organizationName: 'Clinic', description: 'Night shifts', location: { country: 'United States' }, skills: [], tags: ['care'], featured: false, postedAt: 5, expiresAt: null },
  { id: 'cm', title: 'Comptable', organizationName: '', description: 'Gestion', location: { country: 'Cameroun' }, skills: ['Sage'], tags: [], featured: true, postedAt: 6, expiresAt: 9 },
  { id: 'none', title: 'Remote tester', description: '', skills: [], tags: [] },
];

const servers: { close: () => void }[] = [];
afterEach(() => servers.splice(0).forEach((server) => server.close()));

const serve = async (read: () => Promise<{ json: string }>) => {
  const app = express();
  const text = registerJobLists(app, read);
  const server = app.listen(0);
  servers.push(server);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { text, get: (path: string, encoding = 'br') => fetch(base + path, { headers: { 'accept-encoding': encoding } }) };
};

describe('the job board list, one per country', () => {
  it('holds only that country, without descriptions or empty fields', () => {
    expect(JSON.parse(jobListsOf(jobs, 'CM').list).jobs).toEqual([{ id: 'cm', title: 'Comptable', location: { country: 'Cameroun' }, skills: ['Sage'], featured: true, postedAt: 6, expiresAt: 9 }]);
    // A job without a country is shown in the United States, as on the board.
    expect(JSON.parse(jobListsOf(jobs, 'US').list).jobs.map((job: { id: string }) => job.id)).toEqual(['us', 'none']);
  });

  it('keeps the descriptions apart, for keyword search', () => {
    expect(JSON.parse(jobListsOf(jobs, 'US').excerpts).excerpts).toEqual({ us: 'Night shifts' });
  });

  it('answers compressed, and refuses an unknown country', async () => {
    const { get, text } = await serve(async () => ({ json: JSON.stringify({ jobs }) }));
    for (const encoding of ['br', 'gzip', 'identity']) {
      const answer = await get('/api/jobs/list/CM', encoding);
      expect(answer.headers.get('content-encoding')).toBe(encoding === 'identity' ? null : encoding);
      expect((await answer.json()).jobs).toHaveLength(1);
    }
    expect((await get('/api/jobs/excerpts/CM').then((answer) => answer.json())).excerpts).toEqual({ cm: 'Gestion' });
    expect((await get('/api/jobs/list/FR')).status).toBe(404);
    expect(JSON.parse(await text('CM')).jobs).toHaveLength(1);
  });

  it('follows the newest list, and keeps nothing when it cannot be read', async () => {
    let now: string | null = JSON.stringify({ jobs });
    const { get } = await serve(async () => {
      if (!now) throw new Error('down');
      return { json: now };
    });
    expect((await (await get('/api/jobs/list/US')).json()).jobs).toHaveLength(2);
    now = JSON.stringify({ jobs: [] });
    expect((await (await get('/api/jobs/list/US')).json()).jobs).toHaveLength(0);
    now = null;
    const down = await get('/api/jobs/list/US');
    expect(down.status).toBe(503);
    expect(down.headers.get('cache-control')).toBe('no-store');
  });
});
