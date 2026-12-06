/* eslint-disable max-len */
/**
 * Organization data export (phase 4 of docs/DATA-TENANCY-PLAN.md; promised
 * in the data processing agreement, ZEB-PLT-SEC-003, section 3.8).
 *
 * exportOrganizationData (callable; organization owners and administrators,
 * or a Zebron platform administrator): reads every document the
 * organization has in an application's database, zips them (JSON + one CSV
 * per kind of record + README, organization-data-export-files.ts) and
 * stores the zip at
 *   organizations/{organizationId}/exports/{exportId}/{fileName}
 * in the default Storage bucket, which only the organization's owners and
 * administrators (and platform administrators) can read (storage.rules).
 * Each export is recorded in organizations/{id}/dataExports/{exportId} and
 * in the organization's audit log. Files are deleted after
 * EXPORT_DAYS by deleteExpiredOrganizationExports.
 *
 * Applications: "pos" (Zebron POS: tenants/{organizationId} and everything
 * under it, in the organization's data home). Read in memory: fine for a
 * shop's data; a very large organization would need a streamed export.
 */
import {FieldValue, Firestore, Timestamp, getFirestore} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import * as logger from "firebase-functions/logger";
import {CallableRequest, HttpsError, onCall} from "firebase-functions/v2/https";
import {onSchedule} from "firebase-functions/v2/scheduler";
import {strToU8, zipSync} from "fflate";
import {applicationDatabaseFor} from "./organization-data-home";
import {ExportedDocument, exportFiles} from "./organization-data-export-files";
import {isPlatformAdministrator} from "./platform-admin-authorization";

const REGION = "us-central1";
const EXPORT_DAYS = 7;
const ADMIN_RANK = 4;
const AUDIT_RETENTION_DAYS = 730;
const ROLE_RANK: Record<string, number> = {
  org_member: 1,
  org_staff: 2,
  org_manager: 3,
  org_admin: 4,
  org_owner: 5,
};
/** Collections whose documents hold more collections (the POS's stores). */
const CONTAINER_COLLECTIONS = new Set(["stores"]);
/** Refuse a new export while one from the last few minutes is still running. */
const RUNNING_WINDOW_MS = 10 * 60 * 1000;

interface Caller {
  uid: string;
  name: string;
  email: string;
  role: string;
  isPlatformAdmin: boolean;
}

/**
 * The signed-in caller, refused unless an owner or administrator of the
 * organization, or a Zebron platform administrator.
 *
 * @param {CallableRequest<unknown>} request The call.
 * @param {string} organizationId The organization.
 * @return {Promise<Caller>} The caller.
 */
async function loadCaller(request: CallableRequest<unknown>, organizationId: string): Promise<Caller> {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "You must be signed in.");
  const db = getFirestore();
  const [isPlatformAdmin, profile, membership] = await Promise.all([
    isPlatformAdministrator(request),
    db.collection("users").doc(uid).get(),
    db.collection("organizationMemberships").doc(`${uid}_${organizationId}`).get(),
  ]);
  const member = membership.data();
  const role = membership.exists && member?.active === true && typeof member.role === "string" ? member.role : "";
  if (!isPlatformAdmin && (ROLE_RANK[role] ?? 0) < ADMIN_RANK) {
    throw new HttpsError("permission-denied", "Only the organization's owners and administrators can export its data.");
  }
  const data = profile.data() ?? {};
  const name = [data.displayName, [data.firstName, data.lastName].filter(Boolean).join(" ")]
    .find((value) => typeof value === "string" && value.trim()) as string | undefined;
  return {
    uid,
    name: name?.trim() || String(request.auth?.token.name ?? ""),
    email: String(data.email ?? request.auth?.token.email ?? "").toLowerCase(),
    role,
    isPlatformAdmin,
  };
}

/** Every document of a collection, and of the collections inside container documents. */
async function readCollection(
  collection: FirebaseFirestore.CollectionReference,
  out: ExportedDocument[],
): Promise<void> {
  const snapshot = await collection.get();
  for (const document of snapshot.docs) {
    out.push({path: document.ref.path, data: document.data()});
  }
  if (!CONTAINER_COLLECTIONS.has(collection.id)) return;
  for (const document of snapshot.docs) {
    for (const child of await document.ref.listCollections()) {
      await readCollection(child, out);
    }
  }
}

/** The organization's POS data: tenants/{id} and everything under it. */
async function readPos(database: Firestore, organizationId: string): Promise<ExportedDocument[]> {
  const tenant = database.doc(`tenants/${organizationId}`);
  const documents: ExportedDocument[] = [];
  const snapshot = await tenant.get();
  if (snapshot.exists) documents.push({path: tenant.path, data: snapshot.data() ?? {}});
  for (const collection of await tenant.listCollections()) {
    await readCollection(collection, documents);
  }
  return documents;
}

export const exportOrganizationData = onCall(
  {region: REGION, timeoutSeconds: 540, memory: "1GiB"},
  async (request) => {
    const input = (request.data ?? {}) as Record<string, unknown>;
    const organizationId = typeof input.organizationId === "string" ? input.organizationId.trim() : "";
    const application = input.application === undefined ? "pos" : input.application;
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(organizationId)) {
      throw new HttpsError("invalid-argument", "organizationId is required.");
    }
    if (application !== "pos") {
      throw new HttpsError("invalid-argument", "Only Zebron POS data can be exported for now.");
    }

    const caller = await loadCaller(request, organizationId);
    const platform = getFirestore();
    const organizationRef = platform.collection("organizations").doc(organizationId);
    const organizationSnapshot = await organizationRef.get();
    if (!organizationSnapshot.exists) throw new HttpsError("not-found", "Organization not found.");
    const organization = organizationSnapshot.data() ?? {};

    const exports = organizationRef.collection("dataExports");
    const recent = await exports.where("status", "==", "running").get();
    if (recent.docs.some((document) => {
      const started = document.get("createdAt") as Timestamp | undefined;
      return started && Date.now() - started.toMillis() < RUNNING_WINDOW_MS;
    })) {
      throw new HttpsError("resource-exhausted", "An export is already being prepared. Try again in a few minutes.");
    }

    const exportRef = exports.doc();
    const databaseId = applicationDatabaseFor("pos", organization);
    const now = new Date();
    const expireAt = Timestamp.fromMillis(now.getTime() + EXPORT_DAYS * 24 * 60 * 60 * 1000);
    const requestedBy = {uid: caller.uid, name: caller.name, email: caller.email, role: caller.role, isPlatformAdmin: caller.isPlatformAdmin};
    await exportRef.set({application, databaseId, status: "running", requestedBy, createdAt: FieldValue.serverTimestamp(), expireAt});

    try {
      const documents = await readPos(getFirestore(databaseId), organizationId);
      const organizationName = typeof organization.name === "string" ? organization.name : organizationId;
      const files = exportFiles(documents, {
        application,
        organizationId,
        organizationName,
        databaseId,
        createdAt: now.toISOString(),
      });
      const zip = zipSync(Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)])), {level: 6});
      const day = now.toISOString().slice(0, 10);
      const fileName = `zebron-${application}-export-${day}.zip`;
      const path = `organizations/${organizationId}/exports/${exportRef.id}/${fileName}`;
      await getStorage().bucket().file(path).save(Buffer.from(zip), {
        contentType: "application/zip",
        resumable: false,
        metadata: {contentDisposition: `attachment; filename="${fileName}"`, cacheControl: "private, no-store"},
      });

      const counts: Record<string, number> = {};
      for (const document of documents) {
        const kind = document.path.split("/").slice(-2)[0];
        counts[kind] = (counts[kind] ?? 0) + 1;
      }
      await exportRef.set({status: "ready", path, fileName, size: zip.length, counts, documents: documents.length, readyAt: FieldValue.serverTimestamp()}, {merge: true});

      await organizationRef.collection("auditLogs").doc(`export_${exportRef.id}`).set({
        organizationId,
        eventId: `export_${exportRef.id}`,
        occurredAt: Timestamp.fromDate(now),
        recordedAt: FieldValue.serverTimestamp(),
        expireAt: Timestamp.fromMillis(now.getTime() + AUDIT_RETENTION_DAYS * 24 * 60 * 60 * 1000),
        action: "exported",
        entityType: "data_export",
        entityId: exportRef.id,
        entityPath: exportRef.path,
        entityLabel: fileName,
        summary: `Zebron POS data exported (${documents.length} records)`,
        source: caller.isPlatformAdmin && !caller.role ? "platform" : "organization",
        actorType: "user",
        actorId: caller.uid,
        actorName: caller.name,
        actorEmail: caller.email,
        actorRole: caller.role || (caller.isPlatformAdmin ? "platform_admin" : ""),
        changedFields: [],
        changes: [],
        severity: "notice",
      });

      return {exportId: exportRef.id, path, fileName, size: zip.length, documents: documents.length, counts, expiresAt: expireAt.toDate().toISOString()};
    } catch (error) {
      logger.error("Organization export failed", {organizationId, exportId: exportRef.id, error});
      await exportRef.set({status: "failed", failedAt: FieldValue.serverTimestamp()}, {merge: true});
      throw new HttpsError("internal", "The export could not be prepared. Please try again.");
    }
  },
);

/** Every day: delete exports older than EXPORT_DAYS (file and record). */
export const deleteExpiredOrganizationExports = onSchedule(
  {region: REGION, schedule: "40 3 * * *", timeZone: "America/New_York", timeoutSeconds: 300},
  async () => {
    const expired = await getFirestore()
      .collectionGroup("dataExports")
      .where("expireAt", "<=", Timestamp.now())
      .limit(500)
      .get();
    const bucket = getStorage().bucket();
    for (const document of expired.docs) {
      const path = document.get("path");
      if (typeof path === "string" && path.startsWith("organizations/")) {
        await bucket.file(path).delete({ignoreNotFound: true});
      }
      await document.ref.delete();
    }
    logger.info(`Deleted ${expired.size} expired organization exports.`);
  },
);
