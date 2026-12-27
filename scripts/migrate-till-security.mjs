/**
 * Prepares the organizations that already use Zebron POS for till security
 * (ZEB-POS-ARC-001, phase 1), so that nothing stops on the day it arrives:
 *
 *   A. Every active person with the Staff role in an organization with
 *      Zebron POS gets "Can use the till" (organizationMemberships.canUseTill).
 *      Someone who already has a choice, yes or no, keeps it.
 *   B. tenants/{org} in the zebron-pos database gets tillStaff (those people)
 *      and tillCheckOff: the stores that already have tills. Their devices are
 *      not checked until an administrator switches it on. A store without a
 *      till starts checked. An organization that already has a field keeps it.
 *
 * Run it after the rules, the functions and the till app are released, and
 * again at any time: it changes nothing twice.
 *
 * Usage (from the project root, signed in with gcloud):
 *   node scripts/migrate-till-security.mjs zebron-staging           (shows what it would do)
 *   node scripts/migrate-till-security.mjs zebron-staging --apply   (writes)
 * Production (zebron-2b49f) needs the owner's OK.
 */
import { createRequire } from "node:module";
import { execSync } from "node:child_process";

const project = process.argv[2];
const APPLY = process.argv.includes("--apply");
if (!project) {
  console.error("Give the project id, for example zebron-staging.");
  process.exit(1);
}

const require = createRequire(import.meta.url);
const { Firestore, FieldValue } = require("@google-cloud/firestore");
let auth;
if (!process.env.FIRESTORE_EMULATOR_HOST) {
  const { OAuth2Client, GoogleAuth } = createRequire(require.resolve("google-gax"))("google-auth-library");
  const authClient = new OAuth2Client();
  authClient.setCredentials({ access_token: execSync("gcloud auth print-access-token", { encoding: "utf8", shell: true }).trim() });
  auth = new GoogleAuth({ authClient, projectId: project });
}
const open = (databaseId) => new Firestore({ projectId: project, ...(databaseId ? { databaseId } : {}), ...(auth ? { auth } : {}) });
const main = open();
const pos = open("zebron-pos");
const homes = new Map([["zebron-pos", pos]]);
const homeOf = (id) => {
  if (!homes.has(id)) homes.set(id, open(id));
  return homes.get(id);
};

let people = 0;
for (const tenant of (await pos.collection("tenants").get()).docs) {
  const org = tenant.id;
  const staff = await main.collection("organizationMemberships").where("organizationId", "==", org).where("role", "==", "org_staff").get();
  const tillStaff = {};
  let given = 0;
  for (const member of staff.docs) {
    let may = member.get("canUseTill");
    if (typeof may !== "boolean" && member.get("active") === true) {
      may = true;
      given++;
      // Refused when the person was changed since it was read: run again.
      if (APPLY) await member.ref.update({ canUseTill: true, updatedAt: FieldValue.serverTimestamp() }, { lastUpdateTime: member.updateTime });
    }
    if (typeof may === "boolean") tillStaff[member.get("userId")] = may && member.get("active") === true;
  }
  people += given;

  const homeId = tenant.get("dataHome") || "zebron-pos";
  const data = homeOf(homeId).doc(tenant.ref.path);
  const stores = await data.collection("stores").select().get();
  const withTills = [];
  for (const store of stores.docs) {
    if (!(await store.ref.collection("registers").limit(1).get()).empty) withTills.push(store.id);
  }
  const fields = {
    ...(tenant.get("tillStaff") ? {} : { tillStaff }),
    ...(tenant.get("tillCheckOff") ? {} : { tillCheckOff: withTills }),
  };
  console.log(`${org}: ${given} given the till, ${Object.keys(tillStaff).length} listed; ${stores.size} stores, not checked: ${withTills.join(", ") || "none"}${Object.keys(fields).length ? "" : " (fields already there)"}`);
  if (APPLY && Object.keys(fields).length) {
    await tenant.ref.update(fields);
    if (homeId !== "zebron-pos") await data.update(fields);
  }
}
console.log(`${APPLY ? "Written" : "Dry run, nothing written"}: ${people} people given the till.`);
