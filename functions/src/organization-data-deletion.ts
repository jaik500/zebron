/* eslint-disable max-len */
/**
 * Deleting an organization's Zebron POS data (phase 4 of
 * docs/DATA-TENANCY-PLAN.md; the data processing agreement, ZEB-PLT-SEC-003,
 * section 3.8). Rules in organization-data-deletion-policy.ts.
 *
 * posDataDeletion (callable): action "status" (owners and administrators),
 * "request" or "cancel" (owners, or a Zebron platform administrator).
 * A request needs the organization's name typed exactly; it switches the
 * POS off at once (syncPosTenant reads dataDeletions/pos) and keeps the
 * data DELETION_WAIT_DAYS, so it can still be exported or the request
 * cancelled.
 *
 * runDueDataDeletions (daily): deletes tenants/{organizationId} and
 * everything under it in the organization's POS database (and the
 * directory document in the shared database), the organization's export
 * files and their records. The deletion record stays, with the count.
 * Every step is written to the organization's audit log.
 *
 * Zebron Assets & Inventory keeps its data under the same
 * tenants/{organizationId}: when the organization has (or had) that
 * application, only the POS collections of each store go, and the stores
 * (its locations), items and equipment stay.
 *
 * Not covered here: the platform backups (they expire on their own) and
 * the other applications' data (later).
 */
import {FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import * as logger from "firebase-functions/logger";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {onSchedule} from "firebase-functions/v2/scheduler";
import {OrganizationCaller, loadOrganizationCaller, recordOrganizationEvent} from "./organization-caller";
import {applicationDatabaseFor} from "./organization-data-home";
import {confirmsOrganizationName, deleteAfterFrom, deletionDue} from "./organization-data-deletion-policy";
import {POS_DATABASE_ID, syncPosTenant} from "./pos-tenants";

const REGION = "us-central1";
/** What the till keeps under each store (the zebron-pos repository). */
const POS_STORE_COLLECTIONS = ["products", "sales", "stockMovements", "registers", "tillEvents", "dayCloses", "refunds", "settings"];
const ADMIN_RANK = 4;
const OWNER_RANK = 5;

/** What the page shows. */
interface DeletionState {
  status: string;
  requestedAt: string | null;
  requestedByName: string;
  deleteAfter: string | null;
  cancelledAt: string | null;
  deletedAt: string | null;
  documentsDeleted: number | null;
}

const iso = (value: unknown): string | null =>
  value instanceof Timestamp ? value.toDate().toISOString() : null;

/**
 * The deletion record as the page shows it.
 *
 * @param {FirebaseFirestore.DocumentData | undefined} data The record.
 * @return {DeletionState} Its state.
 */
function stateOf(data: FirebaseFirestore.DocumentData | undefined): DeletionState {
  return {
    status: typeof data?.status === "string" ? data.status : "none",
    requestedAt: iso(data?.requestedAt),
    requestedByName: typeof data?.requestedBy?.name === "string" ? data.requestedBy.name : "",
    deleteAfter: iso(data?.deleteAfter),
    cancelledAt: iso(data?.cancelledAt),
    deletedAt: iso(data?.deletedAt),
    documentsDeleted: typeof data?.documentsDeleted === "number" ? data.documentsDeleted : null,
  };
}

const deletionRef = (organizationId: string) =>
  getFirestore().doc(`organizations/${organizationId}/dataDeletions/pos`);

/** The person, as stored on the record. */
const who = (caller: OrganizationCaller) => ({
  uid: caller.uid,
  name: caller.name,
  email: caller.email,
  role: caller.role,
  isPlatformAdmin: caller.isPlatformAdmin,
});

export const posDataDeletion = onCall({region: REGION}, async (request) => {
  const input = (request.data ?? {}) as Record<string, unknown>;
  const organizationId = typeof input.organizationId === "string" ? input.organizationId.trim() : "";
  const action = input.action;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(organizationId)) {
    throw new HttpsError("invalid-argument", "organizationId is required.");
  }
  if (action !== "status" && action !== "request" && action !== "cancel") {
    throw new HttpsError("invalid-argument", "action must be status, request or cancel.");
  }

  const caller = await loadOrganizationCaller(
    request,
    organizationId,
    action === "status" ? ADMIN_RANK : OWNER_RANK,
    action === "status" ?
      "Only the organization's owners and administrators can see this." :
      "Only the organization's owners can delete or keep its data.",
  );
  const ref = deletionRef(organizationId);

  if (action === "status") return stateOf((await ref.get()).data());

  const organization = await getFirestore().doc(`organizations/${organizationId}`).get();
  if (!organization.exists) throw new HttpsError("not-found", "Organization not found.");
  const name = String(organization.get("name") ?? "");
  const eventId = `deletion_${action}_${Date.now()}`;

  if (action === "request") {
    if (!confirmsOrganizationName(input.confirmName, name)) {
      throw new HttpsError("failed-precondition", "Type the organization's name exactly to confirm.");
    }
    const deleteAfter = Timestamp.fromMillis(deleteAfterFrom(Date.now()));
    await getFirestore().runTransaction(async (transaction) => {
      const current = (await transaction.get(ref)).data();
      if (current?.status === "scheduled" || current?.status === "running" || current?.status === "failed") {
        throw new HttpsError("already-exists", "A deletion is already scheduled.");
      }
      transaction.set(ref, {
        application: "pos",
        status: "scheduled",
        requestedBy: who(caller),
        requestedAt: FieldValue.serverTimestamp(),
        deleteAfter,
        cancelledAt: null,
        cancelledBy: null,
        deletedAt: null,
        documentsDeleted: null,
      });
    });
    await syncPosTenant(organizationId);
    await recordOrganizationEvent(organizationId, caller, {
      id: eventId,
      action: "requested",
      entityType: "data_deletion",
      entityId: "pos",
      entityPath: ref.path,
      entityLabel: "Zebron POS data",
      summary: `Deletion of all Zebron POS data scheduled for ${deleteAfter.toDate().toISOString().slice(0, 10)}; the POS is switched off`,
      severity: "critical",
    });
  } else {
    await getFirestore().runTransaction(async (transaction) => {
      const current = (await transaction.get(ref)).data();
      if (current?.status !== "scheduled" && current?.status !== "failed") {
        throw new HttpsError("failed-precondition", "There is no scheduled deletion to cancel.");
      }
      transaction.set(ref, {status: "cancelled", cancelledAt: FieldValue.serverTimestamp(), cancelledBy: who(caller)}, {merge: true});
    });
    await syncPosTenant(organizationId);
    await recordOrganizationEvent(organizationId, caller, {
      id: eventId,
      action: "cancelled",
      entityType: "data_deletion",
      entityId: "pos",
      entityPath: ref.path,
      entityLabel: "Zebron POS data",
      summary: "Deletion of the Zebron POS data cancelled; the POS is switched back on if the application is active",
      severity: "notice",
    });
  }
  return stateOf((await ref.get()).data());
});

/**
 * Deletes one organization's POS data now (used by the daily job).
 *
 * @param {string} organizationId The organization.
 * @return {Promise<number>} How many documents were deleted.
 */
async function deletePosData(organizationId: string): Promise<number> {
  const platform = getFirestore();
  const organization = (await platform.doc(`organizations/${organizationId}`).get()).data();
  const dataHome = applicationDatabaseFor("pos", organization);
  let deleted = 0;
  const writer = getFirestore(dataHome).bulkWriter();
  writer.onWriteResult(() => {
    deleted++;
  });
  const tenant = getFirestore(dataHome).doc(`tenants/${organizationId}`);
  const inventory = await platform.doc(`organizations/${organizationId}/applications/assets-inventory`).get();
  if (inventory.exists) {
    for (const store of (await tenant.collection("stores").get()).docs) {
      for (const name of POS_STORE_COLLECTIONS) await getFirestore(dataHome).recursiveDelete(store.ref.collection(name), writer);
    }
    await writer.close();
  } else {
    await getFirestore(dataHome).recursiveDelete(tenant, writer);
  }
  if (!inventory.exists && dataHome !== POS_DATABASE_ID) {
    // The directory document in the shared database (it holds no sales).
    await getFirestore(POS_DATABASE_ID).doc(`tenants/${organizationId}`).delete();
  }

  // Export files still kept (they hold the same data) and their records.
  await getStorage().bucket().deleteFiles({prefix: `organizations/${organizationId}/exports/`});
  const exports = await platform.collection(`organizations/${organizationId}/dataExports`).get();
  await Promise.all(exports.docs.map((document) => document.ref.delete()));
  return deleted;
}

/** Every day: carry out the deletions whose waiting period is over. */
export const runDueDataDeletions = onSchedule(
  {region: REGION, schedule: "20 4 * * *", timeZone: "America/New_York", timeoutSeconds: 540, memory: "1GiB"},
  async () => {
    const now = Date.now();
    const candidates = await getFirestore()
      .collectionGroup("dataDeletions")
      .where("deleteAfter", "<=", Timestamp.fromMillis(now))
      .get();
    for (const document of candidates.docs) {
      const data = document.data();
      const deleteAfter = data.deleteAfter instanceof Timestamp ? data.deleteAfter.toMillis() : undefined;
      if (document.id !== "pos" || !deletionDue({status: data.status, deleteAfterMs: deleteAfter}, now)) continue;
      const organizationId = document.ref.parent.parent?.id;
      if (!organizationId) continue;

      await document.ref.set({status: "running", startedAt: FieldValue.serverTimestamp()}, {merge: true});
      try {
        const count = await deletePosData(organizationId);
        await document.ref.set({status: "deleted", deletedAt: FieldValue.serverTimestamp(), documentsDeleted: count}, {merge: true});
        await syncPosTenant(organizationId);
        await recordOrganizationEvent(organizationId, null, {
          id: `deletion_done_${document.ref.id}_${now}`,
          action: "deleted",
          entityType: "data_deletion",
          entityId: "pos",
          entityPath: document.ref.path,
          entityLabel: "Zebron POS data",
          summary: `All Zebron POS data deleted (${count} records), with the export files`,
          severity: "critical",
        });
        logger.info("POS data deleted", {organizationId, count});
      } catch (error) {
        logger.error("POS data deletion failed; it will be retried tomorrow", {organizationId, error});
        await document.ref.set({status: "failed", failedAt: FieldValue.serverTimestamp()}, {merge: true});
      }
    }
  },
);
