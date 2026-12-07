/**
 * Sets the language of the blog posts written in French and in English, and
 * links each French post to its English version (translationOf), so readers
 * see each article once, in their language (blog.model.ts inReaderLanguage).
 * Posts not listed here keep no language and show in every language.
 *
 * Usage (from the project root, signed in with gcloud):
 *   node scripts/set-blog-languages.mjs zebron-staging           (shows what it would do)
 *   node scripts/set-blog-languages.mjs zebron-staging --apply   (writes)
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

/** English post id -> French post id. */
const PAIRS = {
  "competitive-entrance-exams-cameroon-guide": "grands-concours-cameroun-calendrier-conditions-dossier",
  "medical-school-entrance-exam-cameroon": "concours-medecine-cameroun-enafm",
  "enam-entrance-exam-cameroon": "concours-enam-cameroun",
  "emia-entrance-exam-cameroon": "concours-emia-cameroun",
  "rond-point-deido-la-nouvelle-liberte-douala": "rond-point-deido-la-nouvelle-liberte",
  "travelling-with-a-cameroonian-passport-2026": "voyager-avec-un-passeport-camerounais-2026",
};

const require = createRequire(import.meta.url);
const { Firestore } = require("@google-cloud/firestore");
const { OAuth2Client, GoogleAuth } = createRequire(require.resolve("google-gax"))("google-auth-library");
const authClient = new OAuth2Client();
authClient.setCredentials({ access_token: execSync("gcloud auth print-access-token", { encoding: "utf8", shell: true }).trim() });
const db = new Firestore({ projectId: project, auth: new GoogleAuth({ authClient, projectId: project }) });

const changes = [];
for (const [en, fr] of Object.entries(PAIRS)) {
  changes.push([en, { language: "en" }], [fr, { language: "fr", translationOf: en }]);
}
for (const [id, data] of changes) {
  const ref = db.doc(`blogPosts/${id}`);
  const snap = await ref.get();
  if (!snap.exists) {
    console.log(`skip ${id} (not in ${project})`);
    continue;
  }
  const same = Object.entries(data).every(([key, value]) => snap.get(key) === value);
  console.log(`${same ? "ok  " : APPLY ? "set " : "would set"} ${id} ${JSON.stringify(data)}`);
  if (!same && APPLY) await ref.update(data);
}
if (!APPLY) console.log("\nNothing written. Add --apply to write.");
