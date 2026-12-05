import * as logger from "firebase-functions/logger";

/**
 * Which Zebron environment these functions run in.
 *
 * Production is the project zebron-2b49f; every other project (staging,
 * a developer's own, the emulators) is not production. Decided from the
 * project, not from a setting, so a copy can never think it is
 * production by mistake.
 */
export const PRODUCTION_PROJECT_ID = "zebron-2b49f";

/** The Firebase project these functions run in. */
export function projectId(): string {
  return process.env.GCLOUD_PROJECT ?? process.env.GCP_PROJECT ??
    process.env.GOOGLE_CLOUD_PROJECT ?? "";
}

/** True only in the live project. */
export function isProduction(): boolean {
  return projectId() === PRODUCTION_PROJECT_ID;
}

/**
 * Outside production, email goes only to these people: addresses listed in
 * STAGING_EMAIL_ALLOWLIST (comma separated, in functions/.env.<project>)
 * and addresses at zebron.org. Everyone else is dropped (and logged), so
 * test data with real people's addresses never emails them.
 *
 * @param {string} address An email address.
 * @return {boolean} Whether email may be sent to it here.
 */
export function mayEmail(address: string): boolean {
  if (isProduction()) return true;
  const email = address.trim().toLowerCase();
  const match = email.match(/<([^>]+)>/);
  const bare = match ? match[1] : email;
  const allowed = (process.env.STAGING_EMAIL_ALLOWLIST ?? "")
    .split(",").map((entry) => entry.trim().toLowerCase()).filter(Boolean);
  return bare.endsWith("@zebron.org") || allowed.includes(bare);
}

const recipientsOf = (value: unknown): string[] =>
  Array.isArray(value) ? value.map(String) :
    typeof value === "string" ? [value] : [];

/**
 * fetch() for the Resend API (https://api.resend.com/emails). In
 * production it is plain fetch. Elsewhere it removes recipients that
 * mayEmail() refuses, adds "[STAGING] " to the subject, and when nobody
 * is left it sends nothing and answers like Resend would.
 *
 * @param {string} url The Resend URL.
 * @param {RequestInit} init The request (body is the JSON email).
 * @return {Promise<Response>} Resend's answer, or a stand-in.
 */
export async function resendFetch(url: string, init: RequestInit): Promise<Response> {
  if (isProduction() || typeof init.body !== "string") {
    return fetch(url, init);
  }

  const email = JSON.parse(init.body) as Record<string, unknown>;
  const dropped: string[] = [];
  for (const field of ["to", "cc", "bcc"]) {
    if (!(field in email)) continue;
    const kept = recipientsOf(email[field]).filter((address) => {
      if (mayEmail(address)) return true;
      dropped.push(address);
      return false;
    });
    if (kept.length) email[field] = kept;
    else delete email[field];
  }
  if (dropped.length) {
    logger.info("Not production: email not sent to these recipients.", {
      project: projectId(), dropped,
    });
  }
  if (!recipientsOf(email["to"]).length) {
    return new Response(JSON.stringify({id: "not-sent-outside-production"}), {
      status: 200, headers: {"Content-Type": "application/json"},
    });
  }
  if (typeof email["subject"] === "string") {
    email["subject"] = `[STAGING] ${email["subject"]}`;
  }
  return fetch(url, {...init, body: JSON.stringify(email)});
}
