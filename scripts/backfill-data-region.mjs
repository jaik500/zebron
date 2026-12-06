/**
 * One-time backfill for the data tenancy plan (docs/DATA-TENANCY-PLAN.md):
 *
 * - organizations/{id}.dataRegion, from the country, where it is missing
 *   (new organizations get it when provisioned; it never changes after);
 * - zebron-pos database, tenants/{id}: dataRegion and dataHome, for every
 *   organization that has a POS tenant (the till reads dataHome there).
 *
 * Uses the compiled rules of functions/src/organization-data-home.ts: run
 * `npm --prefix functions run build` first.
 *
 * Usage (from the project root):
 *   GCLOUD_PROJECT=zebron-staging node scripts/backfill-data-region.mjs            # dry run, staging
 *   GCLOUD_PROJECT=zebron-staging node scripts/backfill-data-region.mjs --apply    # staging
 *   node scripts/backfill-data-region.mjs --apply                                  # production
 */
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore, Firestore, FieldValue } from "firebase-admin/firestore";

const require = createRequire(import.meta.url);
const { applicationDatabaseFor, dataRegionFor, savedDataRegion } = require("../functions/lib/organization-data-home.js");

const PROJECT_ID = process.env.GCLOUD_PROJECT || "zebron-2b49f";
const APPLY = process.argv.includes("--apply");
const POS_DATABASE_ID = "zebron-pos";

/** Production: the key file; staging: the gcloud sign-in (as in scripts/lib/seed-resources.mjs). */
function open(databaseId) {
  if (PROJECT_ID !== "zebron-staging") {
    return databaseId === "(default)" ? getFirestore() : getFirestore(databaseId);
  }
  const { OAuth2Client, GoogleAuth } = createRequire(require.resolve("google-gax"))("google-auth-library");
  const authClient = new OAuth2Client();
  authClient.setCredentials({ access_token: execSync("gcloud auth print-access-token", { encoding: "utf8", shell: true }).trim() });
  return new Firestore({ projectId: PROJECT_ID, databaseId, auth: new GoogleAuth({ authClient, projectId: PROJECT_ID }) });
}

if (PROJECT_ID !== "zebron-staging") initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID });
const platform = open("(default)");
const pos = open(POS_DATABASE_ID);

console.log(`${APPLY ? "Writing" : "Dry run:"} data regions in ${PROJECT_ID}\n`);
const organizations = await platform.collection("organizations").get();
const tenants = new Set((await pos.collection("tenants").get()).docs.map((doc) => doc.id));
let regions = 0;
let homes = 0;

for (const organization of organizations.docs) {
  const data = organization.data();
  let region = savedDataRegion(data.dataRegion);
  if (!region) {
    region = dataRegionFor(data.country);
    regions++;
    console.log(`  region    ${organization.id}  ${data.name ?? ""} → ${region} (country ${data.country ?? "none"})`);
    if (APPLY) await organization.ref.set({ dataRegion: region }, { merge: true });
  }
  if (tenants.has(organization.id)) {
    const dataHome = applicationDatabaseFor("pos", data);
    homes++;
    console.log(`  pos       ${organization.id}  dataHome ${dataHome}, region ${region}`);
    if (APPLY) {
      await pos.doc(`tenants/${organization.id}`).set({ dataRegion: region, dataHome, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    }
  }
}

console.log(`\n${organizations.size} organizations: ${regions} region(s) ${APPLY ? "set" : "to set"}, ${homes} POS tenant(s) ${APPLY ? "updated" : "to update"}.`);
if (!APPLY) console.log("Nothing written. Add --apply to write.");
