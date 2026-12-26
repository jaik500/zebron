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
 * Applications, both in the organization's data home:
 *   "pos": Zebron POS, tenants/{organizationId} and its stores with
 *     everything in them;
 *   "assets-inventory": Zebron Assets & Inventory
 *     (organization-data-inventory.ts), with its photos. Not for a Zebron
 *     administrator without a role in the organization, nor for an
 *     administrator the organization keeps out of the application.
 * Read in memory: fine for a shop's data; a very large organization would
 * need a streamed export.
 */
import {FieldValue, Firestore, Timestamp, getFirestore} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import * as logger from "firebase-functions/logger";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {onSchedule} from "firebase-functions/v2/scheduler";
import {strToU8, zipSync} from "fflate";
import {applicationDatabaseFor} from "./organization-data-home";
import {ExportedDocument, exportFiles} from "./organization-data-export-files";
import {ORGANIZATION_ROLE_RANK, loadOrganizationCaller, recordOrganizationEvent} from "./organization-caller";
import {accessOf, effectiveRank} from "./application-access-core";
import {DATA_APPLICATIONS, isDataApplication} from "./organization-data-deletion-policy";
import {ExportedPhotos, readInventory, readInventoryPhotos} from "./organization-data-inventory";

const REGION = "us-central1";
const EXPORT_DAYS = 7;
const ADMIN_RANK = 4;
/** Collections whose documents hold more collections (the POS's stores). */
const CONTAINER_COLLECTIONS = new Set(["stores"]);
/** Refuse a new export while one from the last few minutes is still running. */
const RUNNING_WINDOW_MS = 10 * 60 * 1000;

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

/** The organization's POS data: tenants/{id} and its stores. Its other collections are Assets & Inventory's. */
async function readPos(database: Firestore, organizationId: string): Promise<ExportedDocument[]> {
  const tenant = database.doc(`tenants/${organizationId}`);
  const documents: ExportedDocument[] = [];
  const snapshot = await tenant.get();
  if (snapshot.exists) documents.push({path: tenant.path, data: snapshot.data() ?? {}});
  await readCollection(tenant.collection("stores"), documents);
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
    if (!isDataApplication(application)) {
      throw new HttpsError("invalid-argument", "Only Zebron POS and Assets & Inventory data can be exported for now.");
    }
    const applicationName = DATA_APPLICATIONS[application].name;

    const caller = await loadOrganizationCaller(request, organizationId, ADMIN_RANK, "Only the organization's owners and administrators can export its data.");
    const platform = getFirestore();
    const organizationRef = platform.collection("organizations").doc(organizationId);
    const organizationSnapshot = await organizationRef.get();
    if (!organizationSnapshot.exists) throw new HttpsError("not-found", "Organization not found.");
    const organization = organizationSnapshot.data() ?? {};
    if (application === "assets-inventory") {
      const levels = accessOf(application, (await organizationRef.collection("applications").doc(application).get()).get("access"));
      if (effectiveRank(ORGANIZATION_ROLE_RANK[caller.role] ?? 0, levels) < ADMIN_RANK) {
        throw new HttpsError("permission-denied", "Your organization does not give your role access to all of Assets & Inventory. Ask an owner to export it. (ZINV-ACC-006)");
      }
    }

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
      const inventory = application === "assets-inventory";
      const [documents, photos] = await Promise.all([
        (inventory ? readInventory : readPos)(getFirestore(databaseId), organizationId),
        inventory ? readInventoryPhotos(organizationId, `${application}/photos`) : {files: {}, leftOut: []} as ExportedPhotos,
      ]);
      const photoCount = Object.keys(photos.files).length;
      const organizationName = typeof organization.name === "string" ? organization.name : organizationId;
      const files = exportFiles(documents, {
        application,
        organizationId,
        organizationName,
        databaseId,
        createdAt: now.toISOString(),
        photos: photoCount,
        photosLeftOut: photos.leftOut,
      });
      // Photos are compressed already: stored as they are.
      const zip = zipSync({
        ...Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)])),
        ...Object.fromEntries(Object.entries(photos.files).map(([name, bytes]) => [name, [bytes, {level: 0}] as [Uint8Array, {level: 0}]])),
      }, {level: 6});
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
      await exportRef.set({status: "ready", path, fileName, size: zip.length, counts, documents: documents.length, photos: photoCount, photosLeftOut: photos.leftOut.length, readyAt: FieldValue.serverTimestamp()}, {merge: true});

      await recordOrganizationEvent(organizationId, caller, {
        id: `export_${exportRef.id}`,
        action: "exported",
        entityType: "data_export",
        entityId: exportRef.id,
        entityPath: exportRef.path,
        entityLabel: fileName,
        summary: `${applicationName} data exported (${documents.length} records)`,
        severity: "notice",
      });

      return {exportId: exportRef.id, path, fileName, size: zip.length, documents: documents.length, counts, photos: photoCount, photosLeftOut: photos.leftOut.length, expiresAt: expireAt.toDate().toISOString()};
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
