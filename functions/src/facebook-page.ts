/* eslint-disable max-len */
import "./firebase-admin";

import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { defineSecret, defineString } from "firebase-functions/params";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";

import { requirePlatformAdministrator } from "./platform-admin-authorization";
import { isProduction } from "./environment";

/**
 * Post a Zebron page (a blog post, a resource, a course...) to Zebron's
 * Facebook Page, from Admin. Platform administrators only.
 *
 * Meta Pages API: POST https://graph.facebook.com/{version}/{page-id}/feed
 * with message, link and a Page access token (pages_manage_posts). Facebook
 * reads the link's preview tags (title, summary, picture) to build the card.
 *
 * Setup (once):
 *   - FACEBOOK_PAGE_ID     the Page's ID (default above, or functions/.env.zebron-2b49f)
 *   - FACEBOOK_PAGE_TOKEN  a long-lived Page access token, as a secret:
 *       firebase functions:secrets:set FACEBOOK_PAGE_TOKEN
 *   See the "Posting to Zebron's Facebook Page" knowledge article.
 *
 * Every post is recorded in facebookPosts (server-only) with who posted
 * what and when.
 */

const REGION = "us-central1";
const GRAPH_VERSION = "v26.0";
const FACEBOOK_PAGE_TOKEN = defineSecret("FACEBOOK_PAGE_TOKEN");
const FACEBOOK_PAGE_ID = defineString("FACEBOOK_PAGE_ID", { default: "1555460244308752" });

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export const postToFacebookPage = onCall(
  { region: REGION, secrets: [FACEBOOK_PAGE_TOKEN], timeoutSeconds: 30 },
  async (request) => {
    await requirePlatformAdministrator(request);

    const data = (request.data ?? {}) as Record<string, unknown>;
    const link = text(data.link, 500);
    const message = text(data.message, 2000);

    // Only Zebron's own public pages.
    if (!/^https:\/\/zebron\.org\/[^\s]*$/.test(link)) {
      throw new HttpsError("invalid-argument", "Only zebron.org links can be posted.");
    }
    if (!message) {
      throw new HttpsError("invalid-argument", "Write a short message for the post.");
    }

    if (!isProduction()) {
      throw new HttpsError("failed-precondition", "Posting to Facebook only works on the live Zebron, not in staging.");
    }

    const token = FACEBOOK_PAGE_TOKEN.value();
    const pageId = FACEBOOK_PAGE_ID.value();
    if (!token || !pageId) {
      throw new HttpsError("failed-precondition", "Posting to Facebook isn't set up yet: add the Page ID and Page access token.");
    }

    const body = new URLSearchParams({ message, link, access_token: token });
    let response: Response;
    try {
      response = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(pageId)}/feed`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
    } catch (error) {
      logger.error("Facebook post could not be sent.", { error: error instanceof Error ? error.message : String(error) });
      throw new HttpsError("unavailable", "Facebook could not be reached. Try again.");
    }

    const result = (await response.json().catch(() => ({}))) as { id?: string; error?: { message?: string; code?: number } };
    if (!response.ok || !result.id) {
      // Never log the token; Facebook's error message is safe to keep.
      logger.error("Facebook refused the post.", { status: response.status, code: result.error?.code, message: result.error?.message });
      const expired = result.error?.code === 190;
      throw new HttpsError(
        "failed-precondition",
        expired ?
          "The Facebook Page access token has expired or was revoked. Create a new one and save it again." :
          `Facebook refused the post: ${result.error?.message ?? "unknown error"}`,
      );
    }

    const postId = result.id;
    const url = `https://www.facebook.com/${postId}`;
    await getFirestore().collection("facebookPosts").add({
      link,
      message,
      postId,
      url,
      postedBy: request.auth?.uid ?? null,
      postedAt: FieldValue.serverTimestamp(),
    });
    logger.info("Posted to the Facebook Page.", { link, postId });

    return { postId, url };
  },
);
