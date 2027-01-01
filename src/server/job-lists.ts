import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import type express from 'express';

import { ZEBRON_COUNTRIES, isCountryCode, jobCountryCode } from '../app/core/country/country';

/**
 * The job board's list, one per country: the board shows only the jobs in
 * the visitor's country, so a phone in Cameroon no longer downloads the
 * thousands of jobs in the United States.
 *
 *   GET /api/jobs/list/US       what the board shows, without the descriptions
 *   GET /api/jobs/excerpts/US   { id: start of the description }, asked for
 *                               only when a visitor searches by keyword
 *
 * Made from the list server.ts keeps (/api/jobs/open, which installed apps of
 * an older version still ask for), again only when that list changed.
 * Client: FirestoreJobRepository.getActiveJobs and getJobExcerpts.
 */
export const JOB_LIST_PATHS = { list: '/api/jobs/list', excerpts: '/api/jobs/excerpts' } as const;

type Kind = keyof typeof JOB_LIST_PATHS;
type Data = Record<string, unknown>;
interface Answer { json: string; br: Buffer; gzip: Buffer }

const toGzip = promisify(gzip);
const toBrotli = promisify(brotliCompress);

/** Nothing to say: left out of the list (the board treats a missing field the same). */
const empty = (value: unknown): boolean => value === undefined || value === null || value === '' || value === false || (Array.isArray(value) && !value.length);

/** The texts of both answers for one country, from the jobs of /api/jobs/open. */
export function jobListsOf(jobs: readonly Data[], country: string): Record<Kind, string> {
  const here = jobs.filter((job) => jobCountryCode(job['location'] as Parameters<typeof jobCountryCode>[0]) === country);
  return {
    list: JSON.stringify({
      country,
      jobs: here.map((job) => Object.fromEntries(Object.entries(job).filter(([key, value]) => key !== 'description' && (key === 'title' || !empty(value))))),
    }),
    excerpts: JSON.stringify({ country, excerpts: Object.fromEntries(here.filter((job) => job['description']).map((job) => [job['id'], job['description']])) }),
  };
}

/** Both addresses; the returned function gives the list's text to pages drawn by the server. */
export function registerJobLists(app: express.Express, openJobs: () => Promise<{ json: string }>): (country: string) => Promise<string> {
  let made: { from: string; answers: Map<string, Promise<Answer>>; texts: Map<string, Record<Kind, string>> } | null = null;

  const current = async () => {
    const { json } = await openJobs();
    if (made?.from !== json) {
      const { jobs } = JSON.parse(json) as { jobs: Data[] };
      made = { from: json, answers: new Map(), texts: new Map(ZEBRON_COUNTRIES.map(({ code }) => [code, jobListsOf(jobs, code)])) };
    }
    return made;
  };

  const answer = async (kind: Kind, country: string): Promise<Answer> => {
    const { answers, texts } = await current();
    const key = `${kind} ${country}`;
    let ready = answers.get(key);
    if (!ready) {
      const json = texts.get(country)![kind];
      ready = Promise.all([toBrotli(json, { params: { [constants.BROTLI_PARAM_QUALITY]: 6 } }), toGzip(json)]).then(([br, gz]) => ({ json, br, gzip: gz }));
      answers.set(key, ready);
      ready.catch(() => answers.delete(key));
    }
    return ready;
  };

  for (const kind of ['list', 'excerpts'] as const) {
    app.get(`${JOB_LIST_PATHS[kind]}/:country`, async (req, res) => {
      const country = req.params['country'];
      if (!isCountryCode(country)) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      try {
        const copy = await answer(kind, country);
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=600');
        res.setHeader('Vary', 'Accept-Encoding');
        const accepted = (['br', 'gzip'] as const).find((name) => req.acceptsEncodings(name));
        if (accepted) res.setHeader('Content-Encoding', accepted);
        res.send(accepted ? copy[accepted] : copy.json);
      } catch (error: unknown) {
        console.error('Failed to list open jobs:', error instanceof Error ? error.message : String(error));
        res.setHeader('Cache-Control', 'no-store');
        res.status(503).json({ error: 'Open jobs are not available right now.' });
      }
    });
  }

  return async (country) => (await current()).texts.get(country)?.list ?? JSON.stringify({ country, jobs: [] });
}
