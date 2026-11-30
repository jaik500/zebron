/* eslint-disable max-len */
import "./firebase-admin";

import { FieldValue, getFirestore } from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";

/**
 * Counts what each organization (or Zebron itself) uses of the resources
 * Zebron pays for by consumption: usageByOrganization/{key}_{YYYY-MM}.
 * See usage-meter.ts for the dashboard and storage measuring.
 * No other imports, so any module can count usage (email-usage.ts does).
 */

export type UsageMetric = "emailsSent" | "emailsReceived" | "aiCalls" | "aiTokens" | "aiCost";

export const PLATFORM_KEY = "zebron";

export const cleanText = (value: unknown, max = 200): string => (typeof value === "string" ? value.trim().slice(0, max) : "");
export const safeKey = (value: string): string => value.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 80) || "other";

export function keyOf(organizationId: string | null | undefined): string {
  const id = cleanText(organizationId, 128);
  return id && /^[A-Za-z0-9_-]{1,128}$/.test(id) ? id : PLATFORM_KEY;
}

/**
 * Adds to one organization's usage this month (and today). Several metrics
 * can be counted at once, e.g. { aiCalls: 1, aiTokens: 1200, aiCost: 0.0004 }.
 */
export async function recordUsage(organizationId: string | null | undefined, kind: string, amounts: Partial<Record<UsageMetric, number>>): Promise<void> {
  const entries = Object.entries(amounts).filter(([, value]) => typeof value === "number" && Number.isFinite(value) && value !== 0) as [UsageMetric, number][];
  if (!entries.length) return;
  try {
    const now = new Date().toISOString();
    const month = now.slice(0, 7);
    const day = now.slice(8, 10);
    const key = keyOf(organizationId);
    const kindKey = safeKey(kind);
    const totals: Record<string, FieldValue> = {};
    const kinds: Record<string, Record<string, FieldValue>> = {};
    const today: Record<string, FieldValue> = {};
    for (const [metric, value] of entries) {
      totals[metric] = FieldValue.increment(value);
      kinds[metric] = { [kindKey]: FieldValue.increment(value) };
      today[metric] = FieldValue.increment(value);
    }
    // Nested objects (not dotted keys): set() with merge treats dots literally.
    await getFirestore().collection("usageByOrganization").doc(`${key}_${month}`).set(
      {
        organizationId: key === PLATFORM_KEY ? null : key,
        key,
        month,
        totals,
        kinds,
        days: { [day]: today },
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
  } catch (error) {
    logger.warn("Could not record usage.", { organizationId, kind, error });
  }
}

