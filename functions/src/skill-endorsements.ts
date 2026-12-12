import "./firebase-admin";

import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {onDocumentWritten} from "firebase-functions/v2/firestore";

/**
 * Skill endorsements (network plan 1e): the newly endorsed skills, compared
 * without case or extra spaces.
 * @param {unknown} before The skills before the change.
 * @param {unknown} after The skills after it.
 * @return {string[]} The skills endorsed by this change.
 */
export function newlyEndorsed(before: unknown, after: unknown): string[] {
  const key = (skill: string) =>
    skill.trim().replace(/\s+/g, " ").toLowerCase();
  const list = (value: unknown): string[] => Array.isArray(value) ?
    value.filter((s): s is string => typeof s === "string") : [];
  const had = new Set(list(before).map(key));
  const seen = new Set<string>();
  return list(after).filter((skill) => {
    const k = key(skill);
    if (had.has(k) || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * Tells a member on the Notifications page when someone endorses their
 * skills (communityProfiles/{userId}/endorsements/{endorserId}).
 */
export const notifyOnSkillEndorsement = onDocumentWritten(
  "communityProfiles/{userId}/endorsements/{endorserId}",
  async (event) => {
    const {userId, endorserId} = event.params;
    const after = event.data?.after?.data();
    if (!after || userId === endorserId) return;
    const skills = newlyEndorsed(
      event.data?.before?.data()?.skills, after.skills);
    if (!skills.length) return;
    const name = String(after.displayName || "A member").slice(0, 120);
    const shown = skills.slice(0, 3).join(", ") +
      (skills.length > 3 ? "…" : "");
    await getFirestore().collection("communityNotifications").add({
      recipientId: userId,
      actorId: endorserId,
      actorDisplayName: name,
      actorPhotoUrl: String(after.photoUrl ?? "").slice(0, 1000),
      type: "system",
      message: `${name} endorsed your skills: ${shown}.`,
      route: `/community/users/${userId}`,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    });
  },
);
