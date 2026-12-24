/* eslint-disable max-len */
import "./firebase-admin";

import {FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";

import {requirePlatformAdministrator} from "./platform-admin-authorization";
import {PricingContent, emptyPricing, parsePricing, publicPricing, publishProblems} from "./pricing-core";

/**
 * Prices of the applications and packages (Admin → Prices, /pricing).
 *
 * pricing/draft      { content, version, updatedAt, updatedBy }: what
 *                    administrators work on, hidden prices included.
 * pricing/published  { published, content, version, publishedAt, publishedBy }:
 *                    the copy visitors see, without hidden prices.
 *
 * Neither has a Firestore rule, so no browser reads or writes them: this
 * function serves administrators, and the web server serves visitors
 * (/api/pricing, src/server/pricing.ts). Publishing and taking the prices
 * off the site are recorded in auditLogs with the previous and new prices.
 */

const MAX_PROBLEMS_SHOWN = 6;

const millis = (value: unknown): number | null => value instanceof Timestamp ? value.toMillis() : null;

function shown(problems: string[]): string {
  const more = problems.length - MAX_PROBLEMS_SHOWN;
  return problems.slice(0, MAX_PROBLEMS_SHOWN).join("\n") + (more > 0 ? `\n…and ${more} more.` : "");
}

/** Everything the admin page shows. */
async function state(): Promise<Record<string, unknown>> {
  const collection = getFirestore().collection("pricing");
  const [draft, published] = await Promise.all([collection.doc("draft").get(), collection.doc("published").get()]);
  const live = published.get("published") === true;
  return {
    draft: draft.exists ? parsePricing(draft.get("content")).content : emptyPricing(),
    version: Number(draft.get("version") ?? 0),
    updatedAt: millis(draft.get("updatedAt")),
    published: live ? parsePricing(published.get("content")).content : null,
    publishedAt: live ? millis(published.get("publishedAt")) : null,
  };
}

export const pricingAction = onCall({region: "us-central1"}, async (request) => {
  await requirePlatformAdministrator(request);
  const data = (request.data ?? {}) as { action?: unknown; content?: unknown; version?: unknown };
  const db = getFirestore();
  const draftRef = db.collection("pricing").doc("draft");
  const publishedRef = db.collection("pricing").doc("published");
  const uid = request.auth?.uid ?? null;

  const audit = (action: string, reason: string, before: PricingContent | null, after: PricingContent | null) => ({
    action,
    entityType: "pricing",
    entityId: "published",
    actorId: uid,
    actorName: null,
    actorEmail: (request.auth?.token.email as string | undefined) ?? null,
    actorType: "user",
    outcome: "success",
    source: "backend",
    reason,
    before,
    after,
    createdAt: FieldValue.serverTimestamp(),
  });

  switch (data.action) {
  case "load":
    return state();

  case "save": {
    const {content, errors} = parsePricing(data.content);
    if (errors.length) throw new HttpsError("invalid-argument", shown(errors));
    await db.runTransaction(async (transaction) => {
      const current = Number((await transaction.get(draftRef)).get("version") ?? 0);
      if (data.version !== current) {
        throw new HttpsError("aborted", "Another administrator changed the prices. Reload the page to see their changes, then make yours again.");
      }
      transaction.set(draftRef, {content, version: current + 1, updatedAt: FieldValue.serverTimestamp(), updatedBy: uid});
    });
    return state();
  }

  case "publish": {
    await db.runTransaction(async (transaction) => {
      const [draft, live] = await Promise.all([transaction.get(draftRef), transaction.get(publishedRef)]);
      if (!draft.exists || data.version !== Number(draft.get("version") ?? 0)) {
        throw new HttpsError("aborted", "Another administrator changed the prices. Reload the page to check them before you publish.");
      }
      const {content, errors} = parsePricing(draft.get("content"));
      const problems = [...errors, ...publishProblems(content)];
      if (problems.length) throw new HttpsError("failed-precondition", shown(problems));
      const after = publicPricing(content);
      const before = live.get("published") === true ? parsePricing(live.get("content")).content : null;
      transaction.set(publishedRef, {published: true, content: after, version: data.version, publishedAt: FieldValue.serverTimestamp(), publishedBy: uid});
      transaction.set(db.collection("auditLogs").doc(), audit("PRICING_PUBLISHED", `Prices published (${after.items.length}).`, before, after));
    });
    return state();
  }

  case "unpublish": {
    await db.runTransaction(async (transaction) => {
      const live = await transaction.get(publishedRef);
      if (live.get("published") !== true) return;
      const before = parsePricing(live.get("content")).content;
      transaction.set(publishedRef, {published: false, updatedAt: FieldValue.serverTimestamp(), updatedBy: uid});
      transaction.set(db.collection("auditLogs").doc(), audit("PRICING_UNPUBLISHED", "Prices taken off the site.", before, null));
    });
    return state();
  }

  default:
    throw new HttpsError("invalid-argument", "Unknown action.");
  }
});
