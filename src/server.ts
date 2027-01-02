import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';

import compression from 'compression';
import express from 'express';

import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { getApps, initializeApp } from 'firebase-admin/app';

import { getAuth } from 'firebase-admin/auth';
import { QuerySnapshot, Timestamp, getFirestore } from 'firebase-admin/firestore';
import { buildAppManifest, installableApp, isSafeOrganizationId } from './app/shared/app-install/installable-apps';
import { ZEBRON_ENVIRONMENT } from './app/core/environment/environments';
import { CountryCode, IP_COUNTRY_META, ZebronRequestContext } from './app/core/country/country';
import { cameroonHome } from './server/cameroon-home';
import { countryOfIp } from './server/ip-country';
import { plainValue } from './server/plain-value';
import { PAGE_SIZE, detachedText, readInPages } from './server/firestore-pages';
import { formatMoney } from './app/core/country/money';
import { cleanVitalsRecord, VITALS_ENDPOINT } from './app/core/performance/web-vitals';
import { registerInsightsRoutes } from './server/insights-routes';
import { registerCameroonFeed, registerHomeFeed } from './server/home-feed';
import { registerJobLists } from './server/job-lists';
import { pageCache } from './server/page-cache';
import { registerPricing } from './server/pricing';
import { registerShop } from './server/shop';
import { registerSiteStatus } from './server/site-status';
import { refuseBadAddress } from './server/bad-address';
import { STORIES, shelfPath, storiesOpen, storyPath } from './app/features/stories/stories';

/**
 * Initialize Firebase Admin for server-side operations.
 *
 * Local development can explicitly opt into the Firestore Emulator by setting:
 *   ZEBRON_USE_FIRESTORE_EMULATOR=true
 *   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
 *
 * The emulator is never selected implicitly. Without the explicit flag, the
 * Admin SDK uses Application Default Credentials locally or the runtime
 * service account in Google Cloud.
 */
// The project of this build's environment (core/environment): App Hosting
// does not set GOOGLE_CLOUD_PROJECT at run time, so the build decides.
const projectId = ZEBRON_ENVIRONMENT.firebase.projectId ?? 'zebron-2b49f';

const useFirestoreEmulator = process.env['ZEBRON_USE_FIRESTORE_EMULATOR'] === 'true';

if (useFirestoreEmulator) {
  const emulatorHost = process.env['FIRESTORE_EMULATOR_HOST'];

  if (!emulatorHost) {
    throw new Error(
      'ZEBRON_USE_FIRESTORE_EMULATOR=true requires FIRESTORE_EMULATOR_HOST, ' +
        'for example 127.0.0.1:8080.',
    );
  }

  // Firebase Admin reads FIRESTORE_EMULATOR_HOST when its Firestore client is
  // initialized. Set/check it before calling getFirestore below.
  process.env['FIRESTORE_EMULATOR_HOST'] = emulatorHost;

  console.info(`[Firestore] Using emulator at ${emulatorHost} (project ${projectId}).`);
} else {
  console.info(`[Firestore] Using Google Cloud credentials (project ${projectId}).`);
}

const adminApp = getApps()[0] ?? initializeApp({ projectId });

/**
 * Server-side Firestore instance.
 *
 * Keep this server entry point independent of the browser Firebase
 * initialization module. The explicit emulator switch above avoids requiring
 * Google Cloud ADC for local sitemap testing.
 */
const adminFirestore = getFirestore(adminApp);

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();

/**
 * Security headers on every response.
 *
 * - HSTS: browsers only use HTTPS for zebron.org for a year.
 * - nosniff / frame / referrer: standard hardening.
 * - Permissions-Policy: camera and microphone only for this site
 *   (Community calls); location, USB and similar are off.
 * - COOP allows sign-in popups (Google sign-in).
 * - Content-Security-Policy is report-only for now: violations show in
 *   the browser console without blocking anything. Once the console is
 *   clean on every page, rename the header to Content-Security-Policy.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "script-src 'self' 'unsafe-inline' https://www.google.com https://www.gstatic.com https://apis.google.com https://js.stripe.com https://www.googletagmanager.com",
  // fonts.gstatic.com: the service worker keeps the fonts for offline use (fonts.googleapis.com is covered by *.googleapis.com).
  "connect-src 'self' https://fonts.gstatic.com https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://*.cloudfunctions.net https://*.run.app https://firebasestorage.googleapis.com https://www.google-analytics.com https://*.google-analytics.com https://www.google.com https://api.stripe.com",
  // Course lessons embed these players (features/courses/course.model.ts resolveMedia).
  "frame-src 'self' https://*.firebaseapp.com https://www.google.com https://www.youtube-nocookie.com https://player.vimeo.com https://www.loom.com https://drive.google.com https://docs.google.com https://*.sharepoint.com https://w.soundcloud.com https://open.spotify.com https://js.stripe.com https://checkout.stripe.com",
  "worker-src 'self' blob:",
].join('; ');

/**
 * Coding Lab workers (public/coding-lab/*.js) run learners' code. They may
 * evaluate code but reach no network (the Python worker only jsDelivr, where
 * Python and its packages come from).
 */
const CODING_LAB_WORKER_POLICY = [
  "default-src 'none'",
  "script-src 'self' 'unsafe-eval'",
  "connect-src 'none'",
].join('; ');

/**
 * The Coding Lab sandbox page (public/coding-lab/sandbox.html), loaded in an
 * opaque-origin iframe. Learners' code runs in workers it starts, which
 * inherit this policy. The page also sets the same policy itself, which
 * is enforced; this header matches it so no false reports appear.
 */
const CODING_LAB_SANDBOX_POLICY = [
  "default-src 'none'",
  "script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: data: https://cdn.jsdelivr.net",
  "worker-src blob: data:",
  "connect-src https://cdn.jsdelivr.net",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

/**
 * The Coding Lab web page preview (public/coding-lab/preview.html), loaded
 * in an opaque-origin iframe. It writes the learner's page into itself, which
 * keeps the page's own (enforced) policy; this header matches it.
 */
const CODING_LAB_PREVIEW_POLICY = [
  "default-src 'none'",
  "script-src 'unsafe-inline' 'unsafe-eval'",
  "style-src 'unsafe-inline' https:",
  "img-src data: blob: https:",
  "font-src data: https:",
  "media-src data: blob: https:",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
  "frame-src 'none'",
  "object-src 'none'",
  "worker-src 'none'",
].join('; ');

/** The Python worker also loads Pyodide (WebAssembly) and packages from jsDelivr. */
const CODING_LAB_PYTHON_POLICY = [
  "default-src 'none'",
  "script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval' https://cdn.jsdelivr.net",
  "connect-src https://cdn.jsdelivr.net",
].join('; ');

/**
 * Compress responses (Brotli or gzip, as the browser accepts): the app's code,
 * styles and pages are 3 to 4 times smaller on the wire. Responses that already
 * set Content-Encoding (/api/jobs/open) are left alone. Measured 22 December
 * 2026 (ZEB-RCN-STR-001): without it zebron.org sent 2.7 MB on a first visit.
 */
app.use(compression({ threshold: 1024 }));

app.use((_req, res, next) => {
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  // Only the live site may appear in search results (staging and others: noindex).
  if (projectId !== 'zebron-2b49f') res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(), usb=(), magnetometer=(), gyroscope=(), payment=(self)');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader(
    'Content-Security-Policy-Report-Only',
    _req.path === '/coding-lab/sandbox.html'
      ? CODING_LAB_SANDBOX_POLICY
      : _req.path === '/coding-lab/preview.html'
      ? CODING_LAB_PREVIEW_POLICY
      : _req.path === '/coding-lab/python-worker.js'
      ? CODING_LAB_PYTHON_POLICY
      : _req.path.startsWith('/coding-lab/')
        ? CODING_LAB_WORKER_POLICY
        : CONTENT_SECURITY_POLICY,
  );
  res.removeHeader('X-Powered-By');
  next();
});

app.use(refuseBadAddress);

// The booklets and drawings, like the pages, are not on this site until the stories are open.
app.use('/stories', (req, res, next) => {
  if (!storiesOpen() && /\.(pdf|svg)$/.test(req.path)) res.status(404).type('text').send('Not found');
  else next();
});

/**
 * Convert a Firestore Timestamp or Date into an ISO timestamp.
 * Return undefined for missing, invalid, or unsupported values.
 */
function toIsoString(value: unknown): string | undefined {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : value.toISOString();
  }

  if (!value || typeof value !== 'object') {
    return undefined;
  }

  const timestamp = value as {
    toDate?: () => Date;
  };

  if (typeof timestamp.toDate !== 'function') {
    return undefined;
  }

  try {
    const date = timestamp.toDate();

    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
      return undefined;
    }

    return date.toISOString();
  } catch {
    return undefined;
  }
}

/**
 * Dynamic XML sitemap.
 *
 * Only published resources are included. This endpoint runs on the trusted
 * Node.js server and uses the Firebase Admin SDK for its Firestore query.
 */
/**
 * Open job board listings (jobs/{id}) for the sitemap, so Google finds new
 * jobs quickly. Listings past their expiry are left out (the same rule as
 * jobExpiresAtMillis in src/app/core/models/job.model.ts and
 * functions/src/job-board.ts): 5 days after the application deadline, or
 * 60 days after they were posted.
 */
async function jobSitemapUrls(): Promise<string> {
  const DAY_MS = 24 * 60 * 60 * 1000;
  const millis = (value: unknown): number | null => {
    const iso = toIsoString(value);
    return iso ? Date.parse(iso) : null;
  };

  try {
    // Only the dates: full job documents are about 10 KB each.
    const snapshot = await adminFirestore
      .collection('jobs')
      .where('status', '==', 'active')
      .select('applicationDeadline', 'postedAt', 'createdAt', 'updatedAt', 'expiresAt')
      .get();
    const now = Date.now();

    return snapshot.docs
      .map((document) => {
        const data = document.data();
        const deadline = millis(data['applicationDeadline']);
        const posted = millis(data['postedAt']) ?? millis(data['createdAt']);
        const expires =
          millis(data['expiresAt']) ??
          (deadline !== null ? deadline + 5 * DAY_MS : posted !== null ? posted + 60 * DAY_MS : null);

        if (expires !== null && now >= expires) {
          return '';
        }

        const lastModified = toIsoString(data['updatedAt']) ?? toIsoString(data['createdAt']);
        return `
  <url>
    <loc>https://zebron.org/jobs/${encodeURIComponent(document.id)}</loc>${
      lastModified
        ? `
    <lastmod>${lastModified}</lastmod>`
        : ''
    }
  </url>`;
      })
      .join('');
  } catch (error: unknown) {
    // The sitemap still works without jobs.
    console.error('Failed to list jobs for the sitemap:', error instanceof Error ? error.message : String(error));
    return '';
  }
}

// ------------------------------------------------------------------
// OPEN JOBS FOR THE JOB BOARD (/api/jobs/open)
// ------------------------------------------------------------------

/**
 * The job board searches and filters every open job in the browser. Full
 * job documents average about 10 KB (most of it the description), so
 * reading them all from Firestore in the browser meant tens of megabytes
 * per visit. This endpoint sends only what the list needs, with a short
 * plain-text excerpt of the description for keyword search, gzip
 * compressed, and keeps it for 5 minutes (here and in the CDN), so
 * Firestore is read once per 5 minutes instead of once per visitor.
 * The job page itself still reads the full job (JobService.getJob).
 * Client: FirestoreJobRepository.getActiveJobs. Listings past their expiry
 * are left out with the same rule as jobSitemapUrls().
 *
 * Reading every open job takes about 3 seconds, so nobody waits for it: the
 * server reads the list when it starts, and once the copy is older than 5
 * minutes it answers with that copy and reads a new one behind the scenes
 * (stale-while-revalidate). Only the very first request of a new server can
 * wait, when it arrives before the start-up read is done.
 */
const OPEN_JOBS_CACHE_MS = 5 * 60 * 1000;
const OPEN_JOBS_EXCERPT_LENGTH = 300;

interface OpenJobsPayload {
  json: string;
  gzip: Buffer;
  createdAt: number;
}

let openJobsCache: OpenJobsPayload | null = null;
let openJobsLoading: Promise<OpenJobsPayload> | null = null;

function plainExcerpt(value: unknown, max = OPEN_JOBS_EXCERPT_LENGTH): string {
  if (typeof value !== 'string') return '';
  const text = value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > max ? detachedText(`${text.slice(0, max).trimEnd()}…`) : text;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function millis(value: unknown): number | null {
  const iso = toIsoString(value);
  return iso ? Date.parse(iso) : null;
}

/** When a job expires: expiresAt, else deadline + 5 days, else posted + 60 days (jobExpiresAt). */
function jobExpiry(data: Record<string, unknown>): number | null {
  const deadline = millis(data['applicationDeadline']);
  const posted = millis(data['postedAt']) ?? millis(data['createdAt']);
  return (
    millis(data['expiresAt']) ??
    (deadline !== null ? deadline + 5 * DAY_MS : posted !== null ? posted + 60 * DAY_MS : null)
  );
}

/** The fields compactJob reads, without the description (most of a job's size). */
const COMPACT_JOB_FIELDS = [
  'title', 'organizationId', 'organizationName', 'employmentType', 'workArrangement', 'categoryId', 'categoryName',
  'sectors', 'location', 'compensation', 'skills', 'tags', 'applicationUrl', 'sourceName', 'jobOrigin', 'applyOnZebron',
  'status', 'closedReason', 'featured', 'applicationDeadline', 'postedAt', 'expiresAt', 'createdAt', 'updatedAt',
];

/** A job with only the list fields and a short description (dates in ms). */
function compactJob(id: string, data: Record<string, unknown>) {
  return {
      id,
      title: data['title'] ?? '',
      organizationId: data['organizationId'] ?? undefined,
      organizationName: data['organizationName'] ?? '',
      description: plainExcerpt(data['description']),
      employmentType: data['employmentType'] ?? undefined,
      workArrangement: data['workArrangement'] ?? undefined,
      categoryId: data['categoryId'] ?? undefined,
      categoryName: data['categoryName'] ?? undefined,
      sectors: data['sectors'] ?? undefined,
      location: data['location'] ?? undefined,
      compensation: data['compensation'] ?? undefined,
      skills: Array.isArray(data['skills']) ? data['skills'] : [],
      tags: Array.isArray(data['tags']) ? data['tags'] : [],
      applicationUrl: data['applicationUrl'] ?? '',
      sourceName: data['sourceName'] ?? undefined,
      jobOrigin: data['jobOrigin'] ?? undefined,
      applyOnZebron: data['applyOnZebron'] === true ? true : undefined,
      status: data['status'] ?? 'draft',
      closedReason: data['closedReason'] ?? undefined,
      featured: data['featured'] === true,
      // Dates as milliseconds (the client turns them back into Timestamps).
      applicationDeadline: millis(data['applicationDeadline']),
      postedAt: millis(data['postedAt']),
      expiresAt: jobExpiry(data),
      createdAt: millis(data['createdAt']),
      updatedAt: millis(data['updatedAt']),
  };
}

async function buildOpenJobs(): Promise<OpenJobsPayload> {
  const now = Date.now();
  const jobs: ReturnType<typeof compactJob>[] = [];

  await readInPages(adminFirestore.collection('jobs').where('status', '==', 'active'), (document) => {
    const data = document.data();
    const expires = jobExpiry(data);
    if (expires !== null && now >= expires) return;
    jobs.push(compactJob(document.id, data));
  });

  const json = JSON.stringify({ generatedAt: now, count: jobs.length, jobs });
  return { json, gzip: gzipSync(json), createdAt: now };
}

/**
 * The list: the saved copy at once; when it is older than 5 minutes a new
 * one is read in the background (one read at a time). Waits only when there
 * is no copy yet.
 */
async function openJobs(): Promise<OpenJobsPayload> {
  if (openJobsCache && Date.now() - openJobsCache.createdAt < OPEN_JOBS_CACHE_MS) {
    return openJobsCache;
  }
  openJobsLoading ??= buildOpenJobs()
    .then((payload) => (openJobsCache = payload))
    .finally(() => (openJobsLoading = null));
  if (openJobsCache) {
    // Stale: answer now with the older list, which the read replaces.
    openJobsLoading.catch((error: unknown) =>
      console.error('Failed to refresh open jobs:', error instanceof Error ? error.message : String(error)),
    );
    return openJobsCache;
  }
  return openJobsLoading;
}

/**
 * Management dashboard (Admin → Management dashboard): anonymous visit
 * beacons, speed rollups and the report for platform admins
 * (src/server/insights-routes.ts). Function declarations below are hoisted.
 */
const insights = registerInsightsRoutes(app, {
  firestore: adminFirestore,
  ipCountry: (req) => requestIpCountry(req),
  isPlatformAdmin: (authorization) => isPlatformAdminRequest(authorization),
  directoryJson: () => directory().then((payload) => payload.json),
});

/**
 * Speed from real visits (WebVitalsService, sampled). Each valid record becomes
 * one structured log line (message webvitals; scripts/web-vitals-report.mjs
 * summarizes them) and is added to the day's rollup (insightsDaily, histograms
 * for the Management dashboard).
 */
app.post(VITALS_ENDPOINT, express.json({ limit: '2kb', type: ['application/json', 'text/plain'] }), (req, res) => {
  const record = cleanVitalsRecord(req.body);
  if (record) {
    console.log(JSON.stringify({ severity: 'INFO', message: 'webvitals', vitals: record }));
    insights.recordVitals(req, record);
  }
  res.setHeader('Cache-Control', 'no-store');
  res.status(204).end();
});
// Malformed or oversized records: answer 400 without logging an error.
app.use(VITALS_ENDPOINT, (_error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(400).end();
});

/**
 * The published prices (src/server/pricing.ts), and what every visitor's page
 * needs to know: maintenance mode, application switches and whether prices are
 * published (src/server/site-status.ts).
 */
const pricing = registerPricing(app, adminFirestore);
registerSiteStatus(app, adminFirestore, () => pricing.published());
/** Shops that take orders (src/server/shop.ts): staging only until the owner opens them. */
registerShop(app, (id) => getFirestore(adminApp, id), projectId !== 'zebron-2b49f');
/** The numbers and newest lines of the home page (src/server/home-feed.ts). */
registerHomeFeed(app, adminFirestore);
registerCameroonFeed(app, adminFirestore, { openJobs, directory });
/** The job board's list for one country (src/server/job-lists.ts). */
const jobList = registerJobLists(app, openJobs);

app.get('/api/jobs/open', async (req, res) => {
  try {
    const payload = await openJobs();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=600');
    res.setHeader('Vary', 'Accept-Encoding');
    if (/\bgzip\b/.test(req.get('accept-encoding') ?? '')) {
      res.setHeader('Content-Encoding', 'gzip');
      res.send(payload.gzip);
    } else {
      res.send(payload.json);
    }
  } catch (error: unknown) {
    console.error('Failed to list open jobs:', error instanceof Error ? error.message : String(error));
    res.setHeader('Cache-Control', 'no-store');
    res.status(503).json({ error: 'Open jobs are not available right now.' });
  }
});

// ------------------------------------------------------------------
// RESOURCES DIRECTORY AND BOOTCAMPS (/api/directory)
// ------------------------------------------------------------------

/**
 * /resources and /bootcamps need every published resource, the active
 * categories, the places, the resource types and the bootcamp programs:
 * about 250 documents, which each visitor used to read from Firestore
 * (3 to 4 seconds on the first visit). This endpoint reads them once per
 * 5 minutes per server instance (stale-while-revalidate, like
 * /api/jobs/open) and sends them gzip compressed. Every collection here is
 * public to read in firestore.rules (resources only when published).
 * Firestore Timestamps travel as {"__ts": millis}. Server-side rendering
 * gets the same copy through the request context (directoryJson).
 * Client: features/resources/directory.service.ts.
 */
const DIRECTORY_CACHE_MS = 5 * 60 * 1000;

let directoryCache: OpenJobsPayload | null = null;
let directoryLoading: Promise<OpenJobsPayload> | null = null;

async function buildDirectory(): Promise<OpenJobsPayload> {
  const docs = (snapshot: QuerySnapshot) =>
    snapshot.docs.map((document) => ({ id: document.id, ...(plainValue(document.data()) as object) }));
  const [resources, categories, locations, resourceTypes, bootcamps] = await Promise.all([
    adminFirestore.collection('resources').where('status', '==', 'published').orderBy('createdAt', 'desc').get(),
    adminFirestore.collection('categories').where('active', '==', true).orderBy('sortOrder').get(),
    adminFirestore.collection('locations').orderBy('city').get(),
    adminFirestore.collection('resourceTypes').orderBy('sortOrder').get(),
    adminFirestore.collection('bootcamps').get(),
  ]);
  const now = Date.now();
  const json = JSON.stringify({
    generatedAt: now,
    resources: docs(resources),
    categories: docs(categories),
    locations: docs(locations),
    resourceTypes: docs(resourceTypes),
    bootcamps: docs(bootcamps),
  });
  return { json, gzip: gzipSync(json), createdAt: now };
}

/** The directory: the saved copy at once, refreshed behind it after 5 minutes. */
async function directory(): Promise<OpenJobsPayload> {
  if (directoryCache && Date.now() - directoryCache.createdAt < DIRECTORY_CACHE_MS) {
    return directoryCache;
  }
  directoryLoading ??= buildDirectory()
    .then((payload) => (directoryCache = payload))
    .finally(() => (directoryLoading = null));
  if (directoryCache) {
    directoryLoading.catch((error: unknown) =>
      console.error('Failed to refresh the directory:', error instanceof Error ? error.message : String(error)),
    );
    return directoryCache;
  }
  return directoryLoading;
}

app.get('/api/directory', async (req, res) => {
  try {
    const payload = await directory();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=600');
    res.setHeader('Vary', 'Accept-Encoding');
    if (/\bgzip\b/.test(req.get('accept-encoding') ?? '')) {
      res.setHeader('Content-Encoding', 'gzip');
      res.send(payload.gzip);
    } else {
      res.send(payload.json);
    }
  } catch (error: unknown) {
    console.error('Failed to build the directory:', error instanceof Error ? error.message : String(error));
    res.setHeader('Cache-Control', 'no-store');
    res.status(503).json({ error: 'The directory is not available right now.' });
  }
});

// ------------------------------------------------------------------
// MARKET ITEMS (/api/market)
// ------------------------------------------------------------------

/**
 * /market (network plan 6a) filters, searches and pages every active item
 * in the browser. This endpoint reads the newest MARKET_ITEMS_MAX active
 * items once per 5 minutes per server instance (stale-while-revalidate, as
 * /api/jobs/open) and sends only what the photo grid needs: the first
 * photo, no description, dates in ms. Items past their expiry are left out
 * (expireMarketItems marks them the next night). Each item carries its
 * seller's stars, from one more read (reviewSummaries/marketSellers,
 * functions/src/reviews.ts). The item page reads the
 * full document. Client: features/market/market.service.ts.
 * Past MARKET_ITEMS_MAX items this needs a query per country or city.
 */
const MARKET_CACHE_MS = 5 * 60 * 1000;
const MARKET_ITEMS_MAX = 3000;

let marketCache: OpenJobsPayload | null = null;
let marketLoading: Promise<OpenJobsPayload> | null = null;

async function buildMarket(): Promise<OpenJobsPayload> {
  const [snapshot, stars] = await Promise.all([
    adminFirestore.collection('marketItems').where('status', '==', 'active').orderBy('listedAt', 'desc').limit(MARKET_ITEMS_MAX).get(),
    adminFirestore.doc('reviewSummaries/marketSellers').get(),
  ]);
  const ratings = (stars.data()?.['sellers'] ?? {}) as Record<string, unknown>;
  const now = Date.now();
  const items = [];
  for (const document of snapshot.docs) {
    const data = document.data();
    const expires = millis(data['expiresAt']);
    if (expires !== null && now >= expires) continue;
    const photo = Array.isArray(data['photos']) ? data['photos'][0] : null;
    const company = data['company'] as Record<string, unknown> | undefined;
    items.push({
      id: document.id,
      title: data['title'] ?? '',
      category: data['category'] ?? '',
      price: data['price'] ?? 0,
      negotiable: data['negotiable'] === true,
      currency: data['currency'] ?? 'XAF',
      condition: data['condition'] ?? 'used',
      country: data['country'] ?? '',
      city: data['city'] ?? '',
      neighbourhood: data['neighbourhood'] ?? '',
      delivery: data['delivery'] === true,
      // Vehicles: make, model, year, mileage … for the card line and the filters.
      vehicle: data['vehicle'] && typeof data['vehicle'] === 'object' ? data['vehicle'] : null,
      photos: photo ? [{ url: photo.url, path: '', width: photo.width, height: photo.height }] : [],
      sellerId: data['sellerId'] ?? '',
      sellerName: data['sellerName'] ?? '',
      company: company ? { id: company['id'], name: company['name'], slug: company['slug'], logoUrl: '', verified: company['verified'] === true } : null,
      // The same key as sellerKeyOf (shared/reviews/review.model.ts).
      sellerRating: ratings[company?.['id'] ? `c-${company['id']}` : `m-${data['sellerId']}`] ?? null,
      status: 'active',
      words: Array.isArray(data['words']) ? data['words'] : [],
      listedAt: millis(data['listedAt']),
      expiresAt: expires,
    });
  }
  const json = JSON.stringify({ generatedAt: now, count: items.length, items });
  return { json, gzip: gzipSync(json), createdAt: now };
}

async function marketItems(): Promise<OpenJobsPayload> {
  if (marketCache && Date.now() - marketCache.createdAt < MARKET_CACHE_MS) {
    return marketCache;
  }
  marketLoading ??= buildMarket()
    .then((payload) => (marketCache = payload))
    .finally(() => (marketLoading = null));
  if (marketCache) {
    marketLoading.catch((error: unknown) =>
      console.error('Failed to refresh Market items:', error instanceof Error ? error.message : String(error)),
    );
    return marketCache;
  }
  return marketLoading;
}

app.get('/api/market', async (req, res) => {
  try {
    const payload = await marketItems();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=600');
    res.setHeader('Vary', 'Accept-Encoding');
    if (/\bgzip\b/.test(req.get('accept-encoding') ?? '')) {
      res.setHeader('Content-Encoding', 'gzip');
      res.send(payload.gzip);
    } else {
      res.send(payload.json);
    }
  } catch (error: unknown) {
    console.error('Failed to list Market items:', error instanceof Error ? error.message : String(error));
    res.setHeader('Cache-Control', 'no-store');
    res.status(503).json({ error: 'Market is not available right now.' });
  }
});

// ------------------------------------------------------------------
// ALL JOBS FOR ADMIN → JOBS (/api/admin/jobs)
// ------------------------------------------------------------------

/**
 * The admin job list in compact form (every status, no description), so
 * Admin → Jobs downloads about 1 MB instead of every full job document. Platform administrators only: the request carries the
 * person's Firebase ID token (Authorization: Bearer), checked here the same
 * way as isPlatformAdmin() in firestore.rules (the zpa claim, or the users
 * profile when the token has no Zebron claims). Admins still see their own
 * changes at once (below). The edit form still reads the full job (getJob).
 * Client: FirestoreJobRepository.getJobs.
 *
 * Reading all of them (about 9,000 jobs) takes many seconds, so the server
 * keeps the compact list (adminJobs below) and on each request reads only
 * the jobs written since its last read (updatedAt, which every writer sets:
 * the job form, CSV import, USAJOBS import, the expiry job), plus a count of
 * all jobs. When the count doesn't match, a job was deleted, and the list is
 * read again in full. Every ADMIN_JOBS_FULL_READ_MS a full read also runs in
 * the background, as a safety net. Reads leave the description out and go
 * page by page (readInPages): all the full documents at once took the server
 * past its memory limit, and took three times as long.
 */
async function isPlatformAdminRequest(authorization: string | undefined): Promise<boolean> {
  const token = /^Bearer (.+)$/.exec(authorization ?? '')?.[1];
  if (!token) return false;
  const decoded = await getAuth(adminApp).verifyIdToken(token);
  if ('zv' in decoded) return decoded['zpa'] === true;
  const profile = (await adminFirestore.doc(`users/${decoded.uid}`).get()).data();
  if (!profile) return false;
  return 'platformRole' in profile ? profile['platformRole'] === 'platform-admin' : profile['role'] === 'admin';
}

type CompactJobItem = ReturnType<typeof compactJob>;

interface AdminJobsCache {
  jobs: Map<string, CompactJobItem>;
  /** When the read that produced this copy started (ms). */
  readAt: number;
  /** When the last full read started (ms). */
  fullAt: number;
}

const ADMIN_JOBS_FULL_READ_MS = 10 * 60 * 1000;
/** Changed-since reads start this much earlier, for clock and write delays. */
const ADMIN_JOBS_OVERLAP_MS = 2 * 60 * 1000;

let adminJobsCache: AdminJobsCache | null = null;
let adminJobsFullRead: Promise<AdminJobsCache> | null = null;

/** Every job (one full read at a time). */
function readAllAdminJobs(): Promise<AdminJobsCache> {
  adminJobsFullRead ??= (async () => {
    const startedAt = Date.now();
    const jobs = new Map<string, CompactJobItem>();
    await readInPages(adminFirestore.collection('jobs').select(...COMPACT_JOB_FIELDS), (document) => {
      jobs.set(document.id, compactJob(document.id, document.data()));
    });
    const fresh: AdminJobsCache = { jobs, readAt: startedAt, fullAt: startedAt };
    // A changed-since read that finished meanwhile may be newer: keep the newer.
    if (!adminJobsCache || adminJobsCache.readAt <= startedAt) adminJobsCache = fresh;
    return fresh;
  })().finally(() => (adminJobsFullRead = null));
  return adminJobsFullRead;
}

/** The saved list brought up to date with the jobs written since its last read. */
async function refreshAdminJobs(cache: AdminJobsCache): Promise<AdminJobsCache> {
  const startedAt = Date.now();
  const jobsCollection = adminFirestore.collection('jobs');
  const [changed, total] = await Promise.all([
    jobsCollection
      .where('updatedAt', '>', Timestamp.fromMillis(cache.readAt - ADMIN_JOBS_OVERLAP_MS))
      .select(...COMPACT_JOB_FIELDS)
      .limit(PAGE_SIZE)
      .get(),
    jobsCollection.count().get(),
  ]);
  // Many changes (a USAJOBS sync writes up to 2,000 jobs): read them all, page by page.
  if (changed.size >= PAGE_SIZE) return readAllAdminJobs();
  const jobs = new Map(cache.jobs);
  for (const document of changed.docs) jobs.set(document.id, compactJob(document.id, document.data()));
  if (jobs.size !== total.data().count) {
    // A job was deleted (or written without updatedAt): read them all.
    return readAllAdminJobs();
  }
  const fresh: AdminJobsCache = { jobs, readAt: startedAt, fullAt: cache.fullAt };
  if (!adminJobsCache || adminJobsCache.readAt <= startedAt) adminJobsCache = fresh;
  return fresh;
}

/** The admin list, newest first. */
async function adminJobs(): Promise<CompactJobItem[]> {
  const cache = adminJobsCache;
  let current: AdminJobsCache;
  if (!cache) {
    current = await readAllAdminJobs();
  } else {
    current = await refreshAdminJobs(cache);
    if (Date.now() - current.fullAt > ADMIN_JOBS_FULL_READ_MS) {
      readAllAdminJobs().catch((error: unknown) =>
        console.error('Failed to re-read jobs for admin:', error instanceof Error ? error.message : String(error)),
      );
    }
  }
  return [...current.jobs.values()].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
}

app.get('/api/admin/jobs', async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    if (!(await isPlatformAdminRequest(req.get('authorization')))) {
      res.status(403).json({ error: 'Platform administrators only.' });
      return;
    }
  } catch {
    res.status(401).json({ error: 'Sign in again.' });
    return;
  }
  try {
    const jobs = await adminJobs();
    const json = JSON.stringify({ count: jobs.length, jobs });
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Vary', 'Accept-Encoding, Authorization');
    if (/gzip/.test(req.get('accept-encoding') ?? '')) {
      res.setHeader('Content-Encoding', 'gzip');
      res.send(gzipSync(json));
    } else {
      res.send(json);
    }
  } catch (error: unknown) {
    console.error('Failed to list jobs for admin:', error instanceof Error ? error.message : String(error));
    res.status(503).json({ error: 'Jobs are not available right now.' });
  }
});

/**
 * The sitemap is built at most once an hour per server instance (it reads
 * every published resource and open job) and sent with a 1-hour cache
 * header; a failed rebuild serves the last one.
 */
const SITEMAP_CACHE_MS = 60 * 60 * 1000;
let sitemapCache: { xml: string; createdAt: number } | null = null;
let sitemapLoading: Promise<string> | null = null;

/** The shelf and every story, once they are open on this site. */
function storySitemapUrls(): string {
  if (!storiesOpen()) return '';
  return (['stories', 'cm'] as const)
    .flatMap((area) => [shelfPath(area), ...STORIES.map((story) => storyPath(story, area))])
    .map((path) => `  <url>\n    <loc>https://zebron.org${path}</loc>\n  </url>\n`)
    .join('');
}

async function sitemapXml(): Promise<string> {
  if (sitemapCache && Date.now() - sitemapCache.createdAt < SITEMAP_CACHE_MS) {
    return sitemapCache.xml;
  }
  sitemapLoading ??= buildSitemap()
    .then((xml) => {
      sitemapCache = { xml, createdAt: Date.now() };
      return xml;
    })
    .finally(() => (sitemapLoading = null));
  try {
    return await sitemapLoading;
  } catch (error) {
    if (sitemapCache) return sitemapCache.xml;
    throw error;
  }
}

/**
 * Published public blog posts and published Zebron courses for the sitemap,
 * so Google finds every post and course page (both render on the server).
 * A failure leaves them out; the rest of the sitemap still works.
 */
async function contentSitemapUrls(): Promise<string> {
  const entry = (path: string, lastModified: string | null) => `
  <url>
    <loc>https://zebron.org${path}</loc>${lastModified ? `
    <lastmod>${lastModified}</lastmod>` : ''}
  </url>`;

  const [posts, courses] = await Promise.all([
    adminFirestore
      .collection('blogPosts')
      .where('section', '==', 'public')
      .where('status', '==', 'published')
      .select('updatedAt', 'publishedAt')
      .get()
      .then((snapshot) =>
        snapshot.docs.map((document) => {
          const data = document.data();
          return entry(
            `/blog/${encodeURIComponent(document.id)}`,
            toIsoString(data['updatedAt']) ?? toIsoString(data['publishedAt']) ?? null,
          );
        }),
      )
      .catch((error) => {
        console.error('Failed to list blog posts for the sitemap:', error instanceof Error ? error.message : String(error));
        return [] as string[];
      }),
    adminFirestore
      .collection('courses')
      .where('status', '==', 'published')
      .select('updatedAt', 'publishedAt')
      .get()
      .then((snapshot) =>
        snapshot.docs.map((document) => {
          const data = document.data();
          return entry(
            `/courses/${encodeURIComponent(document.id)}`,
            toIsoString(data['updatedAt']) ?? toIsoString(data['publishedAt']) ?? null,
          );
        }),
      )
      .catch((error) => {
        console.error('Failed to list courses for the sitemap:', error instanceof Error ? error.message : String(error));
        return [] as string[];
      }),
  ]);

  return [...posts, ...courses].join('');
}

async function buildSitemap(): Promise<string> {
    const snapshot = await adminFirestore
      .collection('resources')
      .where('status', '==', 'published')
      .orderBy('createdAt', 'desc')
      .select('slug', 'updatedAt', 'createdAt')
      .get();

    const resourceUrls = snapshot.docs
      .map((document) => {
        const data = document.data();
        const slug = data['slug'];

        if (typeof slug !== 'string' || !slug.trim()) {
          return '';
        }

        const lastModified = toIsoString(data['updatedAt']) ?? toIsoString(data['createdAt']);

        const encodedSlug = encodeURIComponent(slug);

        return `
  <url>
    <loc>https://zebron.org/resources/${encodedSlug}</loc>${
      lastModified
        ? `
    <lastmod>${lastModified}</lastmod>`
        : ''
    }
  </url>`;
      })
      .filter(Boolean)
      .join('');

    const [jobUrls, contentUrls, pricesPublished] = await Promise.all([jobSitemapUrls(), contentSitemapUrls(), pricing.published()]);
    // Only once an administrator has published prices (Admin → Prices).
    const pricingUrl = pricesPublished
      ? `
  <url>
    <loc>https://zebron.org/pricing</loc>
  </url>`
      : '';

    const staticUrls = `
  <url>
    <loc>https://zebron.org/</loc>
  </url>
  <url>
    <loc>https://zebron.org/resources</loc>
  </url>
  <url>
    <loc>https://zebron.org/bootcamps</loc>
    <changefreq>weekly</changefreq>
  </url>
  <url>
    <loc>https://zebron.org/blog</loc>
    <changefreq>daily</changefreq>
  </url>
  <url>
    <loc>https://zebron.org/courses/catalog</loc>
    <changefreq>weekly</changefreq>
  </url>
  <url>
    <loc>https://zebron.org/about</loc>
  </url>
  <url>
    <loc>https://zebron.org/tax-calculator</loc>
  </url>
  <url>
    <loc>https://zebron.org/apps</loc>
  </url>
  <url>
    <loc>https://zebron.org/cm</loc>
  </url>
  <url>
    <loc>https://zebron.org/cm/ressources</loc>
  </url>
  <url>
    <loc>https://zebron.org/kids</loc>
  </url>
  <url>
    <loc>https://zebron.org/cm/jeux</loc>
  </url>
${storySitemapUrls()}  <url>
    <loc>https://zebron.org/contact</loc>
  </url>
  <url>
    <loc>https://zebron.org/find</loc>
  </url>
  <url>
    <loc>https://zebron.org/find/job</loc>
  </url>
  <url>
    <loc>https://zebron.org/jobs</loc>
    <changefreq>daily</changefreq>
  </url>
  <url>
    <loc>https://zebron.org/find/training</loc>
  </url>
  <url>
    <loc>https://zebron.org/privacy</loc>
  </url>
  <url>
    <loc>https://zebron.org/terms</loc>
  </url>
  <url>
    <loc>https://zebron.org/faq</loc>
  </url>
  <url>
    <loc>https://zebron.org/accessibility</loc>
  </url>`;

    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${staticUrls}${pricingUrl}${resourceUrls}${contentUrls}${jobUrls}
</urlset>`;
}

app.get('/sitemap.xml', async (_req, res) => {
  try {
    const sitemap = await sitemapXml();
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
    res.type('application/xml').send(sitemap);
  } catch (error: unknown) {
    console.error('Failed to generate sitemap:', {
      projectId,
      errorName: error instanceof Error ? error.name : 'UnknownError',
      errorMessage: error instanceof Error ? error.message : String(error),
      errorCode:
        typeof error === 'object' && error !== null && 'code' in error
          ? String(error.code)
          : undefined,
      stack: error instanceof Error ? error.stack : undefined,
    });
    res.setHeader('Cache-Control', 'no-store');
    res.status(500).type('text/plain').send('Unable to generate sitemap.');
  }
});

/**
 * Link previews for pages the browser builds (blog posts, Zebron courses,
 * Market items: WhatsApp shows the item's photo, title and price).
 *
 * Facebook, LinkedIn, WhatsApp and similar read a shared link's HTML
 * without running the app, so they would see only the home page's title.
 * When one of their link-preview robots asks for /blog/:postId or
 * /courses/:courseId, answer with a small page holding that post's or
 * course's own title, summary and picture (Open Graph tags). People always
 * get the normal app. Only published public posts and published Zebron
 * courses are described; anything else falls through to the app.
 */
const LINK_PREVIEW_BOTS =
  /facebookexternalhit|facebot|meta-externalagent|linkedinbot|twitterbot|whatsapp|slackbot|discordbot|telegrambot|pinterest|skypeuripreview|redditbot|embedly|bluesky|mastodon/i;

const SITE = 'https://zebron.org';
const DEFAULT_PREVIEW_IMAGE = `${SITE}/zebron-share.png`;

interface LinkPreview {
  title: string;
  description: string;
  url: string;
  image: string;
  type: 'article' | 'website';
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);
}

/** A cover picture to show: https, or a file in the site's /images/ folder. */
function previewImage(value: unknown): string {
  if (typeof value !== 'string') return DEFAULT_PREVIEW_IMAGE;
  const src = value.trim();
  if (/^https:\/\/\S+$/.test(src)) return src;
  if (/^\/images\/\S+$/.test(src)) return `${SITE}${src}`;
  return DEFAULT_PREVIEW_IMAGE;
}

function shortText(value: unknown, max = 200): string {
  const text = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function linkPreviewHtml(preview: LinkPreview): string {
  const title = escapeHtml(preview.title);
  const description = escapeHtml(preview.description);
  const url = escapeHtml(preview.url);
  const image = escapeHtml(preview.image);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="Zebron">
<meta property="og:type" content="${preview.type}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:alt" content="${title}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${image}">
</head>
<body><h1>${title}</h1><p>${description}</p><p><a href="${url}">${url}</a></p></body>
</html>`;
}

async function blogPostPreview(postId: string): Promise<LinkPreview | null> {
  const snapshot = await adminFirestore.collection('blogPosts').doc(postId).get();
  const data = snapshot.data();
  if (!data || data['section'] !== 'public' || data['status'] !== 'published') return null;
  return {
    title: `${shortText(data['title'], 120) || 'Zebron Blog'} | Zebron`,
    description: shortText(data['excerpt']) || shortText(data['content']),
    url: `${SITE}/blog/${encodeURIComponent(postId)}`,
    image: previewImage(data['coverImage']),
    type: 'article',
  };
}

async function coursePreview(courseId: string): Promise<LinkPreview | null> {
  const snapshot = await adminFirestore.collection('courses').doc(courseId).get();
  const data = snapshot.data();
  if (!data || data['status'] !== 'published') return null;
  return {
    title: `${shortText(data['title'], 120) || 'Course'} | Zebron Courses`,
    description: shortText(data['summary']) || 'A free course on Zebron.',
    url: `${SITE}/courses/${encodeURIComponent(courseId)}`,
    image: DEFAULT_PREVIEW_IMAGE,
    type: 'website',
  };
}

/** A Market item (active or sold): title and price, condition and place, first photo. */
async function marketItemPreview(itemId: string): Promise<LinkPreview | null> {
  const snapshot = await adminFirestore.collection('marketItems').doc(itemId).get();
  const data = snapshot.data();
  if (!data || (data['status'] !== 'active' && data['status'] !== 'sold')) return null;
  const currency = typeof data['currency'] === 'string' ? data['currency'] : 'XAF';
  const amount = typeof data['price'] === 'number' ? data['price'] : 0;
  const price =
    data['category'] === 'free' || (amount === 0 && data['negotiable'] !== true)
      ? 'Free'
      : amount === 0
        ? 'Negotiable'
        : formatMoney(amount, currency, currency === 'XAF' ? 'fr' : 'en');
  const place = [data['neighbourhood'], data['city']].filter((part) => typeof part === 'string' && part).join(', ');
  const condition = data['condition'] === 'new' ? 'New' : 'Used';
  const photo = Array.isArray(data['photos']) ? data['photos'][0]?.url : undefined;
  return {
    title: `${shortText(data['title'], 100) || 'Item'} · ${price}${data['status'] === 'sold' ? ' (sold)' : ''}`,
    description: [condition, place, 'Zebron Market'].filter(Boolean).join(' · '),
    url: `${SITE}/market/${encodeURIComponent(itemId)}`,
    image: previewImage(photo),
    type: 'website',
  };
}

/**
 * Installable organization apps (see src/app/shared/app-install/installable-apps.ts):
 * the manifest of one organization's app, e.g. /apps/{organizationId}/partner/manifest.webmanifest.
 * Holds only what the installed icon shows: the organization's name, accent
 * color and app icon. Inactive or unknown organizations get 404.
 */
app.get('/apps/:organizationId/:appKey/manifest.webmanifest', async (req, res) => {
  const param = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? '';
  const organizationId = param(req.params['organizationId']);
  const definition = installableApp(param(req.params['appKey']));
  if (!definition || !isSafeOrganizationId(organizationId)) {
    res.status(404).end();
    return;
  }
  try {
    const organizationRef = adminFirestore.collection('organizations').doc(organizationId);
    const [organization, branding] = await Promise.all([
      organizationRef.get(),
      organizationRef.collection('settings').doc('branding').get(),
    ]);
    const data = organization.data();
    if (!data || data['active'] !== true || typeof data['name'] !== 'string') {
      res.status(404).end();
      return;
    }
    const brand = branding.data() ?? {};
    const manifest = buildAppManifest(definition, {
      organizationId,
      organizationName: data['name'],
      accent: typeof brand['accent'] === 'string' ? brand['accent'] : null,
      appIconUrl: typeof brand['appIconUrl'] === 'string' ? brand['appIconUrl'] : null,
    });
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    // Short cache: a new name, color or logo reaches installed apps within minutes.
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(JSON.stringify(manifest));
  } catch (error) {
    console.error('App manifest failed', organizationId, definition.key, error);
    res.status(500).end();
  }
});

app.get(['/blog/:postId', '/courses/:courseId', '/market/:itemId'], async (req, res, next) => {
  if (!LINK_PREVIEW_BOTS.test(req.get('user-agent') ?? '')) {
    next();
    return;
  }
  try {
    // Express 5 types a parameter as string | string[]: take the first value.
    const param = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
    const postId = param(req.params['postId']);
    const courseId = param(req.params['courseId']);
    const itemId = param(req.params['itemId']);
    const id = postId ?? courseId ?? itemId ?? '';
    if (!/^[A-Za-z0-9_-]{1,200}$/.test(id)) {
      next();
      return;
    }
    const preview = postId ? await blogPostPreview(id) : itemId ? await marketItemPreview(id) : await coursePreview(id);
    if (!preview) {
      next();
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=600');
    res.type('html').send(linkPreviewHtml(preview));
  } catch (error) {
    console.error('Link preview failed:', error instanceof Error ? error.message : String(error));
    next();
  }
});

/**
 * Angular SSR application engine.
 */
const angularApp = new AngularNodeAppEngine({
  allowedHosts: [
    'localhost',
    '127.0.0.1',
    'zebron.org',
    '*.zebron.org',
    'zebron-web-427124681171.us-east4.run.app',
    // Staging (project zebron-staging, backend "zebron"; docs/ENVIRONMENTS.md).
    'zebron--zebron-staging.us-east4.hosted.app',
    'zebron-788438722291.us-east4.run.app',
  ],
  trustProxyHeaders: true,
});

/**
 * Serve static files from the browser build.
 */
/**
 * Files of the installable app that must never be cached by the browser or
 * the CDN, so a new deployment is found at once: the service worker, its
 * manifest of files (ngsw.json), the app manifest and the page shell.
 * Build output with a content hash in its name (HASHED_FILE) is cached for
 * a year; other files keep their name when they change (icons, images,
 * coding-lab, pdfjs, videos), so they are cached for a day and then
 * checked again with their ETag.
 */
const NO_CACHE_FILES = new Set([
  '/ngsw-worker.js',
  '/ngsw.json',
  '/safety-worker.js',
  '/worker-basic.min.js',
  '/manifest.webmanifest',
  '/index.csr.html',
]);

/** main-ABCD1234.js, chunk-ABCD1234.js, styles-ABCD1234.css, media/…, fonts/zebron-icons.0123456789.woff2 */
const HASHED_FILE = /-[A-Z0-9]{8}\.(?:js|mjs|css)$|^\/media\/|^\/fonts\/[\w-]+\.[0-9a-f]{10}\.woff2$/;

app.use(
  express.static(browserDistFolder, {
    index: false,
    redirect: false,
    setHeaders: (res, filePath) => {
      const name = '/' + filePath.slice(browserDistFolder.length + 1).replace(/\\/g, '/');
      if (NO_CACHE_FILES.has(name)) {
        res.setHeader('Cache-Control', 'no-cache');
      } else if (HASHED_FILE.test(name)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    },
  }),
);

/**
 * The country of the visitor's IP address (US or CM), so pages open in
 * their country (CountryService). App Hosting passes the visitor's address
 * in X-Fah-Client-Ip (no country header reaches the server); it is looked
 * up in the list bundled with the server (src/server/ip-country.ts) and
 * never stored or logged. Search engines and other robots keep seeing
 * the United States pages: their addresses are in the United States
 * (Googlebot, Bingbot, Applebot) or in no country Zebron serves. On App
 * Hosting the User-Agent reaching the server is replaced by "Google"
 * (checked on staging, December 2026), so the robot test below only works
 * where the real User-Agent arrives (locally, Cloud Run directly).
 */
const ROBOTS =
  /bot|crawl|spider|slurp|mediapartners|google-inspectiontool|googleother|feedfetcher|lighthouse|pagespeed|headlesschrome|bingpreview|yandex|baidu|duckduck|facebookexternalhit|facebot|meta-externalagent|linkedin|whatsapp|telegram|discord|slack|embedly|curl\/|wget\/|python-requests|axios\/|node-fetch/i;

function requestIpCountry(req: express.Request): CountryCode | null {
  const userAgent = req.get('user-agent') ?? '';
  if (!userAgent || ROBOTS.test(userAgent) || LINK_PREVIEW_BOTS.test(userAgent)) return null;
  const forwarded = req.get('x-fah-client-ip') ?? req.get('x-forwarded-for')?.split(',')[0] ?? req.socket.remoteAddress;
  try {
    return countryOfIp(forwarded);
  } catch {
    return null;
  }
}

function addIpCountry(html: string, country: CountryCode): string {
  return html.replace('</head>', `<meta name="${IP_COUNTRY_META}" content="${country}"></head>`);
}

/**
 * Add <meta name="zebron-ip-country"> to a page, for the browser
 * (CountryService); pages the browser builds (index.csr.html) need it too.
 * The page then differs per visitor, so shared caches must not keep it.
 */
async function withIpCountry(response: Response, country: CountryCode | null): Promise<Response> {
  if (!country || !response.body || !(response.headers.get('content-type') ?? '').includes('text/html')) return response;
  const html = await response.text();
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  if (!headers.has('cache-control')) headers.set('Cache-Control', 'private, no-cache');
  return new Response(addIpCountry(html, country), {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/** The home page for a visitor in Cameroon (src/server/cameroon-home.ts). */
app.get('/', cameroonHome(join(browserDistFolder, 'index.csr.html'), requestIpCountry, addIpCountry));

/** One page as the Angular application renders it, with the visitor's country. */
async function renderPage(req: express.Request): Promise<Response | null> {
  const ipCountry = requestIpCountry(req);
  const context: ZebronRequestContext = { ipCountry, directoryJson: () => directory().then((payload) => payload.json), jobListJson: jobList, pricing: () => pricing.current() };
  const response = await angularApp.handle(req, context);
  if (response && context.unfinished) response.headers.set('Cache-Control', 'no-store');
  return response && withIpCountry(response, ipCountry);
}

/** The pages most visitors open first are kept ready (src/server/page-cache.ts). */
const keptPage = pageCache(renderPage);

/**
 * Handle all other requests by rendering the Angular application.
 */
app.use((req, res, next) => {
  keptPage(req, res, requestIpCountry(req))
    .then((answer) => {
      if (answer === true) return undefined;
      return answer ? writeResponseToNodeResponse(answer, res) : next();
    })
    .catch(next);
});

/**
 * Start the server when this module is the main entry point,
 * or when it is run through PM2.
 */
if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;

  app.listen(port, (error) => {
    if (error) {
      throw error;
    }

    console.log(`Node Express server listening on http://localhost:${port}`);

    // Read the open jobs now, so the first job board visitor doesn't wait.
    openJobs().catch((error: unknown) =>
      console.error('Failed to read open jobs at start:', error instanceof Error ? error.message : String(error)),
    );
  });
}

/**
 * Request handler used by the Angular CLI and supported server
 * deployment environments.
 */
export const reqHandler = createNodeRequestHandler(app);
