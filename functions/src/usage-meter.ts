/* eslint-disable max-len */
import "./firebase-admin";

import { FieldValue, Timestamp, WriteBatch, getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import * as logger from "firebase-functions/logger";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";

import { translationMonthlyLimit } from "./chat-translation";
import { quotaDay } from "./chat-translation-policy";
import { EMAIL_FREE_DAILY_LIMIT, EMAIL_FREE_MONTHLY_LIMIT } from "./email-usage";
import { isPlatformAdministrator } from "./platform-admin-authorization";
import { PLATFORM_KEY, type UsageMetric, cleanText, keyOf, safeKey } from "./usage-record";
import {isDemoOrganization} from "./demo/demo-core";

export { recordUsage } from "./usage-record";

/**
 * Usage by organization: what each organization (and Zebron itself) uses
 * of the resources Zebron pays for by consumption.
 *
 *   usageByOrganization/{key}_{YYYY-MM}
 *     { organizationId (null = Zebron), month,
 *       totals.<metric>, kinds.<metric>.<kind>, days.<DD>.<metric> }
 *   usageStorage/{key}   { organizationId, bytes, files, areas.<area>, measuredAt }  (measured daily)
 *   platformSettings/usage   { emailDailySharePerOrganization }  (0 = no share limit)
 *
 * key = the organization ID, or "zebron" for platform-wide use.
 * Metrics: emailsSent, emailsReceived, aiCalls, aiTokens, aiCost (USD estimate).
 * Dates are UTC (as the email provider counts them). Counting never blocks
 * or fails the work being counted.
 *
 * Functions: getUsageOverview, saveUsageSettings (platform administrators),
 * measureStorageUsage (daily).
 */

const REGION = "us-central1";
const clean = cleanText;

// ---------- Settings ----------

export interface UsageSettings {
  /** Optional emails (reminders, notices) one organization may send per day; 0 = no limit. */
  emailDailySharePerOrganization: number;
}

export async function getUsageSettings(): Promise<UsageSettings> {
  const snapshot = await getFirestore().doc("platformSettings/usage").get().catch(() => null);
  const share = Number(snapshot?.get("emailDailySharePerOrganization") ?? 0);
  return { emailDailySharePerOrganization: Number.isFinite(share) && share > 0 ? Math.min(EMAIL_FREE_DAILY_LIMIT, Math.round(share)) : 0 };
}

/** Emails one organization sent today (UTC), from its usage record. */
export async function organizationEmailsToday(organizationId: string): Promise<number> {
  const now = new Date().toISOString();
  const snapshot = await getFirestore().collection("usageByOrganization").doc(`${keyOf(organizationId)}_${now.slice(0, 7)}`).get();
  const days = (snapshot.get("days") ?? {}) as Record<string, Record<string, number>>;
  return Number(days[now.slice(8, 10)]?.emailsSent ?? 0);
}

export const saveUsageSettings = onCall({ region: REGION }, async (request) => {
  if (!request.auth?.uid || !(await isPlatformAdministrator(request))) {
    throw new HttpsError("permission-denied", "Only Zebron administrators can change this.");
  }
  const share = Number((request.data as Record<string, unknown> | undefined)?.emailDailySharePerOrganization ?? 0);
  if (!Number.isFinite(share) || share < 0 || share > EMAIL_FREE_DAILY_LIMIT) {
    throw new HttpsError("invalid-argument", `Choose a number from 0 to ${EMAIL_FREE_DAILY_LIMIT}.`);
  }
  await getFirestore().doc("platformSettings/usage").set(
    { emailDailySharePerOrganization: Math.round(share), updatedAt: FieldValue.serverTimestamp(), updatedBy: request.auth.uid },
    { merge: true },
  );
  return getUsageSettings();
});

// ---------- Storage (measured daily) ----------

/** Area of a stored file, for the breakdown ("branding", "blog-images", "communityPosts"…). */
function areaOf(path: string): { key: string; area: string } {
  const parts = path.split("/");
  if (parts[0] === "organizations" && parts[1]) return { key: keyOf(parts[1]), area: parts[2] || "other" };
  return { key: PLATFORM_KEY, area: parts[0] || "other" };
}

async function measureStorage(): Promise<{ organizations: number; bytes: number; files: number }> {
  const bucket = getStorage().bucket();
  const sizes = new Map<string, { bytes: number; files: number; areas: Record<string, number> }>();
  let pageToken: string | undefined;
  let bytes = 0;
  let files = 0;
  do {
    const [page, next] = await bucket.getFiles({ autoPaginate: false, maxResults: 1000, pageToken });
    for (const file of page) {
      const size = Number(file.metadata.size ?? 0);
      const { key, area } = areaOf(file.name);
      const entry = sizes.get(key) ?? { bytes: 0, files: 0, areas: {} };
      entry.bytes += size;
      entry.files += 1;
      entry.areas[safeKey(area)] = (entry.areas[safeKey(area)] ?? 0) + size;
      sizes.set(key, entry);
      bytes += size;
      files += 1;
    }
    pageToken = (next as { pageToken?: string } | null | undefined)?.pageToken;
  } while (pageToken);

  const db = getFirestore();
  const existing = await db.collection("usageStorage").get();
  const batchSize = 400;
  const writes: Array<(batch: WriteBatch) => void> = [];
  const measuredAt = FieldValue.serverTimestamp();
  sizes.forEach((entry, key) => {
    writes.push((batch) => batch.set(db.collection("usageStorage").doc(key), {
      organizationId: key === PLATFORM_KEY ? null : key,
      key,
      bytes: entry.bytes,
      files: entry.files,
      areas: entry.areas,
      measuredAt,
    }));
  });
  // Organizations whose files are all gone: zero.
  existing.docs.filter((document) => !sizes.has(document.id)).forEach((document) => {
    writes.push((batch) => batch.set(document.ref, { bytes: 0, files: 0, areas: {}, measuredAt }, { merge: true }));
  });
  for (let index = 0; index < writes.length; index += batchSize) {
    const batch = db.batch();
    writes.slice(index, index + batchSize).forEach((write) => write(batch));
    await batch.commit();
  }
  return { organizations: sizes.size, bytes, files };
}

export const measureStorageUsage = onSchedule(
  { region: REGION, schedule: "every day 03:40", timeZone: "America/New_York", timeoutSeconds: 540, memory: "512MiB" },
  async () => {
    const result = await measureStorage();
    logger.info("Storage measured.", result);
  },
);

// ---------- Overview (platform administrators) ----------

type Counts = Partial<Record<UsageMetric, number>>;

function addCounts(target: Counts, source: Counts | undefined): void {
  if (!source) return;
  for (const [metric, value] of Object.entries(source)) {
    target[metric as UsageMetric] = (target[metric as UsageMetric] ?? 0) + Number(value ?? 0);
  }
}

/**
 * Every organization's usage: today, this month, last month, the last 30
 * days, and storage; plus platform totals against the email plan's limits.
 * { measureStorageNow: true } measures storage first (a minute or two on large buckets).
 */
export const getUsageOverview = onCall({ region: REGION, timeoutSeconds: 300, memory: "512MiB" }, async (request) => {
  if (!request.auth?.uid || !(await isPlatformAdministrator(request))) {
    throw new HttpsError("permission-denied", "Only Zebron administrators can see this.");
  }
  if ((request.data as Record<string, unknown> | undefined)?.measureStorageNow === true) {
    await measureStorage();
  }

  const db = getFirestore();
  const now = new Date();
  const month = now.toISOString().slice(0, 7);
  const today = now.toISOString().slice(0, 10);
  const previous = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)).toISOString().slice(0, 7);

  const [usage, storage, organizations, emailDay, emailMonth, settings] = await Promise.all([
    db.collection("usageByOrganization").where("month", "in", [month, previous]).get(),
    db.collection("usageStorage").get(),
    db.collection("organizations").select("name", "organizationName", "status", "active").get(),
    db.doc(`platformEmailUsage/day-${today}`).get(),
    db.doc(`platformEmailUsage/month-${month}`).get(),
    getUsageSettings(),
  ]);

  const names = new Map(organizations.docs.map((document) => [document.id, {
    name: clean(document.get("name")) || clean(document.get("organizationName")) || document.id,
    status: clean(document.get("status")) || (document.get("active") === false ? "suspended" : "active"),
  }]));

  interface Row {
    key: string;
    organizationId: string | null;
    name: string;
    status: string;
    today: Counts;
    month: Counts;
    lastMonth: Counts;
    kinds: Record<string, Record<string, number>>;
    /** "YYYY-MM-DD" → counts, last 30 days. */
    trend: Record<string, Counts>;
    storageBytes: number;
    storageFiles: number;
    storageAreas: Record<string, number>;
    storageMeasuredAt: number | null;
  }
  const rows = new Map<string, Row>();
  const row = (key: string): Row => {
    let entry = rows.get(key);
    if (!entry) {
      const info = names.get(key);
      entry = {
        key,
        organizationId: key === PLATFORM_KEY ? null : key,
        name: key === PLATFORM_KEY ? "Zebron (platform)" : info?.name ?? key,
        status: key === PLATFORM_KEY ? "active" : info?.status ?? "deleted",
        today: {}, month: {}, lastMonth: {}, kinds: {}, trend: {},
        storageBytes: 0, storageFiles: 0, storageAreas: {}, storageMeasuredAt: null,
      };
      rows.set(key, entry);
    }
    return entry;
  };

  const trendStart = new Date(now.getTime() - 29 * 86400000).toISOString().slice(0, 10);
  for (const document of usage.docs) {
    const data = document.data();
    if (isDemoOrganization(data.key)) continue;
    const entry = row(clean(data.key) || PLATFORM_KEY);
    const docMonth = clean(data.month);
    if (docMonth === month) {
      addCounts(entry.month, data.totals as Counts);
      addCounts(entry.today, ((data.days ?? {}) as Record<string, Counts>)[today.slice(8, 10)]);
      for (const [metric, kinds] of Object.entries((data.kinds ?? {}) as Record<string, Record<string, number>>)) {
        entry.kinds[metric] = { ...(entry.kinds[metric] ?? {}) };
        for (const [kind, value] of Object.entries(kinds)) entry.kinds[metric][kind] = (entry.kinds[metric][kind] ?? 0) + Number(value ?? 0);
      }
    } else {
      addCounts(entry.lastMonth, data.totals as Counts);
    }
    for (const [day, counts] of Object.entries((data.days ?? {}) as Record<string, Counts>)) {
      const date = `${docMonth}-${day}`;
      if (date >= trendStart && date <= today) {
        entry.trend[date] = entry.trend[date] ?? {};
        addCounts(entry.trend[date], counts);
      }
    }
  }
  for (const document of storage.docs) {
    if (isDemoOrganization(document.id)) continue;
    const entry = row(document.id);
    entry.storageBytes = Number(document.get("bytes") ?? 0);
    entry.storageFiles = Number(document.get("files") ?? 0);
    entry.storageAreas = (document.get("areas") ?? {}) as Record<string, number>;
    const measured = document.get("measuredAt");
    entry.storageMeasuredAt = measured instanceof Timestamp ? measured.toMillis() : null;
  }

  const translation = await db.collection("translationUsage").doc(quotaDay().slice(0, 7)).get();

  return {
    month,
    previousMonth: previous,
    today,
    settings,
    email: {
      sentToday: Number(emailDay.get("sent") ?? 0),
      receivedToday: Number(emailDay.get("received") ?? 0),
      sentThisMonth: Number(emailMonth.get("sent") ?? 0),
      receivedThisMonth: Number(emailMonth.get("received") ?? 0),
      dailyLimit: EMAIL_FREE_DAILY_LIMIT,
      monthlyLimit: EMAIL_FREE_MONTHLY_LIMIT,
    },
    translation: {
      characters: Number(translation.get("characters") ?? 0),
      messages: Number(translation.get("messages") ?? 0),
      monthlyLimit: translationMonthlyLimit(),
    },
    organizations: [...rows.values()],
  };
});
