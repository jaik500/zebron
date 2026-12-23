/**
 * VIDEO LINKS for the Customer Service Program: the one place to put them.
 *
 * Paste each video's link between the quotes (an unlisted YouTube link,
 * Vimeo, Loom, Google Drive or a direct MP4 link; https only), then reseed
 * staging with:
 *
 *   env -u GOOGLE_APPLICATION_CREDENTIALS GCLOUD_PROJECT=zebron-staging node scripts/seed-customer-service-program.mjs --apply --overwrite
 *
 * An empty link shows nothing (no empty player). The video appears at the
 * top of lesson 1 of the course, in the matching language.
 *
 * - welcome: the program welcome video (about 75 seconds,
 *   docs/course-videos/customer-service-welcome-video.md), course 1 lesson 1.
 * - 1 … 7: each course's short introduction (about 30 seconds, same file),
 *   lesson 1 of that course.
 *
 * Links added by hand in the course editor are replaced the next time this
 * program is reseeded with --overwrite, so keep them here as well.
 */
export const VIDEOS = {
  en: {
    welcome: "",
    1: "",
    2: "",
    3: "",
    4: "",
    5: "",
    6: "",
    7: "",
  },
  fr: {
    welcome: "",
    1: "",
    2: "",
    3: "",
    4: "",
    5: "",
    6: "",
    7: "",
  },
};
