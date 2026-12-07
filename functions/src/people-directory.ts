import "./firebase-admin";

import {getAuth} from "firebase-admin/auth";
import {FieldPath, FieldValue, getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {HttpsError, onCall} from "firebase-functions/v2/https";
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
 * The Restricted Network: networkRestrictions/{uid} = {restricted,
 * updatedAt, updatedBy}, written only here (no client rules, so the app
 * cannot read or write it). Restricted members stay in the directory and
 * regular members find them, but they do not find each other: the flag is
 * copied to communityProfiles/{uid}.directory.restricted for the app.
 */
const RESTRICTIONS = "networkRestrictions";

/**
 * Whether a member is in the Restricted Network.
 * @param {string} userId The member's uid.
 * @return {Promise<boolean>} True when restricted.
 */
async function isRestricted(userId: string): Promise<boolean> {
  const snapshot = await getFirestore().doc(`${RESTRICTIONS}/${userId}`).get();
  return snapshot.get("restricted") === true;
}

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
    const entry = directoryEntry(data, await isRestricted(after.id));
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
    const restricted = new Set(
      (await db.collection(RESTRICTIONS).where("restricted", "==", true).get())
        .docs.map((doc) => doc.id));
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
        const entry = directoryEntry(data, restricted.has(doc.id));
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

/**
 * Platform administrators: puts a member in the Restricted Network or
 * takes them out ({userId, restricted}). Updates the member's directory
 * entry at once when they have a RondConnect profile; a profile made later
 * picks it up in syncPeopleDirectory.
 */
export const setNetworkRestriction = onCall(async (request) => {
  await requirePlatformAdministrator(request);
  const data = (request.data ?? {}) as {
    userId?: unknown; restricted?: unknown;
  };
  const userId = typeof data.userId === "string" ? data.userId.trim() : "";
  if (!/^[A-Za-z0-9]{1,128}$/.test(userId) ||
    typeof data.restricted !== "boolean") {
    throw new HttpsError(
      "invalid-argument", "Give a member and true or false.");
  }
  const restricted = data.restricted;
  const db = getFirestore();
  await db.doc(`${RESTRICTIONS}/${userId}`).set({
    restricted,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: request.auth?.uid ?? "",
  });
  // The token claim the security rules read (firestore.rules,
  // communityProfiles and canStartChatWith); other claims are kept.
  const auth = getAuth();
  const claims = {...((await auth.getUser(userId)).customClaims ?? {})};
  if (restricted) claims.networkRestricted = true;
  else delete claims.networkRestricted;
  await auth.setCustomUserClaims(userId, claims);
  // Tells the member's signed-in app to refresh its token now.
  await db.doc(`userClaims/${userId}`).set({
    updatedAt: FieldValue.serverTimestamp(),
    reason: "network-restriction",
  });
  const profile = db.doc(`communityProfiles/${userId}`);
  const snapshot = await profile.get();
  if (snapshot.exists) {
    await profile.update({"directory.restricted": restricted});
  }
  logger.info("Network restriction set", {userId, restricted});
  return {restricted, profile: snapshot.exists};
});
