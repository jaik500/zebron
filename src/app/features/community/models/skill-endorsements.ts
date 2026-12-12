/**
 * Skill endorsements (network plan 1e, docs/PROFESSIONAL-NETWORK-PLAN.md):
 * members endorse skills on someone's profile, one endorsement per person
 * per skill. Firestore: communityProfiles/{uid}/endorsements/{endorserUid}
 * = {skills, displayName, photoUrl, updatedAt}: one document per endorser,
 * written by the endorser only (firestore.rules).
 */
export interface SkillEndorsement {
  endorserId: string;
  skills: string[];
  displayName: string;
  photoUrl: string;
}

export interface SkillTally {
  count: number;
  endorsers: SkillEndorsement[];
}

export const MAX_ENDORSED_SKILLS = 50;

/** Skills compare without case or extra spaces ("Angular " = "angular"). */
export function skillKey(skill: string): string {
  return skill.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function readSkillEndorsement(endorserId: string, data: Record<string, unknown>): SkillEndorsement {
  const skills = Array.isArray(data['skills']) ? data['skills'].filter((s): s is string => typeof s === 'string') : [];
  return {
    endorserId,
    skills,
    displayName: typeof data['displayName'] === 'string' && data['displayName'] ? data['displayName'] : 'Member',
    photoUrl: typeof data['photoUrl'] === 'string' ? data['photoUrl'] : '',
  };
}

/**
 * Count, for each skill on the profile, who endorsed it. Endorsements of
 * skills no longer on the profile are left out; the profile owner's own
 * document (never allowed by the rules) is ignored.
 */
export function tallyEndorsements(
  profileSkills: readonly string[],
  endorsements: readonly SkillEndorsement[],
  ownerId: string,
): Map<string, SkillTally> {
  const tally = new Map<string, SkillTally>();
  for (const skill of profileSkills) tally.set(skillKey(skill), { count: 0, endorsers: [] });
  for (const endorsement of endorsements) {
    if (endorsement.endorserId === ownerId) continue;
    const keys = new Set(endorsement.skills.map(skillKey));
    for (const key of keys) {
      const entry = tally.get(key);
      if (!entry) continue;
      entry.count++;
      entry.endorsers.push(endorsement);
    }
  }
  return tally;
}

/** The viewer's endorsed skills after endorsing (or taking back) one. */
export function toggleSkill(endorsed: readonly string[], skill: string): string[] {
  const key = skillKey(skill);
  const kept = endorsed.filter((s) => skillKey(s) !== key);
  return kept.length < endorsed.length ? kept : [...kept, skill].slice(-MAX_ENDORSED_SKILLS);
}
