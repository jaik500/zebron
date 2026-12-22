import { Injectable } from '@angular/core';

import { INSIGHTS_ADMIN_ENDPOINT, InsightsCountryFilter, InsightsMonth, InsightsRange, InsightsReport } from '../../../../core/insights/insights';
import { firebaseAuth } from '../../../../core/services/firebase-config';

/** A report is kept 2 minutes in the browser, so the Admin dashboard cards and the page share one request. */
const KEEP_MS = 2 * 60 * 1000;

/**
 * Loads the Management dashboard report from `GET /api/admin/insights`
 * (src/server/insights-routes.ts) with the admin's ID token. The server reads
 * one rollup document per day (cached) and cached count queries; the browser
 * reads nothing from Firestore for it.
 */
@Injectable({ providedIn: 'root' })
export class InsightsReportService {
  private readonly cache = new Map<string, { at: number; report: Promise<InsightsReport> }>();
  private readonly months = new Map<string, { at: number; months: Promise<InsightsMonth[]> }>();

  /** The last 6 months (visits, unique visitors, sign-ups, applications, enrolments) for a country. */
  monthly(country: InsightsCountryFilter, fresh = false): Promise<InsightsMonth[]> {
    const cached = this.months.get(country);
    if (cached && !fresh && Date.now() - cached.at < KEEP_MS) return cached.months;
    const months = this.get<{ months: InsightsMonth[] }>(new URLSearchParams({ view: 'monthly', range: '30', country })).then((body) => body.months);
    this.months.set(country, { at: Date.now(), months });
    months.catch(() => this.months.delete(country));
    return months;
  }

  load(range: InsightsRange, country: InsightsCountryFilter, options: { outcomes?: boolean; fresh?: boolean } = {}): Promise<InsightsReport> {
    const outcomes = options.outcomes !== false;
    const key = `${range}:${country}:${outcomes ? 1 : 0}`;
    const cached = this.cache.get(key) ?? (outcomes ? undefined : this.cache.get(`${range}:${country}:1`));
    if (cached && !options.fresh && Date.now() - cached.at < KEEP_MS) return cached.report;
    const report = this.fetch(range, country, outcomes);
    this.cache.set(key, { at: Date.now(), report });
    report.catch(() => this.cache.delete(key));
    return report;
  }

  private fetch(range: InsightsRange, country: InsightsCountryFilter, outcomes: boolean): Promise<InsightsReport> {
    const params = new URLSearchParams({ range: String(range), country });
    if (!outcomes) params.set('outcomes', '0');
    return this.get<InsightsReport>(params);
  }

  private async get<T>(params: URLSearchParams): Promise<T> {
    const user = firebaseAuth.currentUser;
    if (!user) throw new Error('Sign in again.');
    const response = await fetch(`${INSIGHTS_ADMIN_ENDPOINT}?${params}`, {
      headers: { accept: 'application/json', authorization: `Bearer ${await user.getIdToken()}` },
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error ?? 'The management dashboard is not available right now (ZPLT-INS-001).');
    }
    return (await response.json()) as T;
  }
}
