/* eslint-disable max-len */
/**
 * employeeRetentionCleanup (ZEB-PLT-ARC-004 §6 and §9.3): once a day,
 * deletes employee records 5 years after employment ended (`deleteAfter`,
 * set by employeeAction 'end'), with their documents (records and Storage
 * files) and checklist (on the record), and writes an entry in the
 * organization's audit log.
 *
 * Cheap: one collection-group query on deleteAfter (firestore.indexes.json,
 * fieldOverrides "employees"), usually empty. Up to 200 records a day.
 */
import { Timestamp, getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import * as logger from "firebase-functions/logger";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { recordOrganizationEvent } from "./organization-caller";
import { employeeDocumentFolder, retentionDue } from "./employees-core";
import { forgetEmployee } from "./inventory/inventory-employees";

const REGION = "us-central1";
const BATCH = 200;
const millis = (value: unknown): number | null => (value instanceof Timestamp ? value.toMillis() : null);

export const employeeRetentionCleanup = onSchedule(
  { region: REGION, schedule: "40 4 * * *", timeZone: "America/New_York", timeoutSeconds: 540 },
  async () => {
    const now = Date.now();
    const db = getFirestore();
    const due = await db.collectionGroup("employees").where("deleteAfter", "<=", Timestamp.fromMillis(now)).limit(BATCH).get();
    let deleted = 0;
    for (const doc of due.docs) {
      const data = doc.data();
      if (!retentionDue({ endDate: millis(data.endDate), deleteAfter: millis(data.deleteAfter) }, now)) continue;
      const organizationId = doc.ref.parent.parent?.id;
      if (!organizationId) continue;
      try {
        await getStorage().bucket().deleteFiles({ prefix: employeeDocumentFolder(organizationId, doc.id), force: true });
        // First the name in Assets & Inventory; if that fails, the record stays and is retried tomorrow.
        await forgetEmployee(organizationId, doc.id);
        await db.recursiveDelete(doc.ref);
        if (typeof data.applicationId === "string" && data.applicationId) {
          await db.collection("jobApplications").doc(data.applicationId).update({ employeeId: null }).catch(() => undefined);
        }
        await recordOrganizationEvent(organizationId, null, {
          id: `employee_${doc.id}_retention_deleted_${now}`,
          action: "deleted",
          entityType: "employee",
          entityId: doc.id,
          entityPath: doc.ref.path,
          entityLabel: String(data.name ?? ""),
          summary: `Employee record deleted 5 years after employment ended, with its documents and checklist: ${data.name ?? ""}`,
          severity: "notice",
        });
        deleted++;
      } catch (error) {
        logger.error("Employee retention clean-up failed for one record; it will be retried tomorrow", { path: doc.ref.path, error });
      }
    }
    if (deleted) logger.info("Employee records deleted by the retention clean-up", { deleted });
  },
);
