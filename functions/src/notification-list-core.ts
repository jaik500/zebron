/* eslint-disable max-len */
/** Which phone notifications are also kept in the list under the bell (users/{uid}/notifications). No Firebase here: tests/unit/notification-list-core.test.ts. */

/** The application shown in the list. */
export type ListedKind = "jobs" | "support" | "bookings" | "quiz" | "orders";
const LISTED: readonly string[] = ["jobs", "support", "bookings", "orders"];

export interface ListedMessage {
  category: string;
  title: string;
  body: string;
  url: string;
  tag?: string;
  listAs?: ListedKind;
  listId?: string;
  /** An appointment near: its start (milliseconds) and time zone, for the small notice on the screen. */
  startsAt?: number;
  timeZone?: string;
}

const short = (value: unknown, max: number): string => (typeof value === "string" ? value.trim().slice(0, max) : "");

/**
 * The line to keep, or null when this category has its own list (learning, community,
 * chat). The same id again (a new reply on a ticket) replaces the line and makes it new.
 */
export function listedUpdate(message: ListedMessage): { id: string; fields: { kind: ListedKind; title: string; body: string; link: string; startsAt?: number; timeZone?: string } } | null {
  const kind = message.listAs ?? (LISTED.includes(message.category) ? (message.category as ListedKind) : null);
  const key = message.listId ?? message.tag;
  if (!kind || !key) return null;
  return {
    id: `${kind}_${key.replace(/[^A-Za-z0-9_-]/g, "_")}`.slice(0, 300),
    fields: {
      kind,
      title: short(message.title, 200) || "Zebron",
      body: short(message.body, 300),
      link: /^\/(?![/\\])/.test(message.url) ? short(message.url, 300) : "/notifications",
      ...(message.startsAt ? { startsAt: message.startsAt, timeZone: short(message.timeZone, 60) } : {}),
    },
  };
}
