/* eslint-disable max-len */
/**
 * Tells Google about job pages as soon as they open, change or close, so
 * Zebron's jobs show in Google search and Google's job listings within
 * hours instead of waiting for the next crawl of the sitemap.
 *
 * Google Indexing API (supported for JobPosting pages):
 *   POST https://indexing.googleapis.com/v3/urlNotifications:publish
 *   { url, type: "URL_UPDATED" | "URL_DELETED" }
 *
 * Only on zebron.org (production), only jobs whose page is on Zebron
 * (posted by Zebron or an organization; imported copies of other sites'
 * jobs are skipped), and only when it matters (opened, closed, deleted, or
 * title, description, pay, place or dates changed), to stay inside
 * Google's daily quota (200 a day by default).
 *
 * One-time setup (see the "Jobs in Google search" knowledge article):
 *   1. gcloud services enable indexing.googleapis.com --project=zebron-2b49f
 *   2. In Google Search Console, property zebron.org → Settings → Users and
 *      permissions → Add user: the functions service account
 *      (427124681171-compute@developer.gserviceaccount.com), permission Owner.
 * Until then Google answers 403 and the function only logs a warning.
 */
import { DocumentData } from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { isProduction } from "./environment";

const SITE = "https://zebron.org";
const SCOPE = "https://www.googleapis.com/auth/indexing";
const WATCHED = ["title", "description", "status", "compensation", "location", "applicationDeadline", "expiresAt", "employmentType", "workArrangement", "applyOnZebron"];

/** True when the job's page is a Zebron job page worth listing (not an imported copy). */
export function isListedOnZebron(job: DocumentData | undefined): boolean {
  if (!job) return false;
  return job.jobOrigin !== "external" && !job.source && !job.sourceName;
}

/** What to tell Google about a change, or null for nothing. */
export function indexingChange(before: DocumentData | undefined, after: DocumentData | undefined): "URL_UPDATED" | "URL_DELETED" | null {
  const wasOpen = isListedOnZebron(before) && before?.status === "active";
  const isOpen = isListedOnZebron(after) && after?.status === "active";
  if (isOpen && !wasOpen) return "URL_UPDATED";
  if (!isOpen && wasOpen) return "URL_DELETED";
  if (!isOpen) return null;
  const changed = WATCHED.some((key) => JSON.stringify(before?.[key] ?? null) !== JSON.stringify(after?.[key] ?? null));
  return changed ? "URL_UPDATED" : null;
}

async function accessToken(): Promise<string> {
  const response = await fetch(
    `http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token?scopes=${encodeURIComponent(SCOPE)}`,
    { headers: { "Metadata-Flavor": "Google" } },
  );
  if (!response.ok) throw new Error(`token ${response.status}`);
  const body = (await response.json()) as { access_token?: string };
  if (!body.access_token) throw new Error("no token");
  return body.access_token;
}

export const notifyGoogleOfJobChange = onDocumentWritten(
  { document: "jobs/{jobId}", region: "us-central1", timeoutSeconds: 30, retry: false },
  async (event) => {
    if (!isProduction()) return;
    const type = indexingChange(event.data?.before?.data(), event.data?.after?.data());
    if (!type) return;
    const url = `${SITE}/jobs/${encodeURIComponent(event.params.jobId)}`;
    try {
      const response = await fetch("https://indexing.googleapis.com/v3/urlNotifications:publish", {
        method: "POST",
        headers: { "Authorization": `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ url, type }),
      });
      if (!response.ok) {
        const text = (await response.text()).slice(0, 300);
        logger.warn("Google Indexing API refused the job notification.", { url, type, status: response.status, text });
        return;
      }
      logger.info("Told Google about a job page.", { url, type });
    } catch (error) {
      logger.warn("Google Indexing API could not be reached.", { url, type, error: error instanceof Error ? error.message : String(error) });
    }
  },
);
