/* eslint-disable max-len */
/**
 * The public page behind a tag's QR code, "Found this item?" (ZEB-INV-ARC-001
 * section 8.7): off until the organization's owner switches it on. It never
 * says whether the tag exists or what it is on; it gives the organization's
 * public name and logo, and takes a message for its managers.
 */
import "../firebase-admin";

import {FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {tooFastToBeHuman, visitorKey, withinHourlyLimit} from "../form-guard";
import {runRules} from "./inventory-automation";
import {Context, ID, asHttpsError, id, need, notFound} from "./inventory-context";
import {Data, InventoryError, RANK, cleanNote, cleanTag, cleanText, validTag} from "./inventory-core";
import {notifyPeople, organizationLanguage} from "./inventory-notify";
import {managersOf} from "./inventory-people";
import {dataHome} from "./inventory-store";

const MESSAGES_AN_HOUR = 5;
const MESSAGES_AN_HOUR_FOR_ALL = 50;
/** Kept two years (section 13). */
const KEPT_MS = 2 * 365 * 86_400_000;

/** The organization's public side when the page is on; null otherwise (the visitor then signs in as before). */
async function publicSide(organizationId: string): Promise<{name: string; logoUrl: string} | null> {
  const {home, inventory} = await dataHome(organizationId);
  if (!inventory || (await home.tenant.collection("settings").doc("inventory").get()).get("foundPage") !== true) return null;
  const db = getFirestore();
  const [page, organization] = await db.getAll(db.doc(`companyPages/${organizationId}`), db.doc(`organizations/${organizationId}`));
  const logo = page.get("logoUrl");
  return {name: cleanText(page.get("name") ?? organization.get("name"), 160), logoUrl: typeof logo === "string" && logo.startsWith("https://") ? logo : ""};
}

/** `send` absent: what the page shows. With it: the message. No account needed. */
export const reportFoundItem = onCall({region: "us-central1", memory: "256MiB", timeoutSeconds: 30, maxInstances: 5}, async (request) => {
  const data = (request.data ?? {}) as Data;
  const organizationId = typeof data.organizationId === "string" && ID.test(data.organizationId) ? data.organizationId : "";
  if (!organizationId) return {on: false};
  const side = await publicSide(organizationId).catch(() => null);
  if (!side) return {on: false};
  if (!data.send) return {on: true, ...side};

  try {
    const name = cleanText(data.name, 80);
    const contact = cleanText(data.contact, 120);
    const message = cleanNote(data.message, 1000);
    if (name.length < 2 || contact.length < 5 || message.length < 3) throw new InventoryError("ZINV-FND-001", "Write your name, a phone number or email address, and a message.", "invalid-argument");
    // A robot is told it worked, and nothing is kept.
    if (tooFastToBeHuman(data.elapsedMs) || cleanText(data.website, 100)) return {sent: true};
    if (!await withinHourlyLimit("found_item", visitorKey(request), MESSAGES_AN_HOUR) || !await withinHourlyLimit("found_item_organization", organizationId, MESSAGES_AN_HOUR_FOR_ALL)) {
      throw new InventoryError("ZINV-FND-002", "Too many messages were sent. Try again in an hour, or contact the organization directly.", "failed-precondition");
    }
    const {home, access} = await dataHome(organizationId);
    const tag = cleanTag(data.tag);
    const report = home.tenant.collection("foundReports").doc();
    await report.set({tag: validTag(tag) ? tag : "", name, contact, message, status: "new", handledByName: "", at: FieldValue.serverTimestamp(), expireAt: Timestamp.fromMillis(Date.now() + KEPT_MS)});
    const [people, language] = await Promise.all([managersOf(organizationId, access["assets-inventory"]), organizationLanguage(organizationId)]);
    const french = language === "fr";
    await notifyPeople(people.map((person) => person.uid), `inventory_found_${report.id}`, {
      title: french ? "Quelqu’un a trouvé un de vos éléments" : "Somebody found one of your items", body: `${tag ? `${tag}. ` : ""}${message}`.slice(0, 300), link: `/partner/org/${organizationId}/inventory/found`,
    });
    await runRules(home, access["assets-inventory"], [{when: "found", id: report.id, key: report.id, name: tag || name, path: "found", fields: {}}]);
    return {sent: true};
  } catch (error) {
    if (error instanceof InventoryError) throw asHttpsError(error);
    logger.error("A found item could not be reported", {organizationId, error});
    throw new HttpsError("internal", "The message could not be sent.");
  }
});

/** Somebody dealt with a message. */
async function handleFound(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const ref = context.home.tenant.collection("foundReports").doc(id(data.reportId));
  if (!(await ref.get()).exists) throw notFound();
  await ref.update({status: "done", note: cleanNote(data.note, 300), handledBy: context.caller.uid, handledByName: context.caller.name, handledAt: FieldValue.serverTimestamp()});
  return {ok: true};
}

export const FOUND_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {handleFound};
