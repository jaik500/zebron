/**
 * Copies the motto, first photo and school rules of every page "About our
 * school" to the schools of its organization (zebron-pos database,
 * tenants/{org}/schools/{school}.about). aboutPageAction does it at every
 * publication; this is for rules published before EduCore's home showed them
 * (2 January 2027). Running it again changes nothing.
 *
 * Uses the compiled functions: run `npm --prefix functions run build` first,
 * and deploy the functions before --apply.
 *
 * Usage (from the project root):
 *   GCLOUD_PROJECT=zebron-staging node scripts/backfill-educore-about.mjs            # dry run, staging
 *   GCLOUD_PROJECT=zebron-staging node scripts/backfill-educore-about.mjs --apply    # staging
 *   node scripts/backfill-educore-about.mjs [--apply]                                # production
 */
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { isDeepStrictEqual } from "node:util";
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore, Firestore } from "firebase-admin/firestore";

const require = createRequire(import.meta.url);
const { aboutCopy } = require("../functions/lib/educore/educore-home-core.js");

const PROJECT_ID = process.env.GCLOUD_PROJECT || "zebron-2b49f";
const APPLY = process.argv.includes("--apply");

/** Production: the key file; staging: the gcloud sign-in (as in backfill-data-region.mjs). */
function open(databaseId) {
  if (PROJECT_ID !== "zebron-staging") return databaseId === "(default)" ? getFirestore() : getFirestore(databaseId);
  const { OAuth2Client, GoogleAuth } = createRequire(require.resolve("google-gax"))("google-auth-library");
  const authClient = new OAuth2Client();
  authClient.setCredentials({ access_token: execSync("gcloud auth print-access-token", { encoding: "utf8", shell: true }).trim() });
  return new Firestore({ projectId: PROJECT_ID, databaseId, auth: new GoogleAuth({ authClient, projectId: PROJECT_ID }) });
}

if (PROJECT_ID !== "zebron-staging") initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID });
const platform = open("(default)");
const business = open("zebron-pos");

console.log(`${APPLY ? "Writing" : "Dry run:"} About our school → schools in ${PROJECT_ID}\n`);
const tenants = await business.collection("tenants").where("educore", "==", true).get();
let changed = 0;
for (const tenant of tenants.docs) {
  const [view, schools] = await Promise.all([platform.doc(`organizations/${tenant.id}/aboutViews/staff`).get(), tenant.ref.collection("schools").get()]);
  const about = aboutCopy(view.data());
  for (const school of schools.docs) {
    if (isDeepStrictEqual(school.get("about"), about)) continue;
    changed++;
    const count = (text) => text.split("\n").filter(Boolean).length;
    console.log(`  ${tenant.id}/${school.id}: rules ${count(about.rules.en)} en, ${count(about.rules.fr)} fr${school.get("home.widgets")?.some((widget) => widget.type === "rules" && (widget.text?.en || widget.text?.fr)) ? "; has rules typed on its home page, no longer shown" : ""}`);
    if (APPLY) await school.ref.update({ about });
  }
}
console.log(`\n${changed} school(s) ${APPLY ? "updated" : "to update"}.`);
process.exit(0);
