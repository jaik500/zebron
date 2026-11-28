/* eslint-disable max-len */
import "./firebase-admin";

import { createHash } from "node:crypto";

import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import type { CallableRequest } from "firebase-functions/v2/https";

/**
 * Free bot protection for public forms (contact form, support tickets).
 * No reCAPTCHA, nothing sent to Google, no cost beyond a counter write.
 *
 * - tooFastToBeHuman(): the form sends how long it was open (elapsedMs).
 *   Anything sent within MIN_FILL_MS is treated like a bot: the caller
 *   answers "success" without saving, so bots learn nothing. Old copies of
 *   the app that don't send elapsedMs are let through (the limits below
 *   still apply).
 * - visitorKey(): the signed-in account, or else a hash of the network
 *   address (the address itself is never stored).
 * - withinHourlyLimit(): counts submissions per visitor per hour in
 *   formSubmissionLimits/{form}_{hour}_{visitor}. Server-only (Firestore
 *   rules deny everything not listed). Each counter has expireAt two days
 *   out: add a TTL policy on formSubmissionLimits.expireAt in the Firebase
 *   console to delete old counters automatically.
 */

/** A person can't fill in these forms in under 3 seconds. */
export const MIN_FILL_MS = 3000;

export function tooFastToBeHuman(elapsedMs: unknown): boolean {
  return typeof elapsedMs === "number" && Number.isFinite(elapsedMs) && elapsedMs >= 0 && elapsedMs < MIN_FILL_MS;
}

export function visitorKey(request: CallableRequest<unknown>): string {
  if (request.auth?.uid) {
    return request.auth.uid;
  }
  const forwarded = String(request.rawRequest?.headers?.["x-forwarded-for"] ?? "").split(",")[0].trim();
  const address = forwarded || String(request.rawRequest?.ip ?? "unknown");
  return `guest_${createHash("sha256").update(address).digest("hex").slice(0, 24)}`;
}

/**
 * Counts one submission for this visitor and form in the current hour.
 * Returns false (and counts nothing more) once the hourly limit is reached.
 */
export async function withinHourlyLimit(form: string, visitor: string, hourlyLimit: number): Promise<boolean> {
  const db = getFirestore();
  const hour = new Date().toISOString().slice(0, 13).replace(/[-T]/g, "");
  const ref = db.collection("formSubmissionLimits").doc(`${form}_${hour}_${visitor}`);

  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const count = Number(snapshot.get("count") ?? 0);
    if (count >= hourlyLimit) {
      return false;
    }
    transaction.set(ref, {
      form,
      count: count + 1,
      expireAt: Timestamp.fromMillis(Date.now() + 2 * 24 * 60 * 60 * 1000),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    return true;
  });
}
