/**
 * Names the organization Zebron hires into (Zebron (internal), ZEB-PLT-ARC-004):
 * writes platformConfig/employer { organizationId, name, updatedAt }.
 *
 * Employee records created from applications to Zebron's own jobs (jobs
 * with no organization) go to this organization. Until it is set,
 * Create employee on those applications says "Zebron's own organization
 * (Zebron (internal)) isn't set up yet…".
 *
 * First create the organization through the normal path (apply as an
 * organization named "Zebron (internal)", approve and provision it in
 * Admin → Organization Applications), then run this with its ID.
 *
 * Usage (from the project root):
 *   GCLOUD_PROJECT=zebron-staging node scripts/set-zebron-employer.mjs <organizationId>            # dry run, staging
 *   GCLOUD_PROJECT=zebron-staging node scripts/set-zebron-employer.mjs <organizationId> --apply    # staging
 *   node scripts/set-zebron-employer.mjs <organizationId> --apply                                  # production
 */
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore, Firestore, FieldValue } from "firebase-admin/firestore";

const require = createRequire(import.meta.url);
const PROJECT_ID = process.env.GCLOUD_PROJECT || "zebron-2b49f";
const APPLY = process.argv.includes("--apply");
const organizationId = process.argv.slice(2).find((arg) => !arg.startsWith("--")) ?? "";

if (!/^[A-Za-z0-9_-]{1,200}$/.test(organizationId)) {
  console.error("Give the organization's ID: node scripts/set-zebron-employer.mjs <organizationId> [--apply]");
  process.exit(1);
}

/** Production: the key file; staging: the gcloud sign-in (as in scripts/backfill-data-region.mjs). */
function open() {
  if (PROJECT_ID !== "zebron-staging") {
    initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID });
    return getFirestore();
  }
  const { OAuth2Client, GoogleAuth } = createRequire(require.resolve("google-gax"))("google-auth-library");
  const authClient = new OAuth2Client();
  authClient.setCredentials({ access_token: execSync("gcloud auth print-access-token", { encoding: "utf8", shell: true }).trim() });
  return new Firestore({ projectId: PROJECT_ID, auth: new GoogleAuth({ authClient, projectId: PROJECT_ID }) });
}

const db = open();
const organization = await db.collection("organizations").doc(organizationId).get();
if (!organization.exists) {
  console.error(`No organization ${organizationId} in ${PROJECT_ID}. Create and provision it first.`);
  process.exit(1);
}
const name = String(organization.get("name") ?? "");
const current = (await db.collection("platformConfig").doc("employer").get()).get("organizationId") ?? "(none)";
console.log(`${PROJECT_ID}: Zebron's employer organization ${current} → ${organizationId} (${name})`);
if (!APPLY) {
  console.log("Dry run. Add --apply to save it.");
  process.exit(0);
}
await db.collection("platformConfig").doc("employer").set({ organizationId, name, updatedAt: FieldValue.serverTimestamp() });
console.log("Saved.");
