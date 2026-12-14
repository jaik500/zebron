/**
 * One-off backfill for member-made Groups (December 2026).
 *
 * Groups live in communities/{id} with kind "group"; the Communities page
 * lists kind "community". Communities made before groups existed have no
 * kind: this script sets kind "community" on them. (Admin → Communities →
 * "Add them" does the same, and the page reads the whole collection until
 * one community is tagged, so nothing breaks if it runs late.)
 *
 * Usage (from the project root, same credentials as the other scripts):
 *   node scripts/backfill-community-kind.mjs            # dry run
 *   node scripts/backfill-community-kind.mjs --apply
 */
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const PROJECT_ID = process.env.GCLOUD_PROJECT || "zebron-2b49f";
const APPLY = process.argv.includes("--apply");

initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID });
const db = getFirestore();

const snapshot = await db.collection("communities").get();
const missing = snapshot.docs.filter((doc) => !doc.get("kind"));
console.log(`${PROJECT_ID}: ${snapshot.size} documents, ${missing.length} without kind.`);
for (const doc of missing) console.log(`  ${doc.id} (${doc.get("name") ?? ""})`);

if (!APPLY) {
  console.log("Dry run. Run again with --apply to set kind \"community\".");
  process.exit(0);
}
const batch = db.batch();
missing.forEach((doc) => batch.update(doc.ref, { kind: "community" }));
if (missing.length) await batch.commit();
console.log(`Set kind "community" on ${missing.length} communities.`);
