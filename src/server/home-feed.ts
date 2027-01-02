import { gzipSync } from 'node:zlib';
import type express from 'express';
import type { Firestore, Timestamp } from 'firebase-admin/firestore';

import { jobCountryCode, resourceCountry } from '../app/core/country/country';
import { inReaderLanguage, orderForFrontDoor } from '../app/features/blog/blog.model';
import { CAMEROON_FEED_URL, CameroonFeed, HOME_FEED_URL, HomeFeed } from '../app/features/home/home-feed';

const KEEP_MS = 5 * 60_000;
/** The newest resources and jobs sent: enough to put the visitor's country first. */
const NEWEST = 12;
/** More classes than the page shows: the visitor's own day may be later than the server's. */
const CLASSES = 8;
/** Employers and articles named on /cm. */
const EMPLOYERS = 8;
const POSTS = 3;
/** Newest public posts looked at, as in the blog itself (BlogService FEED_LIMIT). */
const POSTS_READ = 200;
/** Bootcamp listings looked up at most. */
const LISTINGS = 40;

type Data = Record<string, unknown>;
type Start = { resourceId: string; program: string; date: string };
const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const list = (value: unknown): Data[] => (Array.isArray(value) ? value.filter((item): item is Data => !!item && typeof item === 'object') : []);

/** The next starting dates of every bootcamp, soonest first. */
export function nextStarts(bootcamps: readonly { id: string; programs: unknown }[], today: string): Start[] {
  const starts: Start[] = [];
  for (const bootcamp of bootcamps) {
    for (const program of list(bootcamp.programs)) {
      for (const start of list(program['starts'])) {
        const date = text(start['date']);
        if (date >= today) starts.push({ resourceId: bootcamp.id, program: text(program['title']), date });
      }
    }
  }
  return starts.sort((a, b) => a.date.localeCompare(b.date));
}

async function readClasses(firestore: Firestore, now: Date): Promise<{ count: number; rows: HomeFeed['classes'] }> {
  const bootcamps = await firestore.collection('bootcamps').select('programs').get();
  // The day before in world time: still today for a visitor further west.
  const from = new Date(now.getTime() - 24 * 3_600_000).toISOString().slice(0, 10);
  const starts = nextStarts(bootcamps.docs.map((item) => ({ id: item.id, programs: item.get('programs') })), from);
  const ids = [...new Set(starts.map((start) => start.resourceId))].slice(0, LISTINGS);
  const shown = new Map<string, { slug: string; name: string }>();
  if (ids.length) {
    const listings = await firestore.getAll(...ids.map((id) => firestore.doc(`resources/${id}`)), { fieldMask: ['status', 'slug', 'name'] });
    for (const listing of listings) {
      // Only published listings can be opened.
      if (listing.get('status') === 'published') shown.set(listing.id, { slug: text(listing.get('slug')) || listing.id, name: text(listing.get('name')) });
    }
  }
  const rows = starts.flatMap((start) => {
    const listing = shown.get(start.resourceId);
    return listing ? [{ ...start, slug: listing.slug, school: listing.name }] : [];
  });
  return { count: bootcamps.size, rows: rows.slice(0, CLASSES) };
}

/**
 * Only what every visitor may read anyway: published resources, active jobs,
 * bootcamp dates. `missing` is called for each part that could not be read.
 */
export async function readHomeFeed(firestore: Firestore, now = new Date(), missing: () => void = () => undefined): Promise<HomeFeed> {
  const published = firestore.collection('resources').where('status', '==', 'published');
  const active = firestore.collection('jobs').where('status', '==', 'active');
  // One part that fails never hides the others.
  const or = <T>(promise: Promise<T>, fallback: T, part: string): Promise<T> =>
    promise.catch((error: unknown) => {
      console.error(`Home page: ${part} not read:`, error instanceof Error ? error.message : String(error));
      missing();
      return fallback;
    });

  const [resources, jobs, classes, resourceCount, jobCount] = await Promise.all([
    or(published.orderBy('createdAt', 'desc').limit(NEWEST).select('name', 'slug', 'createdAt', 'cost', 'online', 'country').get().then((found) => found.docs), [], 'resources'),
    or(active.orderBy('createdAt', 'desc').limit(NEWEST).select('title', 'organizationName', 'location', 'workArrangement').get().then((found) => found.docs), [], 'jobs'),
    or(readClasses(firestore, now), { count: 0, rows: [] }, 'classes'),
    or(published.count().get().then((found) => found.data().count), 0, 'number of resources'),
    or(active.count().get().then((found) => found.data().count), 0, 'number of jobs'),
  ]);

  return {
    counts: { resources: resourceCount, jobs: jobCount, bootcamps: classes.count },
    resources: resources.map((item) => {
      const data = item.data();
      return {
        id: item.id,
        slug: text(data['slug']) || item.id,
        name: text(data['name']),
        addedAt: (data['createdAt'] as Timestamp | undefined)?.toMillis?.() ?? null,
        free: (data['cost'] as Data | undefined)?.['free'] === true,
        online: data['online'] === true,
        country: resourceCountry(data as { country?: string }),
      };
    }),
    jobs: jobs.map((item) => {
      const data = item.data();
      const location = (data['location'] ?? {}) as { city?: string; state?: string; country?: string };
      return {
        id: item.id,
        title: text(data['title']),
        organization: text(data['organizationName']),
        place: [location.city, location.state].filter(Boolean).join(', '),
        remote: data['workArrangement'] === 'remote',
        country: jobCountryCode(location),
      };
    }),
    classes: classes.rows,
  };
}

type Post = { id: string; title: string; language: string; translationOf: string | null; countries: string[]; pinned: boolean };

/** The newest public posts, without their text. */
async function readPosts(firestore: Firestore): Promise<Post[]> {
  const found = await firestore
    .collection('blogPosts')
    .where('section', '==', 'public')
    .where('status', '==', 'published')
    .orderBy('publishedAt', 'desc')
    .limit(POSTS_READ)
    .select('title', 'language', 'translationOf', 'countries', 'pinned')
    .get();
  return found.docs.map((item) => {
    const countries: unknown = item.get('countries');
    return {
      id: item.id,
      title: text(item.get('title')),
      language: text(item.get('language')),
      translationOf: text(item.get('translationOf')) || null,
      countries: Array.isArray(countries) ? countries.filter((country): country is string => typeof country === 'string') : [],
      pinned: item.get('pinned') === true,
    };
  });
}

/** The articles on /cm for readers of one language: those set for Cameroon first. */
export function cameroonPosts(posts: readonly Post[], language: 'en' | 'fr'): CameroonFeed['posts']['en'] {
  const readable = inReaderLanguage(posts as never[], language) as Post[];
  return orderForFrontDoor(readable, 'cm')
    .slice(0, POSTS)
    .map((post) => ({ id: post.id, title: post.title, forCameroon: post.countries.includes('CM') }));
}

/** The numbers on /cm, from the texts of /api/jobs/open and /api/directory (null: not available). */
export function cameroonFeed(openJobs: string | null, directory: string | null, posts: readonly Post[] = []): CameroonFeed {
  const feed: CameroonFeed = { jobs: null, resources: null, employers: [], posts: { en: cameroonPosts(posts, 'en'), fr: cameroonPosts(posts, 'fr') } };
  if (openJobs) {
    const jobs = list((JSON.parse(openJobs) as Data)['jobs']).filter((job) => jobCountryCode(job['location'] as { country?: string } | undefined) === 'CM');
    const employers = new Map<string, CameroonFeed['employers'][number]>();
    for (const job of jobs) {
      const name = text(job['organizationName']).trim();
      if (!name) continue;
      const employer = employers.get(name) ?? { name, count: 0 };
      employer.count++;
      const organizationId = employer.organizationId ?? text(job['organizationId']);
      if (organizationId) employer.organizationId = organizationId;
      employers.set(name, employer);
    }
    feed.jobs = jobs.length;
    feed.employers = [...employers.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, EMPLOYERS);
  }
  if (directory) {
    const lists = JSON.parse(directory) as Data;
    const places = new Map(list(lists['locations']).map((place) => [text(place['id']), place as { country?: string }]));
    feed.resources = list(lists['resources']).filter((resource) => resourceCountry(resource as { country?: string }, places.get(text(resource['locationId'])) ?? null) === 'CM').length;
  }
  return feed;
}

/** GET /api/home/cameroon. `lists`: the server's ready lists; counted again only when one of them changed. The posts are read every 5 minutes at most. */
export function registerCameroonFeed(app: express.Express, firestore: Firestore, lists: { openJobs: () => Promise<{ json: string }>; directory: () => Promise<{ json: string }> }): void {
  let made: { jobs: string | null; directory: string | null; posts: Post[] | null; json: string } | null = null;
  let kept: { posts: Post[]; at: number } | null = null;
  let reading: Promise<Post[] | null> | null = null;
  const posts = async (): Promise<Post[] | null> => {
    if (kept && Date.now() - kept.at < KEEP_MS) return kept.posts;
    reading ??= readPosts(firestore)
      .then((found) => (kept = { posts: found, at: Date.now() }).posts)
      .catch((error: unknown) => {
        console.error('Cameroon page: the blog was not read:', error instanceof Error ? error.message : String(error));
        return kept?.posts ?? null;
      })
      .finally(() => (reading = null));
    return kept ? kept.posts : reading;
  };
  const ready = (read: () => Promise<{ json: string }>): Promise<string | null> =>
    read().then(
      (payload) => payload.json,
      (error: unknown) => {
        console.error('Cameroon page: a list was not read:', error instanceof Error ? error.message : String(error));
        return null;
      },
    );

  app.get(CAMEROON_FEED_URL, async (_req, res) => {
    const [jobs, directory, articles] = await Promise.all([ready(lists.openJobs), ready(lists.directory), posts()]);
    if (!made || made.jobs !== jobs || made.directory !== directory || made.posts !== articles) {
      made = { jobs, directory, posts: articles, json: JSON.stringify(cameroonFeed(jobs, directory, articles ?? [])) };
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', jobs && directory && articles ? 'public, max-age=300, s-maxage=300, stale-while-revalidate=600' : 'no-store');
    res.send(made.json);
  });
}

/**
 * GET /api/home: read at most once every 5 minutes by each server; an older
 * copy is sent at once and replaced behind it, like /api/directory.
 */
export function registerHomeFeed(app: express.Express, firestore: Firestore): void {
  interface Copy { json: string; gzip: Buffer; at: number; complete: boolean }
  let saved: Copy | null = null;
  let loading: Promise<Copy> | null = null;

  const read = async (): Promise<Copy> => {
    let complete = true;
    const feed = await readHomeFeed(firestore, new Date(), () => (complete = false));
    // An answer with gaps never replaces a good copy, and the next visitor's request tries again.
    if (!complete && saved) return saved;
    const json = JSON.stringify(feed);
    const copy: Copy = { json, gzip: gzipSync(json), at: Date.now(), complete };
    // Nothing better to show yet: this visitor gets what was read, and nobody keeps it.
    if (complete) saved = copy;
    return copy;
  };
  const renew = (): Promise<Copy> => (loading ??= read().finally(() => (loading = null)));

  app.get(HOME_FEED_URL, async (req, res) => {
    try {
      const copy = saved ?? (await renew());
      if (Date.now() - copy.at >= KEEP_MS) {
        renew().catch((error: unknown) => console.error('Home page lists not renewed:', error instanceof Error ? error.message : String(error)));
      }
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', copy.complete ? 'public, max-age=300, s-maxage=300, stale-while-revalidate=600' : 'no-store');
      res.setHeader('Vary', 'Accept-Encoding');
      if (/\bgzip\b/.test(req.get('accept-encoding') ?? '')) {
        res.setHeader('Content-Encoding', 'gzip');
        res.send(copy.gzip);
      } else {
        res.send(copy.json);
      }
    } catch (error: unknown) {
      console.error('Home page lists not read:', error instanceof Error ? error.message : String(error));
      res.setHeader('Cache-Control', 'no-store');
      res.status(503).json({ error: 'Not available right now.' });
    }
  });
}
