/**
 * Write a batch of public Zebron Blog posts (blogPosts/{id}) from a seed script.
 *
 * Options (command line):
 *   (none)        dry run: shows what would be written
 *   --apply       write
 *   --draft       save as drafts instead of publishing
 *   --overwrite   replace posts that exist (comments, reactions and publish date are kept)
 *   --pin         pin the posts to the top of the blog
 *
 * Project: GCLOUD_PROJECT, default production (zebron-2b49f, key file in
 * GOOGLE_APPLICATION_CREDENTIALS). GCLOUD_PROJECT=zebron-staging signs in with
 * `gcloud auth print-access-token` instead (the token stays in memory).
 *
 * Posts are published in the order given, a second apart, so the LAST post
 * of the batch is the newest and comes first in the feed.
 */
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore, Firestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";

export const PROJECT_ID = process.env.GCLOUD_PROJECT || "zebron-2b49f";

const args = new Set(process.argv.slice(2));
const APPLY = args.has("--apply");
const DRAFT = args.has("--draft");
const OVERWRITE = args.has("--overwrite");
const PIN = args.has("--pin");

const readingMinutes = (text) => Math.max(1, Math.round(text.trim().split(/\s+/).length / 220));

/**
 * posts: [{ id, title, topic, cover, coverImage?, coverImageAlt?, excerpt, content, countries?, related? }]
 */
export async function seedBlogPosts(posts) {
  const countries = [...new Set(posts.flatMap((post) => post.countries ?? []))];
  console.log(
    `${APPLY ? "Writing" : "Dry run:"} ${posts.length} posts to ${PROJECT_ID} as ${DRAFT ? "drafts" : "published"}` +
      `${PIN ? ", pinned" : ""}${countries.length ? `, shown in ${countries.join(", ")} only` : ""}\n`,
  );

  const db = PROJECT_ID === "zebron-staging" ? stagingFirestore() : productionFirestore();
  const now = Date.now();

  for (const [index, post] of posts.entries()) {
    const content = post.content.trim();
    const ref = db.collection("blogPosts").doc(post.id);
    const existing = await ref.get();

    if (existing.exists && !OVERWRITE) {
      console.log(`  skip    ${post.id} (already exists; use --overwrite to replace)`);
      continue;
    }

    const keptDate = existing.exists ? existing.get("publishedAt") : null;
    const data = {
      section: "public",
      organizationId: null,
      title: post.title,
      excerpt: post.excerpt,
      content,
      topic: post.topic,
      cover: post.cover,
      coverImage: post.coverImage ?? null,
      coverImageAlt: post.coverImageAlt ?? "",
      pinned: PIN,
      readingMinutes: readingMinutes(content),
      status: DRAFT ? "draft" : "published",
      reviewNote: null,
      authorId: "zebron-editorial",
      authorName: "Zebron Editorial Team",
      related: post.related ?? [],
      countries: post.countries ?? [],
      updatedAt: FieldValue.serverTimestamp(),
      publishedAt: DRAFT ? null : keptDate ?? Timestamp.fromMillis(now + index * 1000),
      publishAt: null,
      ...(existing.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
    };

    console.log(`  ${existing.exists ? "replace" : "create "} ${post.id}  [${post.topic}, ${data.readingMinutes} min read]`);

    if (APPLY) {
      await ref.set(data, { merge: true });
    }
  }

  console.log(APPLY ? "\nDone. Open the blog to see them." : "\nNothing written. Add --apply to write.");
}

/** Run a seed script's main and exit non-zero on failure. */
export function run(promise) {
  promise.catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

function productionFirestore() {
  initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID });
  return getFirestore();
}

/** Same as scripts/lib/seed-resources.mjs: the auth library must be the copy google-gax loads. */
function stagingFirestore() {
  const require = createRequire(import.meta.url);
  const { OAuth2Client, GoogleAuth } = createRequire(require.resolve("google-gax"))("google-auth-library");
  const token = execSync("gcloud auth print-access-token", { encoding: "utf8", shell: true }).trim();
  const authClient = new OAuth2Client();
  authClient.setCredentials({ access_token: token });
  return new Firestore({ projectId: PROJECT_ID, auth: new GoogleAuth({ authClient, projectId: PROJECT_ID }) });
}
