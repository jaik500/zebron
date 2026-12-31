import "./firebase-admin";

import {FieldValue, getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {onDocumentWritten} from "firebase-functions/v2/firestore";

/**
 * Company follows (network plan 2b): members write
 * companyFollows/{uid}_{slug} themselves (firestore.rules); this keeps
 * companyStats/{slug}.followers, the count everyone reads on the company
 * page. One count query per follow or unfollow, so the number is always
 * exact.
 */
export const companyFollowCount = onDocumentWritten(
  "companyFollows/{followId}",
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    const slug = String(after?.slug ?? before?.slug ?? "");
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(slug)) return;
    try {
      const db = getFirestore();
      const counted = await db.collection("companyFollows")
        .where("slug", "==", slug).count().get();
      await db.doc(`companyStats/${slug}`).set({
        followers: counted.data().count,
        updatedAt: FieldValue.serverTimestamp(),
        // The company's review stars are kept in the same document (reviews.ts).
      }, {merge: true});
    } catch (error) {
      logger.error("Company follower count failed", {slug, error});
    }
  },
);
