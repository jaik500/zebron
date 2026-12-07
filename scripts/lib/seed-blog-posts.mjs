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
 * Images are uploaded to the same project's Storage bucket.
 *
 * Posts are published in the order given, a second apart, so the LAST post
 * of the batch is the newest and comes first in the feed.
 */
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore, Firestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { Storage } from "@google-cloud/storage";
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PROJECT_ID = process.env.GCLOUD_PROJECT || "zebron-2b49f";

const args = new Set(process.argv.slice(2));
const APPLY = args.has("--apply");
const DRAFT = args.has("--draft");
const OVERWRITE = args.has("--overwrite");
const PIN = args.has("--pin");

const readingMinutes = (text) => Math.max(1, Math.round(text.trim().split(/\s+/).length / 220));

/** Folder of the images the seed scripts upload (scripts/blog-images). */
const IMAGE_DIR = fileURLToPath(new URL("../blog-images/", import.meta.url));
const IMAGE_TYPES = { ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
const IMAGE_TOKEN = /\{\{image:([a-z0-9.-]+)\}\}/g;

/**
 * posts: [{ id, title, topic, cover, coverImage?, coverImageAlt?, excerpt, content, countries?, related? }]
 *
 * Images: write {{image:file-name.webp}} in coverImage or content. The file
 * comes from scripts/blog-images/ and is uploaded to the project's Storage at
 * blog-images/{file-name} (where the blog editor puts its pictures; publicly
 * readable under storage.rules), then the token becomes its public URL. A
 * file already in Storage is uploaded again only if its content changed.
 */
export async function seedBlogPosts(posts) {
  const countries = [...new Set(posts.flatMap((post) => post.countries ?? []))];
  console.log(
    `${APPLY ? "Writing" : "Dry run:"} ${posts.length} posts to ${PROJECT_ID} as ${DRAFT ? "drafts" : "published"}` +
      `${PIN ? ", pinned" : ""}${countries.length ? `, shown in ${countries.join(", ")} only` : ""}\n`,
  );

  const staging = PROJECT_ID === "zebron-staging";
  const db = staging ? stagingFirestore() : productionFirestore();
  const now = Date.now();

  const imageNames = new Set(posts.flatMap((post) => [...`${post.coverImage ?? ""} ${post.content}`.matchAll(IMAGE_TOKEN)].map((m) => m[1])));
  const imageUrls = await uploadImages([...imageNames], staging);
  const withImages = (text) => text.replace(IMAGE_TOKEN, (_, name) => imageUrls[name]);
  posts = posts.map((post) => ({ ...post, coverImage: post.coverImage ? withImages(post.coverImage) : null, content: withImages(post.content) }));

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
      ...(post.language ? { language: post.language } : {}),
      ...(post.translationOf ? { translationOf: post.translationOf } : {}),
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

/** Upload the named files to blog-images/ (unless already there) and return { name: public URL }. */
async function uploadImages(names, staging) {
  if (!names.length) return {};
  const bucketName = `${PROJECT_ID}.firebasestorage.app`;
  const bucket = staging ? stagingStorage().bucket(bucketName) : getStorage().bucket(bucketName);
  const urls = {};
  for (const name of names) {
    const local = path.join(IMAGE_DIR, name);
    const type = IMAGE_TYPES[path.extname(name).toLowerCase()];
    if (!type || !existsSync(local)) throw new Error(`Image ${name}: no such file in scripts/blog-images (webp, jpg, png or svg)`);
    const object = `blog-images/${name}`;
    const md5 = createHash("md5").update(readFileSync(local)).digest("base64");
    // v= changes with the content, so browsers do not keep a replaced image from their year-long cache.
    const version = createHash("sha1").update(md5).digest("hex").slice(0, 8);
    urls[name] = `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(object)}?alt=media&v=${version}`;
    const file = bucket.file(object);
    const [exists] = await file.exists();
    const same = exists && (await file.getMetadata())[0].md5Hash === md5;
    const kb = Math.round(statSync(local).size / 1024);
    const state = same ? "already uploaded" : exists ? "changed, replacing" : "uploading";
    console.log(`  image   ${object} (${kb} KB) ${APPLY || same ? state : `would be ${state.replace("uploading", "uploaded")}`}`);
    if (APPLY && !same) {
      await bucket.upload(local, { destination: object, metadata: { contentType: type, cacheControl: "public, max-age=31536000" } });
    }
  }
  console.log("");
  return urls;
}

function stagingStorage() {
  const require = createRequire(import.meta.url);
  const { OAuth2Client, GoogleAuth } = createRequire(require.resolve("@google-cloud/storage"))("google-auth-library");
  const authClient = new OAuth2Client();
  authClient.setCredentials({ access_token: gcloudToken() });
  return new Storage({ projectId: PROJECT_ID, authClient: new GoogleAuth({ authClient, projectId: PROJECT_ID }) });
}

let token = null;
function gcloudToken() {
  token ??= execSync("gcloud auth print-access-token", { encoding: "utf8", shell: true }).trim();
  return token;
}

function productionFirestore() {
  initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID });
  return getFirestore();
}

/** Same as scripts/lib/seed-resources.mjs: the auth library must be the copy google-gax loads. */
function stagingFirestore() {
  const require = createRequire(import.meta.url);
  const { OAuth2Client, GoogleAuth } = createRequire(require.resolve("google-gax"))("google-auth-library");
  const authClient = new OAuth2Client();
  authClient.setCredentials({ access_token: gcloudToken() });
  return new Firestore({ projectId: PROJECT_ID, auth: new GoogleAuth({ authClient, projectId: PROJECT_ID }) });
}
