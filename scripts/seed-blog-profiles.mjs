/**
 * Publish the Zebron Blog profile and country posts kept as Markdown files in
 * scripts/blog-profiles/ (one file per post).
 *
 * Each file starts with a small header between --- lines:
 *
 *   id:        document ID and link (/blog/<id>)
 *   title, excerpt, topic (one of the public BLOG_TOPICS), cover (gradient name)
 *   photo:     key in _images.json (Wikimedia Commons photo: URL, author, license);
 *              the script uses it as the cover and adds the credit under the intro
 *   photoAlt:  description of that photo for screen readers
 *   countries: optional, comma-separated core/country codes (CM, US); empty = every country
 *
 * Facts were checked on 5 December 2026 against the sources listed at the end
 * of each post. Posts about living people and current events date quickly:
 * edit the file and run again with --overwrite.
 *
 * Usage (from the project root, same credentials as the other seed scripts):
 *   node scripts/seed-blog-profiles.mjs                          # dry run, every post
 *   node scripts/seed-blog-profiles.mjs --only=who-is-bill-gates # one post (comma-separated list)
 *   node scripts/seed-blog-profiles.mjs --apply                  # publish
 *   node scripts/seed-blog-profiles.mjs --apply --draft          # save as drafts to review first
 *   node scripts/seed-blog-profiles.mjs --apply --overwrite      # replace (comments, reactions and date are kept)
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";

const PROJECT_ID = process.env.GCLOUD_PROJECT || "zebron-2b49f";
const DIR = join(dirname(fileURLToPath(import.meta.url)), "blog-profiles");

const argv = process.argv.slice(2);
const args = new Set(argv);
const APPLY = args.has("--apply");
const DRAFT = args.has("--draft");
const OVERWRITE = args.has("--overwrite");
const ONLY = new Set((argv.find((a) => a.startsWith("--only=")) ?? "").slice(7).split(",").filter(Boolean));

const TOPICS = ["Careers", "Tech skills", "Employers", "Education", "Health", "Housing", "Food", "Immigration", "Sports", "Infrastructure", "AI", "Zebron news", "Stories"];
const COVERS = ["teal", "navy", "sunrise", "violet", "sky", "slate"];
const COUNTRIES = ["US", "CM"];

const readingMinutes = (text) => Math.max(1, Math.round(text.trim().split(/\s+/).length / 220));

function parse(file) {
  const raw = readFileSync(join(DIR, file), "utf8").replace(/\r\n/g, "\n");
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`${file}: missing --- header`);
  const meta = {};
  for (const line of match[1].split("\n")) {
    const at = line.indexOf(":");
    if (at > 0) meta[line.slice(0, at).trim()] = line.slice(at + 1).trim().replace(/^"(.*)"$/, "$1");
  }
  return { meta, body: match[2].trim() };
}

function creditLine(photo) {
  const license = photo.licenseUrl ? `[${photo.license}](${photo.licenseUrl})` : photo.license.toLowerCase();
  // Brackets in a link address would end the Markdown link early.
  const page = photo.page.replace(/\(/g, "%28").replace(/\)/g, "%29");
  return `*Photo: ${photo.artist}, ${license}, via [Wikimedia Commons](${page}).*`;
}

function build(file, images) {
  const { meta, body } = parse(file);
  for (const key of ["id", "title", "excerpt", "topic", "cover"]) {
    if (!meta[key]) throw new Error(`${file}: missing ${key}`);
  }
  if (!TOPICS.includes(meta.topic)) throw new Error(`${file}: unknown topic ${meta.topic}`);
  if (!COVERS.includes(meta.cover)) throw new Error(`${file}: unknown cover ${meta.cover}`);
  const countries = (meta.countries ?? "").split(",").map((c) => c.trim()).filter(Boolean);
  for (const c of countries) if (!COUNTRIES.includes(c)) throw new Error(`${file}: unknown country ${c}`);

  let content = body;
  let coverImage = null;
  if (meta.photo) {
    const photo = images[meta.photo];
    if (!photo) throw new Error(`${file}: photo ${meta.photo} is not in _images.json`);
    if (!meta.photoAlt) throw new Error(`${file}: photoAlt is required with photo`);
    coverImage = photo.url;
    // Credit the cover photo right after the first paragraph.
    const end = content.indexOf("\n\n");
    content = end < 0
      ? `${content}\n\n${creditLine(photo)}`
      : `${content.slice(0, end)}\n\n${creditLine(photo)}${content.slice(end)}`;
  }

  return {
    id: meta.id,
    data: {
      section: "public",
      organizationId: null,
      title: meta.title,
      excerpt: meta.excerpt,
      content,
      topic: meta.topic,
      cover: meta.cover,
      coverImage,
      coverImageAlt: coverImage ? meta.photoAlt : "",
      readingMinutes: readingMinutes(content),
      related: [],
      countries,
    },
  };
}

async function main() {
  const images = JSON.parse(readFileSync(join(DIR, "_images.json"), "utf8"));
  const files = readdirSync(DIR).filter((f) => f.endsWith(".md") && !f.startsWith("_")).sort();
  const posts = files.map((f) => build(f, images)).filter((p) => !ONLY.size || ONLY.has(p.id));
  if (ONLY.size && posts.length !== ONLY.size) throw new Error("--only names a post that does not exist");

  initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID });
  const db = getFirestore();

  console.log(`${APPLY ? "Writing" : "Dry run:"} ${posts.length} posts to ${PROJECT_ID} as ${DRAFT ? "drafts" : "published"}\n`);

  for (const { id, data } of posts) {
    const ref = db.collection("blogPosts").doc(id);
    const existing = await ref.get();
    if (existing.exists && !OVERWRITE) {
      console.log(`  skip    ${id} (already exists; use --overwrite to replace)`);
      continue;
    }
    const keptDate = existing.exists ? existing.get("publishedAt") : null;
    const full = {
      ...data,
      pinned: existing.exists ? existing.get("pinned") ?? false : false,
      status: DRAFT ? "draft" : "published",
      reviewNote: null,
      authorId: "zebron-editorial",
      authorName: "Zebron Editorial Team",
      updatedAt: FieldValue.serverTimestamp(),
      publishedAt: DRAFT ? null : keptDate ?? Timestamp.now(),
      publishAt: null,
      ...(existing.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
    };
    const where = data.countries.length ? data.countries.join(",") : "all countries";
    console.log(`  ${existing.exists ? "replace" : "create "} ${id}  [${data.topic}, ${data.readingMinutes} min, ${where}${data.coverImage ? ", photo" : ""}]`);
    if (APPLY) await ref.set(full, { merge: true });
  }

  console.log(APPLY ? "\nDone. Open /blog to see them." : "\nNothing written. Add --apply to publish.");
}

main().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});
