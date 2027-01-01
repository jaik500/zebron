/* eslint-disable max-len */
/** In-app notifications of Assets & Inventory (the bell). Never an email, SMS or phone notification. */
import {FieldValue, getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {isDemoLink} from "../demo/demo-core";

/** The language of an organization's notifications: its default language. */
export async function organizationLanguage(organizationId: string): Promise<"en" | "fr"> {
  const organization = await getFirestore().doc(`organizations/${organizationId}`).get();
  return String(organization.get("defaultLanguage") ?? "").toLowerCase().startsWith("fr") ? "fr" : "en";
}

/** Never throws: a notification must not undo the action that caused it. */
export async function notifyPeople(uids: string[], id: string, message: {title: string; body: string; link: string}): Promise<void> {
  // A demo rings nobody's bell: it would stand among real news.
  if (!uids.length || isDemoLink(message.link)) return;
  const db = getFirestore();
  const batch = db.batch();
  for (const uid of uids) {
    // emailedAt is set, so the learners' daily summary email leaves it out.
    batch.set(db.doc(`users/${uid}/notifications/${id}`), {kind: "inventory", ...message, read: false, emailedAt: FieldValue.serverTimestamp(), createdAt: FieldValue.serverTimestamp()});
  }
  await batch.commit().catch((error) => logger.warn("Inventory notifications not written", {id, error}));
}
