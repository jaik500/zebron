/**
 * Connections (RondConnect, two-way: request and accept). Pure decisions
 * for connectionAction (connections.ts), tested in
 * tests/unit/connections-policy.test.ts.
 *
 * connections/{pairId}: pairId is the two uids sorted and joined with "_";
 * {userIds, requesterId, recipientId, status, people, createdAt, updatedAt,
 * acceptedAt?, closedAt?}. status: pending | accepted | ignored | withdrawn.
 * Ignored and withdrawn invitations are kept so the same person cannot
 * invite again before INVITE_COOLDOWN_DAYS have passed; removing a
 * connection deletes the document.
 */

export type ConnectionStatus =
  "pending" | "accepted" | "ignored" | "withdrawn";
export type ConnectionAction =
  "request" | "accept" | "ignore" | "withdraw" | "remove";

export const CONNECTION_ACTIONS: readonly ConnectionAction[] =
  ["request", "accept", "ignore", "withdraw", "remove"];

/** Pending invitations a member may have sent at one time. */
export const MAX_PENDING_SENT = 50;

/** Days before an ignored or withdrawn invitation can be sent again. */
export const INVITE_COOLDOWN_DAYS = 21;

const DAY_MS = 86_400_000;

export interface StoredConnection {
  status: ConnectionStatus;
  requesterId: string;
  recipientId: string;
  /** When it was ignored or withdrawn (milliseconds), else 0. */
  closedAtMs: number;
}

export type RefuseCode = "already-exists" | "failed-precondition" |
  "not-found";

export type ConnectionDecision =
  | {kind: "invite"}
  | {kind: "accept"}
  | {kind: "ignore"}
  | {kind: "withdraw"}
  | {kind: "remove"}
  | {
      kind: "refuse";
      code: RefuseCode;
      message: string;
      retryAfterMs?: number;
    };

/**
 * A refusal.
 * @param {RefuseCode} code The error code.
 * @param {string} message The message shown.
 * @return {ConnectionDecision} The decision.
 */
function refuse(code: RefuseCode, message: string): ConnectionDecision {
  return {kind: "refuse", code, message};
}

/**
 * The id of the connection between two members: both uids, sorted.
 * @param {string} a One uid.
 * @param {string} b The other uid.
 * @return {string} The document id.
 */
export function pairId(a: string, b: string): string {
  return a < b ? `${a}_${b}` : `${b}_${a}`;
}

/**
 * What an action does, given the connection stored between the caller and
 * the other member (null when there is none).
 * @param {ConnectionAction} action What the caller asked for.
 * @param {string} callerId The signed-in member.
 * @param {StoredConnection | null} stored The current connection document.
 * @param {number} nowMs The time now, in milliseconds.
 * @return {ConnectionDecision} What to do.
 */
export function decideConnection(
  action: ConnectionAction,
  callerId: string,
  stored: StoredConnection | null,
  nowMs: number,
): ConnectionDecision {
  const pending = stored?.status === "pending";
  const accepted = stored?.status === "accepted";
  const iSent = stored?.requesterId === callerId;
  const noInvitation = refuse("not-found",
    "This invitation is no longer open.");

  switch (action) {
  case "request": {
    if (accepted) {
      return refuse("already-exists", "You are already connected.");
    }
    if (pending && iSent) {
      return refuse("already-exists",
        "Your invitation is waiting for an answer.");
    }
    // They invited you already: inviting back accepts.
    if (pending) return {kind: "accept"};
    if (stored && iSent) {
      const retryAfterMs = stored.closedAtMs + INVITE_COOLDOWN_DAYS * DAY_MS;
      if (nowMs < retryAfterMs) {
        return {
          kind: "refuse",
          code: "failed-precondition",
          message: "You can invite this member again later.",
          retryAfterMs,
        };
      }
    }
    return {kind: "invite"};
  }
  case "accept":
    return pending && !iSent ? {kind: "accept"} : noInvitation;
  case "ignore":
    return pending && !iSent ? {kind: "ignore"} : noInvitation;
  case "withdraw":
    return pending && iSent ? {kind: "withdraw"} : noInvitation;
  case "remove":
    return accepted ? {kind: "remove"} :
      refuse("not-found", "You are not connected.");
  }
  return noInvitation;
}

/**
 * The name, photo and headline shown in connection lists (no other fields).
 * @param {Record<string, unknown> | undefined} profile communityProfiles/{uid}.
 * @param {string} fallbackName A name when the profile has none.
 * @return {{displayName: string, photoUrl: string, headline: string}} Card.
 */
export function personCard(
  profile: Record<string, unknown> | undefined,
  fallbackName = "Member",
): {displayName: string; photoUrl: string; headline: string} {
  const text = (value: unknown, max: number) =>
    typeof value === "string" ? value.trim().slice(0, max) : "";
  const photo = text(profile?.photoUrl, 1000);
  return {
    displayName: text(profile?.displayName, 120) || fallbackName,
    photoUrl: /^https:\/\//i.test(photo) ? photo : "",
    headline: text(profile?.headline, 120),
  };
}
