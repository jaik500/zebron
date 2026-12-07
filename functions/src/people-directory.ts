import "./firebase-admin";

import {FieldPath, FieldValue, getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {onCall} from "firebase-functions/v2/https";
import {onDocumentWritten} from "firebase-functions/v2/firestore";

import {directoryEntry, sameEntry} from "./people-directory-policy";

/**
 * How many listed members each country has (directoryMeta/countries
 * .counts.{code}), so the People page's country menu lists every country
 * with members. Kept by syncPeopleDirectory, recounted by
 * rebuildPeopleDirectory.
 */
const COUNTRIES_DOC = "directoryMeta/countries";

/**
 * The country an entry counts for: its country when listed, else "".
 * @param {unknown} entry A stored or new directory entry.
 * @return {string} The country code or "".
 */
function countedCountry(entry: unknown): string {
  const value = entry as {listed?: unknown; country?: unknown} | undefined;
  return value?.listed === true && typeof value.country === "string" ?
    value.country : "";
}
import {requirePlatformAdministrator} from "./platform-admin-authorization";

/**
 * Keeps communityProfiles/{uid}.directory up to date (the people
 * directory, people-directory-policy.ts). It writes only when the entry
 * changes, so its own write does not start it again.
 */
export const syncPeopleDirectory = onDocumentWritten(
  "communityProfiles/{userId}",
  async (event) => {
    const after = event.data?.after;
    const db = getFirestore();
    if (!after?.exists) {
      // Profile deleted: it no longer counts for its country.
      const gone = countedCountry(event.data?.before?.data()?.directory);
      if (gone) {
        await db.doc(COUNTRIES_DOC).set(
          {counts: {[gone]: FieldValue.increment(-1)}}, {merge: true});
      }
      return;
    }
    const data = after.data() ?? {};
    const entry = directoryEntry(data);
    if (sameEntry(data.directory, entry)) return;
    const before = countedCountry(data.directory);
    const now = countedCountry(entry);
    const batch = db.batch();
    batch.update(after.ref, {directory: entry});
    if (before !== now) {
      const counts: Record<string, FieldValue> = {};
      if (before) counts[before] = FieldValue.increment(-1);
      if (now) counts[now] = FieldValue.increment(1);
      batch.set(db.doc(COUNTRIES_DOC), {counts}, {merge: true});
    }
    await batch.commit();
  },
);

/**
 * Platform administrators: writes the directory entry of every profile
 * (once after the directory is released, or after its rules change).
 * Returns how many profiles were read and how many changed.
 */
export const rebuildPeopleDirectory = onCall(
  {timeoutSeconds: 540, memory: "512MiB"},
  async (request) => {
    await requirePlatformAdministrator(request);
    const db = getFirestore();
    let read = 0;
    let changed = 0;
    const counts: Record<string, number> = {};
    let last: string | null = null;
    for (;;) {
      let page = db.collection("communityProfiles")
        .orderBy(FieldPath.documentId())
        .limit(300);
      if (last) page = page.startAfter(last);
      const snapshot = await page.get();
      if (snapshot.empty) break;
      const batch = db.batch();
      let writes = 0;
      for (const doc of snapshot.docs) {
        read++;
        const data = doc.data();
        const entry = directoryEntry(data);
        const country = countedCountry(entry);
        if (country) counts[country] = (counts[country] ?? 0) + 1;
        if (sameEntry(data.directory, entry)) continue;
        batch.update(doc.ref, {directory: entry});
        writes++;
      }
      if (writes > 0) await batch.commit();
      changed += writes;
      last = snapshot.docs[snapshot.docs.length - 1].id;
    }
    // Exact counts replace the running ones.
    await db.doc(COUNTRIES_DOC).set({counts});
    logger.info("People directory rebuilt", {read, changed});
    return {read, changed};
  },
);
