/* eslint-disable max-len */
/**
 * Deleting an organization's Zebron POS or Assets & Inventory data (phase 4 of
 * docs/DATA-TENANCY-PLAN.md; the data processing agreement, ZEB-PLT-SEC-003,
 * section 3.8). Rules in organization-data-deletion-policy.ts.
 *
 * posDataDeletion (callable; application "pos", also when it is left out, or
 * "assets-inventory"): action "status" (owners and administrators),
 * "request" or "cancel" (owners, or a Zebron platform administrator).
 * A request needs the organization's name typed exactly; it switches the
 * application off at once (syncPosTenant reads dataDeletions) and keeps the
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
 * tenants/{organizationId}: while there is data of it, deleting the POS data
 * takes only the till's own collections of each store. The stores (its
 * locations), items, equipment, products and stock history stay. The other
 * way round, deleting the Assets & Inventory data keeps the stores, products
 * and stock history the till works with (organization-data-inventory.ts).
 * Whichever is deleted last takes the rest, except the schools of Zebron
 * EduCore (tenants/{organizationId}/schools), which neither ever touches.
 *
 * Not covered here: the platform backups (they expire on their own) and
 * the other applications' data (later).
 */
import {FieldValue, Firestore, Timestamp, getFirestore} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import * as logger from "firebase-functions/logger";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {onSchedule} from "firebase-functions/v2/scheduler";
import {OrganizationCaller, loadOrganizationCaller, recordOrganizationEvent} from "./organization-caller";
import {applicationDatabaseFor} from "./organization-data-home";
import {
  DATA_APPLICATIONS, DataApplicationId, confirmsOrganizationName, deleteAfterFrom, deletionDue, isDataApplication, posCollectionsToDelete,
} from "./organization-data-deletion-policy";
import {deleteInventory, hasInventoryData, hasSchools, productPictureFolder} from "./organization-data-inventory";
import {POS_DATABASE_ID, syncPosTenant} from "./pos-tenants";
import {deleteShopPages} from "./shop-orders/shop-setup";

const REGION = "us-central1";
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

const deletionRef = (organizationId: string, application: DataApplicationId) =>
  getFirestore().doc(`organizations/${organizationId}/dataDeletions/${application}`);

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
  const application = input.application === undefined ? "pos" : input.application;
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(organizationId)) {
    throw new HttpsError("invalid-argument", "organizationId is required.");
  }
  if (action !== "status" && action !== "request" && action !== "cancel") {
    throw new HttpsError("invalid-argument", "action must be status, request or cancel.");
  }
  if (!isDataApplication(application)) {
    throw new HttpsError("invalid-argument", "The data of this application cannot be deleted here.");
  }
  const {name: applicationName, off} = DATA_APPLICATIONS[application];

  const caller = await loadOrganizationCaller(
    request,
    organizationId,
    action === "status" ? ADMIN_RANK : OWNER_RANK,
    action === "status" ?
      "Only the organization's owners and administrators can see this." :
      "Only the organization's owners can delete or keep its data.",
  );
  const ref = deletionRef(organizationId, application);

  if (action === "status") return stateOf((await ref.get()).data());

  const organization = await getFirestore().doc(`organizations/${organizationId}`).get();
  if (!organization.exists) throw new HttpsError("not-found", "Organization not found.");
  const name = String(organization.get("name") ?? "");
  const eventId = `deletion_${action}_${application}_${Date.now()}`;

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
        application,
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
      entityId: application,
      entityPath: ref.path,
      entityLabel: `${applicationName} data`,
      summary: `Deletion of all ${applicationName} data scheduled for ${deleteAfter.toDate().toISOString().slice(0, 10)}; ${off}`,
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
      entityId: application,
      entityPath: ref.path,
      entityLabel: `${applicationName} data`,
      summary: `Deletion of the ${applicationName} data cancelled; it is switched back on if the application is active`,
      severity: "notice",
    });
  }
  return stateOf((await ref.get()).data());
});

/**
 * Deletes one organization's data of an application now (used by the daily job).
 *
 * @param {string} organizationId The organization.
 * @param {DataApplicationId} application Whose data.
 * @return {Promise<number>} How many documents were deleted.
 */
async function deleteApplicationData(organizationId: string, application: DataApplicationId): Promise<number> {
  const platform = getFirestore();
  const organization = (await platform.doc(`organizations/${organizationId}`).get()).data();
  const dataHome = applicationDatabaseFor("pos", organization);
  const {deleted, everything, schools} = application === "pos" ?
    await deletePos(getFirestore(dataHome), organizationId) :
    await deleteInventory(getFirestore(dataHome), organizationId, await posInUse(organizationId));
  if (everything && !schools && dataHome !== POS_DATABASE_ID) {
    // The directory document in the shared database (it holds no records).
    await getFirestore(POS_DATABASE_ID).doc(`tenants/${organizationId}`).delete();
  }

  // The till and the stock pages show the same pictures: they go with the last of the two.
  if (everything) await getStorage().bucket().deleteFiles({prefix: productPictureFolder(organizationId)});

  // Export files still kept (they hold the same data) and their records.
  await getStorage().bucket().deleteFiles({prefix: `organizations/${organizationId}/exports/`});
  const exports = await platform.collection(`organizations/${organizationId}/dataExports`).get();
  await Promise.all(exports.docs.map((document) => document.ref.delete()));
  return deleted;
}

/** Zebron POS is one of the organization's applications (on or suspended), and its data was not deleted. */
async function posInUse(organizationId: string): Promise<boolean> {
  const [entitlement, deletion] = await getFirestore().getAll(
    getFirestore().doc(`organizations/${organizationId}/applications/pos`), deletionRef(organizationId, "pos"));
  return entitlement.exists && deletion.get("status") !== "deleted";
}

/** The till's data. While there is data of Assets & Inventory, what both share stays. */
async function deletePos(database: Firestore, organizationId: string): Promise<{deleted: number; everything: boolean; schools: boolean}> {
  let deleted = 0;
  const writer = database.bulkWriter();
  writer.onWriteResult(() => {
    deleted++;
  });
  const tenant = database.doc(`tenants/${organizationId}`);
  await deleteShopPages(organizationId);
  const [everything, schools] = [!await hasInventoryData(tenant), await hasSchools(tenant)];
  if (everything) {
    await database.recursiveDelete(schools ? tenant.collection("stores") : tenant, writer);
  } else {
    for (const store of (await tenant.collection("stores").get()).docs) {
      for (const name of posCollectionsToDelete()) await database.recursiveDelete(store.ref.collection(name), writer);
    }
  }
  await writer.close();
  return {deleted, everything, schools};
}

const millis = (value: unknown): number | undefined => (value instanceof Timestamp ? value.toMillis() : undefined);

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
      const application = document.id;
      if (!isDataApplication(application) ||
        !deletionDue({status: data.status, deleteAfterMs: millis(data.deleteAfter), startedAtMs: millis(data.startedAt)}, now)) continue;
      const organizationId = document.ref.parent.parent?.id;
      if (!organizationId) continue;
      const {name} = DATA_APPLICATIONS[application];

      await document.ref.set({status: "running", startedAt: FieldValue.serverTimestamp()}, {merge: true});
      try {
        const count = await deleteApplicationData(organizationId, application);
        await document.ref.set({status: "deleted", deletedAt: FieldValue.serverTimestamp(), documentsDeleted: count}, {merge: true});
        await syncPosTenant(organizationId);
        await recordOrganizationEvent(organizationId, null, {
          id: `deletion_done_${application}_${now}`,
          action: "deleted",
          entityType: "data_deletion",
          entityId: application,
          entityPath: document.ref.path,
          entityLabel: `${name} data`,
          summary: `All ${name} data deleted (${count} records), with the export files`,
          severity: "critical",
        });
        logger.info("Application data deleted", {organizationId, application, count});
      } catch (error) {
        logger.error("Application data deletion failed; it will be retried tomorrow", {organizationId, application, error});
        await document.ref.set({status: "failed", failedAt: FieldValue.serverTimestamp()}, {merge: true});
      }
    }
  },
);
