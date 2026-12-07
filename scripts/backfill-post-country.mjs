/**
 * Gives public Community posts made before network plan 1b their country
 * (communityPosts.country), so they show in the country feed. Same rule as
 * new posts (country.ts postCountry): the author's current country when
 * Zebron serves it (Cameroon, United States), otherwise the country saved on
 * the author's account (users/{uid}.country). Posts whose author has
 * neither keep no country: they show only under "Every country".
 * Organization posts are left alone.
 *
 * Usage (from the project root, signed in with gcloud):
 *   node scripts/backfill-post-country.mjs zebron-staging           (shows what it would do)
 *   node scripts/backfill-post-country.mjs zebron-staging --apply   (writes)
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

/** Same names as src/app/core/country/country.ts (countryCodeFromText). */
const NAME_TO_CODE = {
  cm: "CM", cmr: "CM", cameroon: "CM", cameroun: "CM",
  "republic of cameroon": "CM", "république du cameroun": "CM", "republique du cameroun": "CM",
  us: "US", usa: "US", "united states": "US", "united states of america": "US",
  "états-unis": "US", "etats-unis": "US",
};
const fromText = (text) => NAME_TO_CODE[String(text ?? "").trim().toLowerCase().replace(/\.$/, "")] ?? null;

const require = createRequire(import.meta.url);
const { Firestore } = require("@google-cloud/firestore");
const { OAuth2Client, GoogleAuth } = createRequire(require.resolve("google-gax"))("google-auth-library");
const authClient = new OAuth2Client();
authClient.setCredentials({ access_token: execSync("gcloud auth print-access-token", { encoding: "utf8", shell: true }).trim() });
const db = new Firestore({ projectId: project, auth: new GoogleAuth({ authClient, projectId: project }) });

const accountCountry = new Map();
async function countryOfAccount(uid) {
  if (!uid) return null;
  if (!accountCountry.has(uid)) {
    const snap = await db.doc(`users/${uid}`).get();
    const code = snap.get("country");
    accountCountry.set(uid, code === "CM" || code === "US" ? code : null);
  }
  return accountCountry.get(uid);
}

const counts = { CM: 0, US: 0, none: 0, already: 0 };
const posts = await db.collection("communityPosts").where("organizationId", "==", null).get();
let batch = db.batch();
let inBatch = 0;
for (const post of posts.docs) {
  if (typeof post.get("country") === "string") {
    counts.already++;
    continue;
  }
  const country = fromText(post.get("author.currentCountry")) ?? (await countryOfAccount(post.get("authorId")));
  if (!country) {
    counts.none++;
    continue;
  }
  counts[country]++;
  if (APPLY) {
    batch.update(post.ref, { country });
    if (++inBatch === 400) {
      await batch.commit();
      batch = db.batch();
      inBatch = 0;
    }
  }
}
if (APPLY && inBatch) await batch.commit();

console.log(`${posts.size} public posts in ${project}`);
console.log(`${APPLY ? "set" : "would set"} Cameroon: ${counts.CM}, United States: ${counts.US}`);
console.log(`already had a country: ${counts.already}; no country found (shown under Every country): ${counts.none}`);
if (!APPLY) console.log("\nNothing written. Add --apply to write.");
