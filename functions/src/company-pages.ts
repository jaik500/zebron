import "./firebase-admin";

import {FieldPath, FieldValue, getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {onCall} from "firebase-functions/v2/https";
import {onDocumentWritten} from "firebase-functions/v2/firestore";

import {companyPageFrom, samePage} from "./company-page-policy";
import {requirePlatformAdministrator} from "./platform-admin-authorization";
import {recordCompanyPageListed} from "./rewards";

/**
 * Company pages (/companies/:slug): companyPages/{organizationId} is the
 * public copy of an organization (company-page-policy.ts). Written only
 * here; the rules let everyone read listed pages and nobody write.
 */
const PAGES = "companyPages";

/**
 * Brings one organization's page up to date: writes it when it changed,
 * deletes it when the organization is gone or has no name or slug.
 * @param {string} organizationId The organization.
 * @return {Promise<boolean>} True when it wrote or deleted.
 */
async function syncCompanyPage(organizationId: string): Promise<boolean> {
  const db = getFirestore();
  const [organization, branding, stored] = await Promise.all([
    db.doc(`organizations/${organizationId}`).get(),
    db.doc(`organizations/${organizationId}/settings/branding`).get(),
    db.doc(`${PAGES}/${organizationId}`).get(),
  ]);
  const page = companyPageFrom(organization.data(), branding.data());
  if (!page) {
    if (!stored.exists) return false;
    await stored.ref.delete();
    return true;
  }
  if (samePage(stored.data(), page)) return false;
  await stored.ref.set({...page, updatedAt: FieldValue.serverTimestamp()});
  // Newly listed (approved by Zebron): company-page points for the owner.
  if (page.listed && stored.get("listed") !== true) {
    await recordCompanyPageListed(organizationId, organization.get("ownerUserId"), page.country);
  }
  return true;
}

/** An organization was created, changed or deleted. */
export const companyPageOnOrganization = onDocumentWritten(
  "organizations/{organizationId}",
  async (event) => {
    try {
      await syncCompanyPage(event.params.organizationId);
    } catch (error) {
      logger.error("Company page sync failed",
        {organizationId: event.params.organizationId, error});
    }
  },
);

/** An organization's logo changed (Settings → Branding). */
export const companyPageOnBranding = onDocumentWritten(
  "organizations/{organizationId}/settings/branding",
  async (event) => {
    try {
      await syncCompanyPage(event.params.organizationId);
    } catch (error) {
      logger.error("Company page sync failed",
        {organizationId: event.params.organizationId, error});
    }
  },
);

/**
 * Platform administrators: writes every organization's page (for
 * organizations that existed before company pages, and after a change to
 * company-page-policy.ts). Returns how many were read and changed.
 */
export const rebuildCompanyPages = onCall(
  {timeoutSeconds: 540, memory: "512MiB"},
  async (request) => {
    await requirePlatformAdministrator(request);
    const db = getFirestore();
    let read = 0;
    let changed = 0;
    let last: string | null = null;
    for (;;) {
      let page = db.collection("organizations")
        .orderBy(FieldPath.documentId()).limit(200);
      if (last) page = page.startAfter(last);
      const snapshot = await page.get();
      if (snapshot.empty) break;
      for (const doc of snapshot.docs) {
        read++;
        if (await syncCompanyPage(doc.id)) changed++;
      }
      last = snapshot.docs[snapshot.docs.length - 1].id;
    }
    // Pages left behind by organizations that no longer exist.
    const pages = await db.collection(PAGES).select().get();
    for (const doc of pages.docs) {
      if (!(await db.doc(`organizations/${doc.id}`).get()).exists) {
        await doc.ref.delete();
        changed++;
      }
    }
    logger.info("Company pages rebuilt", {read, changed});
    return {read, changed};
  },
);
