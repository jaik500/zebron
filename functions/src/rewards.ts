/**
 * RondConnect rewards (Cameroon launch campaign). The rules are in
 * rewards-policy.ts; the plan in docs/CAMEROON-LAUNCH-REWARDS-PROPOSAL.md.
 *
 * Data (browsers only read; every write is here):
 * - rewardProgram/current: the campaign (dates, points, caps, tiers); read
 *   by everyone, saved by platform admins through rewardsAdminAction.
 * - rewardMembers/{uid}: a member's place in the program: Mobile Money
 *   number, points, tier, active days, who invited them, review and payout;
 *   read by the member and platform admins.
 *   rewardMembers/{uid}/ledger/{YYYY-MM-DD}: points earned that day.
 * - rewardPayoutNumbers/{+237...}: one account per number (server only).
 * - rewardInviteCodes/{code}: who an invitation link belongs to (server only).
 * - rewardEvents/{id}: actions recorded where they happen when nothing else
 *   keeps a dated record (company page listed); server only.
 *
 * Functions:
 * - rewardsAction (members): join, attachInvite, activeDay.
 * - rewardsAdminAction (platform admins): saveProgram, setStatus, review,
 *   markPaid, runNow.
 * - computeRewardPoints: every night at 01:30 Douala time, works out the
 *   days since the last run from records Zebron already keeps.
 */
import "./firebase-admin";

import {getAuth} from "firebase-admin/auth";
import {FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {onSchedule} from "firebase-functions/v2/scheduler";

import {requirePlatformAdministrator} from "./platform-admin-authorization";
import {
  DayFacts,
  MemberState,
  NO_FACTS,
  RewardAction,
  RewardProgram,
  addDays,
  checkJoin,
  checkProgram,
  dayStartMs,
  daysBetween,
  doualaDay,
  helpfulPostsByAuthor,
  inviteCounts,
  isInviteCode,
  isRunningOn,
  newInviteCode,
  programFrom,
  qualifies,
  scoreDay,
} from "./rewards-policy";

const REGION = "us-central1";
const PROGRAM = "rewardProgram/current";
const MEMBERS = "rewardMembers";
const DAY_MS = 86400000;
/** The job catches up at most this many missed days per run. */
const MAX_DAYS_PER_RUN = 7;
/** An invitation link counts only for accounts this new. */
const INVITE_ATTACH_MS = 3 * DAY_MS;
const STAFF_ROLES = ["platform-admin", "operator", "support", "auditor"];

const db = () => getFirestore();
const safeId = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
const numbers = (value: unknown): number[] =>
  Array.isArray(value) ? value.filter((item): item is number => typeof item === "number") : [];
const record = (value: unknown): Record<string, number> =>
  value && typeof value === "object" ? value as Record<string, number> : {};

let cachedProgram: {program: RewardProgram; at: number} | null = null;

/**
 * The program, kept 5 minutes per instance so activeDay costs no read.
 * @param {boolean} fresh Read it again.
 * @return {Promise<RewardProgram>} The program.
 */
async function loadProgram(fresh = false): Promise<RewardProgram> {
  if (!fresh && cachedProgram && Date.now() - cachedProgram.at < 300000) return cachedProgram.program;
  const program = programFrom((await db().doc(PROGRAM).get()).data());
  cachedProgram = {program, at: Date.now()};
  return program;
}

// ---------------------------------------------------------------------------
// Members
// ---------------------------------------------------------------------------

/**
 * A member's actions: join (Mobile Money number, operator, date of birth,
 * rules accepted), attachInvite (a new account opened from an invitation
 * link) and activeDay (once a day from the app, for active weeks and
 * invited members).
 */
export const rewardsAction = onCall({region: REGION}, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign in to take part in Zebron rewards.");
  const data = (request.data ?? {}) as Record<string, unknown>;
  switch (data.action) {
  case "join": return join(uid, data);
  case "attachInvite": return attachInvite(uid, data.code);
  case "activeDay": return activeDay(uid);
  default: throw new HttpsError("invalid-argument", "Unknown rewards action.");
  }
});

/**
 * Joins the program.
 * @param {string} uid The member.
 * @param {Record<string, unknown>} data The form.
 * @return {Promise<object>} The invitation code.
 */
async function join(uid: string, data: Record<string, unknown>) {
  const program = await loadProgram(true);
  const today = doualaDay(Date.now());
  if (!program.active || today > program.endDate) {
    throw new HttpsError("failed-precondition", "Zebron rewards are not open at the moment.");
  }
  const checked = checkJoin(data, Date.now());
  if (!checked.ok) throw new HttpsError("invalid-argument", checked.message);
  const details = checked.value;

  const [user, profile, authUser] = await Promise.all([
    db().doc(`users/${uid}`).get(),
    db().doc(`communityProfiles/${uid}`).get(),
    getAuth().getUser(uid),
  ]);
  const platformRole = user.get("platformRole");
  if ((typeof platformRole === "string" && STAFF_ROLES.includes(platformRole)) ||
    (platformRole === undefined && user.get("role") === "admin")) {
    throw new HttpsError("permission-denied", "Zebron staff cannot take part in Zebron rewards.");
  }
  const name = [profile.get("displayName"), user.get("displayName"), authUser.displayName]
    .find((value) => typeof value === "string" && value.trim()) as string | undefined;

  const memberRef = db().doc(`${MEMBERS}/${uid}`);
  const numberRef = db().doc(`rewardPayoutNumbers/${details.payoutNumber}`);

  return db().runTransaction(async (transaction) => {
    const [member, number] = await Promise.all([transaction.get(memberRef), transaction.get(numberRef)]);
    if (member.get("enrolled") === true) {
      throw new HttpsError("already-exists", "You have already joined. To change your number, contact Zebron support.");
    }
    if (number.exists && number.get("uid") !== uid) {
      throw new HttpsError("already-exists",
        "This number is already used by another account. Each person takes part once, with one number.");
    }
    // A fresh code; a clash among 31^8 codes is unlikely, but checked.
    let code = newInviteCode();
    for (let i = 0; i < 3; i++) {
      if (!(await transaction.get(db().doc(`rewardInviteCodes/${code}`))).exists) break;
      code = newInviteCode();
    }
    const created = Date.parse(authUser.metadata.creationTime);
    transaction.set(numberRef, {uid, createdAt: FieldValue.serverTimestamp()});
    transaction.set(db().doc(`rewardInviteCodes/${code}`), {uid, createdAt: FieldValue.serverTimestamp()});
    transaction.set(memberRef, {
      uid,
      name: (name ?? "").trim().slice(0, 120),
      enrolled: true,
      enrolledAt: FieldValue.serverTimestamp(),
      status: "active",
      payoutNumber: details.payoutNumber,
      operator: details.operator,
      birthDate: details.birthDate,
      minor: details.minor,
      inviteCode: code,
      accountCreatedAt: Timestamp.fromMillis(Number.isFinite(created) ? created : Date.now()),
      qualified: false,
      points: member.get("points") ?? 0,
      byAction: member.get("byAction") ?? {},
      counts: member.get("counts") ?? {},
      courseIds: member.get("courseIds") ?? [],
      quizIds: member.get("quizIds") ?? [],
      weeksCounted: member.get("weeksCounted") ?? [],
      activeDays: FieldValue.arrayUnion(today),
      updatedAt: FieldValue.serverTimestamp(),
    }, {merge: true});
    return {inviteCode: code};
  });
}

/**
 * Records who invited a new account (from ?ref= on a Zebron link).
 * @param {string} uid The new member.
 * @param {unknown} code The invitation code.
 * @return {Promise<object>} Whether it was recorded.
 */
async function attachInvite(uid: string, code: unknown) {
  if (!isInviteCode(code)) return {attached: false};
  const authUser = await getAuth().getUser(uid);
  const created = Date.parse(authUser.metadata.creationTime);
  if (!Number.isFinite(created) || Date.now() - created > INVITE_ATTACH_MS) return {attached: false};

  const owner = await db().doc(`rewardInviteCodes/${code}`).get();
  const inviterId = owner.get("uid");
  if (!safeId(inviterId) || inviterId === uid) return {attached: false};

  const memberRef = db().doc(`${MEMBERS}/${uid}`);
  return db().runTransaction(async (transaction) => {
    const member = await transaction.get(memberRef);
    if (member.get("invitedBy")) return {attached: false};
    transaction.set(memberRef, {
      uid,
      invitedBy: inviterId,
      invitedAt: FieldValue.serverTimestamp(),
      signupDay: doualaDay(created),
      enrolled: member.get("enrolled") === true,
      activeDays: FieldValue.arrayUnion(doualaDay(Date.now())),
      updatedAt: FieldValue.serverTimestamp(),
    }, {merge: true});
    return {attached: true};
  });
}

/**
 * Marks today as an active day for a member in the program (or invited to
 * it). One write, no read: update() fails quietly when there is no record.
 * @param {string} uid The member.
 * @return {Promise<object>} Whether it was recorded.
 */
async function activeDay(uid: string) {
  const program = await loadProgram();
  const today = doualaDay(Date.now());
  if (!isRunningOn(program, today) && !(program.active && today < program.startDate)) {
    return {recorded: false};
  }
  try {
    await db().doc(`${MEMBERS}/${uid}`).update({activeDays: FieldValue.arrayUnion(today)});
    return {recorded: true};
  } catch {
    return {recorded: false};
  }
}

// ---------------------------------------------------------------------------
// Administration
// ---------------------------------------------------------------------------

/**
 * Platform admins: saveProgram {program}, setStatus {uid, status, note}
 * (active, excluded or void: fraud voids all points), review {uid, note},
 * markPaid {uid, amountFcfa, method, reference, replace} (active, qualified
 * members, once; replace: true corrects a payment already recorded), runNow
 * (works out the days the nightly job has not done yet).
 */
export const rewardsAdminAction = onCall({region: REGION, timeoutSeconds: 540, memory: "512MiB"}, async (request) => {
  await requirePlatformAdministrator(request);
  const by = request.auth?.uid ?? "";
  const data = (request.data ?? {}) as Record<string, unknown>;
  const memberRef = () => {
    if (!safeId(data.uid)) throw new HttpsError("invalid-argument", "Choose a member.");
    return db().doc(`${MEMBERS}/${data.uid}`);
  };
  const note = typeof data.note === "string" ? data.note.trim().slice(0, 500) : "";

  switch (data.action) {
  case "saveProgram": {
    const input = (data.program ?? {}) as Record<string, unknown>;
    const checked = checkProgram(input);
    if (!checked.ok) throw new HttpsError("invalid-argument", checked.message);
    // The job's own field stays as it is.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const {lastProcessedDay, ...program} = checked.value;
    await db().doc(PROGRAM).set({...program, updatedAt: FieldValue.serverTimestamp(), updatedBy: by}, {merge: true});
    cachedProgram = null;
    return {saved: true};
  }
  case "setStatus": {
    if (!["active", "excluded", "void"].includes(data.status as string)) {
      throw new HttpsError("invalid-argument", "Choose active, excluded or void.");
    }
    await memberRef().update({
      status: data.status, statusNote: note, statusBy: by, statusAt: FieldValue.serverTimestamp(),
    });
    return {saved: true};
  }
  case "review": {
    await memberRef().update({review: {by, note, at: FieldValue.serverTimestamp()}});
    return {saved: true};
  }
  case "markPaid": {
    const amount = data.amountFcfa;
    if (typeof amount !== "number" || !Number.isInteger(amount) || amount <= 0 || amount > 10000000) {
      throw new HttpsError("invalid-argument", "Enter the amount paid in FCFA.");
    }
    const method = typeof data.method === "string" ? data.method.trim().slice(0, 60) : "";
    if (!method) throw new HttpsError("invalid-argument", "Say how it was paid (for example MTN Mobile Money).");
    const reference = typeof data.reference === "string" ? data.reference.trim().slice(0, 120) : "";
    const ref = memberRef();
    await db().runTransaction(async (transaction) => {
      const member = await transaction.get(ref);
      if (member.get("enrolled") !== true) {
        throw new HttpsError("not-found", "This member is not in the rewards.");
      }
      if ((member.get("status") ?? "active") !== "active" || member.get("qualified") !== true) {
        throw new HttpsError("failed-precondition", "An excluded, voided or not yet qualified member cannot be paid.");
      }
      if (member.get("payout") && data.replace !== true) {
        throw new HttpsError("already-exists", "This member is already marked as paid.");
      }
      transaction.update(ref, {
        payout: {amountFcfa: amount, method, reference, by, at: FieldValue.serverTimestamp()},
      });
    });
    return {saved: true};
  }
  case "runNow": {
    const days = await catchUp();
    return {days};
  }
  default: throw new HttpsError("invalid-argument", "Unknown rewards action.");
  }
});

// ---------------------------------------------------------------------------
// Daily points
// ---------------------------------------------------------------------------

/** Every night at 01:30 in Douala: the days not yet worked out. */
export const computeRewardPoints = onSchedule(
  {region: REGION, schedule: "30 1 * * *", timeZone: "Africa/Douala", timeoutSeconds: 540, memory: "512MiB"},
  async () => {
    const days = await catchUp();
    if (days.length) logger.info("Reward points worked out", {days});
  },
);

/**
 * Works out every finished campaign day since the last one done (up to 7).
 * @return {Promise<string[]>} The days done.
 */
async function catchUp(): Promise<string[]> {
  const program = await loadProgram(true);
  if (!program.active) return [];
  const yesterday = doualaDay(Date.now() - DAY_MS);
  const last = yesterday < program.endDate ? yesterday : program.endDate;
  let day = program.lastProcessedDay ? addDays(program.lastProcessedDay, 1) : program.startDate;
  if (day < program.startDate) day = program.startDate;
  const done: string[] = [];
  while (day <= last && done.length < MAX_DAYS_PER_RUN) {
    await processDay(program, day);
    await db().doc(PROGRAM).set({lastProcessedDay: day}, {merge: true});
    program.lastProcessedDay = day;
    done.push(day);
    day = addDays(day, 1);
  }
  cachedProgram = null;
  return done;
}

interface StoredMember extends MemberState {
  uid: string;
  enrolled: boolean;
  status: string;
  qualified: boolean;
  lastDay: string;
  invitedBy: string;
  inviteCounted: boolean;
  signupDay: string;
  accountCreatedMs: number;
}

/**
 * A member as the job needs it.
 * @param {FirebaseFirestore.QueryDocumentSnapshot} snap rewardMembers/{uid}.
 * @return {StoredMember} The member.
 */
function memberFrom(snap: FirebaseFirestore.QueryDocumentSnapshot): StoredMember {
  const data = snap.data();
  const created = data.accountCreatedAt instanceof Timestamp ? data.accountCreatedAt.toMillis() : Date.now();
  return {
    uid: snap.id,
    enrolled: data.enrolled === true,
    status: typeof data.status === "string" ? data.status : "active",
    qualified: data.qualified === true,
    lastDay: typeof data.lastDay === "string" ? data.lastDay : "",
    invitedBy: typeof data.invitedBy === "string" ? data.invitedBy : "",
    inviteCounted: data.inviteCounted === true,
    signupDay: typeof data.signupDay === "string" ? data.signupDay : doualaDay(created),
    accountCreatedMs: created,
    points: typeof data.points === "number" ? data.points : 0,
    byAction: record(data.byAction),
    counts: record(data.counts),
    courseIds: strings(data.courseIds),
    quizIds: strings(data.quizIds),
    weeksCounted: numbers(data.weeksCounted),
    activeDays: strings(data.activeDays),
  };
}

/**
 * Account creation times from Firebase Auth (no Firestore reads), 100 at a time.
 * @param {string[]} uids The accounts.
 * @return {Promise<Map<string, number>>} uid → created (ms).
 */
async function accountAges(uids: string[]): Promise<Map<string, number>> {
  const result = new Map<string, number>();
  const unique = [...new Set(uids)];
  for (let i = 0; i < unique.length; i += 100) {
    const found = await getAuth().getUsers(unique.slice(i, i + 100).map((uid) => ({uid})));
    for (const user of found.users) {
      const created = Date.parse(user.metadata.creationTime);
      if (Number.isFinite(created)) result.set(user.uid, created);
    }
  }
  return result;
}

/**
 * Whether a member did something real (for qualifying): a post, a
 * connection, a Market item or a service. One small query each, only for
 * members not yet qualified.
 * @param {string} uid The member.
 * @return {Promise<boolean>} True when they did.
 */
async function hasRealAction(uid: string): Promise<boolean> {
  const checks = [
    db().collection("communityPosts").where("authorId", "==", uid).limit(1),
    db().collection("connections").where("userIds", "array-contains", uid).where("status", "==", "accepted").limit(1),
    db().collection("marketItems").where("sellerId", "==", uid).limit(1),
    db().collection("serviceListings").where("sellerId", "==", uid).limit(1),
  ];
  for (const query of checks) {
    try {
      if (!(await query.get()).empty) return true;
    } catch (error) {
      logger.warn("rewards: real-action check failed", {uid, error: String(error)});
    }
  }
  return false;
}

/**
 * Works out one day for every member in the program.
 * @param {RewardProgram} program The program.
 * @param {string} day YYYY-MM-DD (Douala).
 */
async function processDay(program: RewardProgram, day: string): Promise<void> {
  const start = Timestamp.fromMillis(dayStartMs(day));
  const end = Timestamp.fromMillis(dayStartMs(addDays(day, 1)));
  const minAgeMs = program.minAccountAgeDays * DAY_MS;

  const snapshot = await db().collection(MEMBERS).where("enrolled", "==", true).get();
  const members = new Map<string, StoredMember>();
  snapshot.docs.forEach((doc) => members.set(doc.id, memberFrom(doc)));
  if (!members.size) return;
  const counting = (uid: string) => {
    const member = members.get(uid);
    return !!member && member.status === "active" && member.lastDay < day;
  };

  const facts = new Map<string, DayFacts>();
  const factsOf = (uid: string): DayFacts => {
    let found = facts.get(uid);
    if (!found) {
      found = {...NO_FACTS, helpfulPosts: [], courseIds: [], quizIds: [], companyPages: []};
      facts.set(uid, found);
    }
    return found;
  };

  // Helpful contributions: public posts made the day before (so they had
  // a full day and survived 24 hours) with 3+ distinct people reacting or
  // commenting.
  const postsDay = addDays(day, -1);
  const posts = await db().collection("communityPosts")
    .where("createdAt", ">=", Timestamp.fromMillis(dayStartMs(postsDay)))
    .where("createdAt", "<", start)
    .get();
  const candidates = posts.docs.filter((post) => {
    const data = post.data();
    return counting(data.authorId) && !data.organizationId && !data.communityId &&
      data.status === "published" && data.moderationStatus === "approved";
  });
  const engaged: {postId: string; authorId: string; people: string[]}[] = [];
  for (const post of candidates) {
    const [reactions, comments] = await Promise.all([
      post.ref.collection("reactions").select().get(),
      post.ref.collection("comments").select("authorId", "status").get(),
    ]);
    const people = [
      ...reactions.docs.map((doc) => doc.id),
      ...comments.docs.filter((doc) => doc.get("status") !== "deleted").map((doc) => doc.get("authorId") as string),
    ].filter(safeId);
    engaged.push({postId: post.id, authorId: post.get("authorId"), people});
  }

  // Engaged reach: distinct people who opened the member's posts that day
  // (communityPosts/{id}/views/{uid}, written by recordCommunityPostView).
  const views = await db().collectionGroup("views")
    .where("lastViewedAt", ">=", start)
    .where("lastViewedAt", "<", end)
    .select("authorId", "userId")
    .get();
  const viewers = new Map<string, Set<string>>();
  for (const view of views.docs) {
    const authorId = view.get("authorId");
    const viewerId = view.get("userId");
    if (!counting(authorId) || !safeId(viewerId) || viewerId === authorId) continue;
    const set = viewers.get(authorId) ?? new Set<string>();
    set.add(viewerId);
    viewers.set(authorId, set);
  }

  const ages = await accountAges([
    ...engaged.flatMap((post) => post.people),
    ...[...viewers.values()].flatMap((set) => [...set]),
  ]);
  const oldEnough = (uid: string) => {
    const created = ages.get(uid);
    return created !== undefined && dayStartMs(day) - created >= minAgeMs;
  };
  for (const [authorId, postIds] of helpfulPostsByAuthor(engaged, oldEnough)) {
    factsOf(authorId).helpfulPosts = postIds;
  }
  for (const [authorId, set] of viewers) {
    factsOf(authorId).reachPeople = [...set].filter(oldEnough).length;
  }

  // Courses completed and Test Center exams passed that day.
  const [courses, exams, events] = await Promise.all([
    db().collectionGroup("courseProgress").where("completedAt", ">=", start).where("completedAt", "<", end)
      .select("userId", "courseId", "status").get(),
    db().collection("quizResults").where("completedAt", ">=", start).where("completedAt", "<", end)
      .select("userId", "quizId", "scorePercentage", "mode").get(),
    db().collection("rewardEvents").where("at", ">=", start).where("at", "<", end).get(),
  ]);
  for (const doc of courses.docs) {
    const uid = doc.get("userId");
    if (counting(uid) && doc.get("status") === "completed" && safeId(doc.get("courseId"))) {
      factsOf(uid).courseIds.push(doc.get("courseId"));
    }
  }
  for (const doc of exams.docs) {
    const uid = doc.get("userId");
    const score = doc.get("scorePercentage");
    if (counting(uid) && doc.get("mode") === "exam" && typeof score === "number" &&
      score >= program.examPassPercent && safeId(doc.get("quizId"))) {
      factsOf(uid).quizIds.push(doc.get("quizId"));
    }
  }
  for (const doc of events.docs) {
    const uid = doc.get("uid");
    if (counting(uid) && doc.get("action") === "companyPage" && safeId(doc.get("ref"))) {
      factsOf(uid).companyPages.push(doc.get("ref"));
    }
  }

  // Qualifying: account old enough and one real action. Once qualified,
  // a member stays qualified.
  const newlyQualified = new Set<string>();
  for (const member of members.values()) {
    if (member.qualified || member.status !== "active") continue;
    if (dayStartMs(addDays(day, 1)) - member.accountCreatedMs < minAgeMs) continue;
    const fact = facts.get(member.uid);
    const earnedSomething = !!fact && (fact.helpfulPosts.length > 0 || fact.courseIds.length > 0 ||
      fact.quizIds.length > 0 || fact.companyPages.length > 0);
    if (qualifies(daysBetween(doualaDay(member.accountCreatedMs), day) + 1, program.minAccountAgeDays,
      earnedSomething || await hasRealAction(member.uid))) {
      member.qualified = true;
      newlyQualified.add(member.uid);
    }
  }

  // Invited members who now count for whoever invited them. While the
  // inviter has not qualified, the invitation waits instead of being used up.
  const invitesCounted = new Set<string>();
  for (const member of members.values()) {
    if (!member.invitedBy || member.inviteCounted || !counting(member.invitedBy) ||
      !members.get(member.invitedBy)?.qualified) continue;
    if (inviteCounts({...member}, day)) {
      factsOf(member.invitedBy).invitesCounted += 1;
      invitesCounted.add(member.uid);
    }
  }

  // Write: one update per member who changed, plus that day's ledger entry.
  let batch = db().batch();
  let writes = 0;
  const flush = async () => {
    if (writes) await batch.commit();
    batch = db().batch();
    writes = 0;
  };
  for (const member of members.values()) {
    const ref = db().doc(`${MEMBERS}/${member.uid}`);
    const update: Record<string, unknown> = {};
    if (newlyQualified.has(member.uid)) {
      update.qualified = true;
      update.qualifiedAt = FieldValue.serverTimestamp();
    }
    if (invitesCounted.has(member.uid)) update.inviteCounted = true;

    if (counting(member.uid)) {
      // Points count only once a member qualifies (the proposal, section 2).
      const result = scoreDay(program, day, member, member.qualified ? (facts.get(member.uid) ?? NO_FACTS) : NO_FACTS);
      update.lastDay = day;
      if (result.total > 0) {
        Object.assign(update, {
          points: result.state.points,
          byAction: result.state.byAction,
          counts: result.state.counts,
          courseIds: result.state.courseIds,
          quizIds: result.state.quizIds,
          weeksCounted: result.state.weeksCounted,
        });
        batch.set(ref.collection("ledger").doc(day), {
          day, points: result.total, items: result.earned as Record<RewardAction, number>,
          createdAt: FieldValue.serverTimestamp(),
        });
        writes++;
      }
    }
    if (!Object.keys(update).length) continue;
    update.updatedAt = FieldValue.serverTimestamp();
    batch.update(ref, update);
    writes++;
    if (writes >= 400) await flush();
  }
  await flush();
}

/**
 * Records that a company page became listed (an organization approved by
 * Zebron), for the owner's company-page points. Called by the company page
 * trigger; the job counts it only if the owner is in the program.
 * @param {string} organizationId The organization.
 * @param {unknown} ownerUserId Its owner.
 * @param {string} country Its country code.
 */
export async function recordCompanyPageListed(
  organizationId: string, ownerUserId: unknown, country: string,
): Promise<void> {
  if (!safeId(ownerUserId) || country !== "CM") return;
  try {
    await db().doc(`rewardEvents/companyPage_${organizationId}`).create({
      uid: ownerUserId, action: "companyPage", ref: organizationId, at: FieldValue.serverTimestamp(),
    });
  } catch {
    // Already recorded: a page counts once.
  }
}
