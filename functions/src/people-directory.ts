import "./firebase-admin";

import {FieldPath, getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {onCall} from "firebase-functions/v2/https";
import {onDocumentWritten} from "firebase-functions/v2/firestore";

import {directoryEntry, sameEntry} from "./people-directory-policy";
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
    if (!after?.exists) return;
    const data = after.data() ?? {};
    const entry = directoryEntry(data);
    if (sameEntry(data.directory, entry)) return;
    await after.ref.update({directory: entry});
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
        if (sameEntry(data.directory, entry)) continue;
        batch.update(doc.ref, {directory: entry});
        writes++;
      }
      if (writes > 0) await batch.commit();
      changed += writes;
      last = snapshot.docs[snapshot.docs.length - 1].id;
    }
    logger.info("People directory rebuilt", {read, changed});
    return {read, changed};
  },
);
