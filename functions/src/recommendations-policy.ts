/**
 * Written recommendations on RondConnect profiles. Pure checks for
 * recommendationAction (recommendations.ts), tested in
 * tests/unit/recommendations-policy.test.ts.
 *
 * communityProfiles/{userId}/recommendations/{authorId}: one per author,
 * {authorId, authorName, authorPhotoUrl, authorHeadline, relationship,
 * text, status, createdAt, updatedAt}. status: pending (waiting for the
 * member, shown only to the two of them) | shown | hidden (by the member).
 */

export type RecommendationStatus = "pending" | "shown" | "hidden";
export type RecommendationAction =
  "write" | "accept" | "hide" | "show" | "delete";

export const RECOMMENDATION_ACTIONS: readonly RecommendationAction[] =
  ["write", "accept", "hide", "show", "delete"];

/** How the author knows the member (labels in the app). */
export const RELATIONSHIPS = [
  "colleague",
  "managed",
  "reported",
  "client",
  "teacher",
  "studied",
  "other",
] as const;
export type Relationship = typeof RELATIONSHIPS[number];

export const MIN_TEXT = 20;
export const MAX_TEXT = 1000;

/**
 * The text and relationship of a recommendation, cleaned, or the message
 * to show when they are not acceptable.
 * @param {unknown} relationship How the author knows the member.
 * @param {unknown} text What they wrote.
 * @return {object} {relationship, text} or {error}.
 */
export function cleanRecommendation(
  relationship: unknown,
  text: unknown,
): {relationship: Relationship; text: string} | {error: string} {
  if (!RELATIONSHIPS.includes(relationship as Relationship)) {
    return {error: "Choose how you know this member."};
  }
  const body = typeof text === "string" ?
    text.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n").trim() :
    "";
  if (body.length < MIN_TEXT) {
    return {error: `Write at least ${MIN_TEXT} characters.`};
  }
  if (body.length > MAX_TEXT) {
    return {error: `Keep it to ${MAX_TEXT} characters.`};
  }
  return {relationship: relationship as Relationship, text: body};
}

/**
 * The status after the member (recipient) answers, or null when the
 * action does not apply to the current status.
 * @param {RecommendationAction} action accept, hide or show.
 * @param {RecommendationStatus} status The current status.
 * @return {RecommendationStatus | null} The new status.
 */
export function nextStatus(
  action: RecommendationAction,
  status: RecommendationStatus,
): RecommendationStatus | null {
  if (action === "accept" && status === "pending") return "shown";
  if (action === "hide" && status === "shown") return "hidden";
  if (action === "show" && status === "hidden") return "shown";
  return null;
}
