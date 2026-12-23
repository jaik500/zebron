/**
 * VIDEO LINKS for the Customer Service Program: the one place to put them.
 *
 * The videos are MP4s in public/videos/courses/, served by the site being
 * seeded (made from docs/course-videos/customer-service-welcome-video.md and
 * customer-service-course-intros.md; see the article dev-course-videos).
 * Any other https link (YouTube, Vimeo, Loom, Google Drive, MP4) works too;
 * an empty link shows nothing. After a change, push first (the site must
 * serve the file), then reseed staging with:
 *
 *   env -u GOOGLE_APPLICATION_CREDENTIALS GCLOUD_PROJECT=zebron-staging node scripts/seed-customer-service-program.mjs --apply --overwrite
 *
 * - welcome: the program welcome video, course 1 lesson 1.
 * - 1 … 7: each course's short introduction, lesson 1 of that course.
 *
 * Links added by hand in the course editor are replaced the next time this
 * program is reseeded with --overwrite, so keep them here as well.
 */
import { courseVideo } from "../lib/program-helpers.mjs";

const mp4 = (name) => courseVideo(`zebron-customer-service-${name}.mp4`, "").url;

const links = (language) => ({
  welcome: mp4(`welcome-${language}`),
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((n) => [n, mp4(`course-${n}-${language}`)])),
});

export const VIDEOS = { en: links("en"), fr: links("fr") };
