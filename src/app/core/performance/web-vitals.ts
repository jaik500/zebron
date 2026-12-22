/**
 * Speed measurement from real visits (ZEB-RCN-STR-001 phase 1).
 *
 * Shared by the browser (WebVitalsService) and the server (`POST /api/vitals`
 * in src/server.ts), so both agree on what a record may contain. A record holds
 * no personal data: no account, no full address, no IP (the server only logs
 * the cleaned record).
 */

/** Share of page loads that are measured (decided per page load). */
export const VITALS_SAMPLE_RATE = 0.25;

export const VITALS_ENDPOINT = '/api/vitals';

export const VITALS_METRICS = ['LCP', 'INP', 'CLS', 'FCP', 'TTFB'] as const;
export type VitalsMetric = (typeof VITALS_METRICS)[number];

export const VITALS_CONNECTIONS = ['slow-2g', '2g', '3g', '4g', 'unknown'] as const;
export type VitalsConnection = (typeof VITALS_CONNECTIONS)[number];

/** Google's thresholds: good up to the first value, poor above the second. */
export const VITALS_THRESHOLDS: Record<VitalsMetric, readonly [number, number]> = {
  LCP: [2500, 4000],
  INP: [200, 500],
  CLS: [0.1, 0.25],
  FCP: [1800, 3000],
  TTFB: [800, 1800],
};

export interface VitalsRecord {
  /** Random id of the page load, so a metric reported twice counts once. */
  id: string;
  /** Route group of the page the visit started on, without ids (`/jobs/:id`). */
  r: string;
  /** Visitor's country (country setting), `WORLD` or `XX`. */
  c: string;
  /** Language shown. */
  l: 'en' | 'fr';
  /** Connection type the browser reports. */
  n: VitalsConnection;
  /** Device memory in GB, when the browser tells (Chrome). */
  d?: number;
  /** Opened as the installed app. */
  i: boolean;
  /** The service worker served the page: a returning visit with the app stored. */
  rp: boolean;
  /** Metric values: milliseconds, CLS unitless. */
  m: Partial<Record<VitalsMetric, number>>;
}

const DEVICE_MEMORY = [0.25, 0.5, 1, 2, 4, 8, 16, 32];

/** A segment that is an id or a slug rather than a page name. */
function isVariableSegment(segment: string): boolean {
  if (/\d/.test(segment) && segment.length >= 6) return true;
  if (segment.length >= 16) return true;
  if (segment.includes('-') || segment.includes('.') || segment.includes('%') || segment.includes('_')) return true;
  return !/^[a-z]+$/.test(segment);
}

/**
 * The page's route group: at most three segments, ids and slugs replaced by
 * `:id`, so no record names a person, organization or post.
 */
export function routeGroup(path: string): string {
  const clean = (path.split(/[?#]/)[0] ?? '').toLowerCase();
  const parts = clean.split('/').filter(Boolean).slice(0, 3);
  if (!parts.length) return '/';
  return '/' + parts.map((p) => (isVariableSegment(p) ? ':id' : p)).join('/');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Checks a record sent by a browser; null when anything is off. */
export function cleanVitalsRecord(input: unknown): VitalsRecord | null {
  if (!isRecord(input)) return null;
  const { id, r, c, l, n, d, i, rp, m } = input;
  if (typeof id !== 'string' || !/^[a-z0-9]{6,16}$/.test(id)) return null;
  if (typeof r !== 'string' || !/^\/[a-z0-9/:]{0,60}$/.test(r)) return null;
  if (typeof c !== 'string' || !/^([A-Z]{2}|WORLD)$/.test(c)) return null;
  if (l !== 'en' && l !== 'fr') return null;
  if (typeof n !== 'string' || !(VITALS_CONNECTIONS as readonly string[]).includes(n)) return null;
  if (d !== undefined && (typeof d !== 'number' || !DEVICE_MEMORY.includes(d))) return null;
  if (typeof i !== 'boolean' || typeof rp !== 'boolean' || !isRecord(m)) return null;

  const metrics: Partial<Record<VitalsMetric, number>> = {};
  for (const [key, value] of Object.entries(m)) {
    if (!(VITALS_METRICS as readonly string[]).includes(key)) return null;
    const max = key === 'CLS' ? 10 : 120_000;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > max) return null;
    metrics[key as VitalsMetric] = key === 'CLS' ? Math.round(value * 1000) / 1000 : Math.round(value);
  }
  if (!Object.keys(metrics).length) return null;

  const record: VitalsRecord = { id, r, c, l, n: n as VitalsConnection, i, rp, m: metrics };
  if (d !== undefined) record.d = d;
  return record;
}

/** 75th percentile (the value Google uses to judge a page), or null. */
export function percentile75(values: readonly number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.75) - 1)];
}

/** good / needs improvement / poor by Google's thresholds. */
export function rateVital(metric: VitalsMetric, value: number): 'good' | 'needs-improvement' | 'poor' {
  const [good, poor] = VITALS_THRESHOLDS[metric];
  return value <= good ? 'good' : value <= poor ? 'needs-improvement' : 'poor';
}
