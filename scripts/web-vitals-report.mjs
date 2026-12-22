#!/usr/bin/env node
/**
 * Summarizes speed from real visits (Core Web Vitals) recorded by
 * POST /api/vitals (ZEB-RCN-STR-001 phase 1).
 *
 *   node scripts/web-vitals-report.mjs                 staging, last 7 days
 *   node scripts/web-vitals-report.mjs --prod --days 28
 *   node scripts/web-vitals-report.mjs --route /community
 *
 * Needs the Google Cloud CLI signed in with read access to the project's logs
 * (gcloud auth login). Reads logs only; changes nothing.
 */
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const prod = args.includes('--prod');
const project = prod ? 'zebron-2b49f' : 'zebron-staging';
const days = Number(args[args.indexOf('--days') + 1]) || 7;
const routeFilter = args.includes('--route') ? args[args.indexOf('--route') + 1] : null;

const METRICS = ['LCP', 'INP', 'CLS', 'FCP', 'TTFB'];
const THRESHOLDS = { LCP: [2500, 4000], INP: [200, 500], CLS: [0.1, 0.25], FCP: [1800, 3000], TTFB: [800, 1800] };

const command = [
  'gcloud logging read',
  '"jsonPayload.message=webvitals"',
  `--project=${project}`,
  `--freshness=${days}d`,
  '--limit=50000',
  '--format=json(jsonPayload.vitals)',
].join(' ');
const result = spawnSync(command, { shell: true, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 });
if (result.status !== 0) {
  console.error(result.stderr || result.error?.message || 'gcloud failed');
  process.exit(1);
}

// One record per page load and metric: the last value sent wins.
const visits = new Map();
for (const entry of JSON.parse(result.stdout || '[]').reverse()) {
  const v = entry?.jsonPayload?.vitals;
  if (!v?.id || (routeFilter && v.r !== routeFilter)) continue;
  const visit = visits.get(v.id) ?? { ...v, m: {} };
  Object.assign(visit.m, v.m);
  visits.set(v.id, visit);
}
const all = [...visits.values()];

const p75 = (values) => {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.ceil(s.length * 0.75) - 1)];
};
const fmt = (metric, value) =>
  value === null ? '—' : metric === 'CLS' ? value.toFixed(2) : value >= 1000 ? `${(value / 1000).toFixed(1)} s` : `${Math.round(value)} ms`;
const good = (metric, values) =>
  values.length ? `${Math.round((100 * values.filter((x) => x <= THRESHOLDS[metric][0]).length) / values.length)}%` : '—';

function table(title, groupBy) {
  const groups = new Map();
  for (const visit of all) {
    const key = groupBy(visit);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(visit);
  }
  console.log(`\n${title}`);
  console.log(['group'.padEnd(24), 'visits'.padStart(6), ...METRICS.map((m) => `${m} p75 (good)`.padStart(18))].join(' '));
  for (const [key, list] of [...groups].sort((a, b) => b[1].length - a[1].length).slice(0, 15)) {
    const cells = METRICS.map((m) => {
      const values = list.map((v) => v.m[m]).filter((x) => typeof x === 'number');
      return `${fmt(m, p75(values))} (${good(m, values)})`.padStart(18);
    });
    console.log([String(key).padEnd(24), String(list.length).padStart(6), ...cells].join(' '));
  }
}

console.log(`Speed from real visits: ${project}, last ${days} days${routeFilter ? `, ${routeFilter}` : ''}: ${all.length} measured page loads`);
if (!all.length) {
  console.log('No measurements yet. About 1 page load in 4 is measured, sent when the visitor leaves the page.');
  process.exit(0);
}
console.log('p75 = 3 visits in 4 are at least this fast. Good: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1, FCP ≤ 1.8 s, TTFB ≤ 0.8 s.');
table('All visits', () => 'all');
table('By country', (v) => v.c);
table('By connection', (v) => v.n);
table('First visit or returning (app stored)', (v) => (v.rp ? 'returning' : 'first visit'));
table('Installed app or browser', (v) => (v.i ? 'installed' : 'browser'));
table('By device memory', (v) => (v.d ? `${v.d} GB` : 'unknown'));
table('By page (where the visit started)', (v) => v.r);
