import "./firebase-admin";

import {FieldValue, getFirestore, Timestamp} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import {CallableRequest, HttpsError, onCall} from "firebase-functions/v2/https";

import {requirePlatformAdministrator} from "./platform-admin-authorization";
import {
  canSeeAgreement,
  cleanAgreement,
  isAgreementFilePath,
} from "./partnerships-policy";

/**
 * Business Operations → Partnerships: executed agreements
 * (partnershipAgreements/{id}, Zebron's own business). The collection has
 * no Firestore rules (server only): platform administrators read and write
 * it through these functions, and a restricted agreement only by the
 * administrators named in accessUids. The signed file is in Storage under
 * partnership-agreements/{id}/ (storage.rules reads the record).
 */

const COLLECTION = "partnershipAgreements";

/**
 * The signed-in platform administrator's uid.
 * @param {CallableRequest} request The call.
 * @return {Promise<string>} The uid.
 */
async function adminUid(request: CallableRequest<unknown>): Promise<string> {
  await requirePlatformAdministrator(request);
  return request.auth!.uid;
}

/**
 * A stored agreement as the app receives it (times in milliseconds).
 * @param {string} id The id.
 * @param {FirebaseFirestore.DocumentData} data The stored data.
 * @return {object} The agreement.
 */
function toClient(id: string, data: FirebaseFirestore.DocumentData) {
  const millis = (value: unknown) =>
    value instanceof Timestamp ? value.toMillis() : null;
  return {
    ...data,
    id,
    createdAt: millis(data.createdAt),
    updatedAt: millis(data.updatedAt),
  };
}

/**
 * An agreement the caller may see, or an error.
 * @param {string} id The id.
 * @param {string} uid The caller.
 * @return {Promise<FirebaseFirestore.DocumentSnapshot>} The record.
 */
async function visibleAgreement(id: unknown, uid: string) {
  if (typeof id !== "string" || !/^[\w-]{1,128}$/.test(id)) {
    throw new HttpsError("invalid-argument", "Unknown agreement.");
  }
  const snapshot = await getFirestore().doc(`${COLLECTION}/${id}`).get();
  if (!snapshot.exists || !canSeeAgreement(snapshot.data(), uid)) {
    throw new HttpsError("not-found", "Unknown agreement.");
  }
  return snapshot;
}

/** Every agreement the caller may see, newest change first. */
export const listPartnershipAgreements = onCall(async (request) => {
  const uid = await adminUid(request);
  const snapshot = await getFirestore().collection(COLLECTION).get();
  const agreements = snapshot.docs
    .filter((doc) => canSeeAgreement(doc.data(), uid))
    .map((doc) => toClient(doc.id, doc.data()))
    .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  return {agreements};
});

/**
 * Creates (no id) or updates an agreement. Input: {id?, agreement}.
 * Returns {id}.
 */
export const savePartnershipAgreement = onCall(async (request) => {
  const uid = await adminUid(request);
  const data = (request.data ?? {}) as {id?: unknown; agreement?: unknown};

  let agreement;
  try {
    agreement = cleanAgreement(data.agreement, uid);
  } catch (error) {
    throw new HttpsError("invalid-argument", (error as Error).message);
  }

  const db = getFirestore();
  if (data.id === undefined || data.id === null) {
    const ref = db.collection(COLLECTION).doc();
    await ref.create({
      ...agreement,
      id: ref.id,
      createdBy: uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedBy: uid,
      updatedAt: FieldValue.serverTimestamp(),
    });
    return {id: ref.id};
  }

  const existing = await visibleAgreement(data.id, uid);
  await existing.ref.update({
    ...agreement,
    updatedBy: uid,
    updatedAt: FieldValue.serverTimestamp(),
  });
  return {id: existing.id};
});

/**
 * Links a file already uploaded to partnership-agreements/{id}/ and
 * deletes the previous one. Input: {id, storagePath, fileName, mimeType,
 * sizeBytes}.
 */
export const setPartnershipAgreementFile = onCall(async (request) => {
  const uid = await adminUid(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const existing = await visibleAgreement(data.id, uid);

  if (!isAgreementFilePath(data.storagePath, existing.id)) {
    throw new HttpsError(
      "invalid-argument", "The file is not in this agreement's folder.",
    );
  }
  const file = getStorage().bucket().file(data.storagePath);
  const [found] = await file.exists();
  if (!found) throw new HttpsError("not-found", "Upload the file first.");

  const previous = existing.get("storagePath");
  await existing.ref.update({
    storagePath: data.storagePath,
    fileName: String(data.fileName ?? "").slice(0, 200) || "signed-file",
    mimeType: String(data.mimeType ?? "").slice(0, 120) ||
      "application/octet-stream",
    sizeBytes: typeof data.sizeBytes === "number" ? data.sizeBytes : null,
    updatedBy: uid,
    updatedAt: FieldValue.serverTimestamp(),
  });

  if (isAgreementFilePath(previous, existing.id) &&
      previous !== data.storagePath) {
    await getStorage().bucket().file(previous).delete({ignoreNotFound: true});
  }
  return {ok: true};
});

/** Deletes an agreement and every file in its folder. Input: {id}. */
export const deletePartnershipAgreement = onCall(async (request) => {
  const uid = await adminUid(request);
  const existing = await visibleAgreement((request.data ?? {}).id, uid);
  await getStorage().bucket()
    .deleteFiles({prefix: `partnership-agreements/${existing.id}/`});
  await existing.ref.delete();
  return {ok: true};
});

/** Platform administrators, for naming who may see a restricted agreement. */
export const listPartnershipAdministrators = onCall(async (request) => {
  await adminUid(request);
  const snapshot = await getFirestore().collection("users")
    .where("platformRole", "==", "platform-admin").get();
  const administrators = snapshot.docs.map((doc) => {
    const user = doc.data();
    const name = String(user.displayName ?? "").trim() ||
      [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
      String(user.email ?? doc.id);
    return {uid: doc.id, name, email: String(user.email ?? "")};
  }).sort((a, b) => a.name.localeCompare(b.name));
  return {administrators};
});
