import { createHash } from "node:crypto";

/**
 * "Report a problem" from the Zebron POS window (ZEB-POS-ARC-004): what the
 * till adds to a ticket. The till gives each report an ID once; the ticket's
 * document ID is made from it, so the same report never makes two tickets,
 * whoever sends it and however often. No Firestore here: tested on its own.
 */

/** Reports one shop can send per hour, besides each person's 20 tickets a day. */
export const SHOP_HOURLY_LIMIT = 10;

export interface TillReport {
  storeId: string;
  register: string;
  version: string;
  language: "en" | "fr";
  /** The till had a connection when the report was written. */
  online: boolean;
  /** When it was written, on the till's clock. */
  writtenAt: string | null;
  /** Who wrote it, when someone else sends it. */
  writtenBy: string | null;
  unsent: number;
  refused: number;
  errorId: string | null;
  errorAt: string | null;
}

/** The report's own ID, or null when none was given. Throws when it cannot be one. */
export function reportRequestId(value: unknown): string | null {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)) throw new Error("requestId");
  return value.toLowerCase();
}

/** The ticket's document ID: the same for every sending of one report in one organization. */
export function reportDocumentId(organizationId: string, requestId: string): string {
  return `till_${createHash("sha256").update(`${organizationId}/${requestId}`).digest("hex").slice(0, 40)}`;
}

const text = (value: unknown, max: number): string => (typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "");
const count = (value: unknown): number => (typeof value === "number" && Number.isInteger(value) && value > 0 ? Math.min(value, 100_000) : 0);
const time = (value: unknown): string | null => {
  const at = typeof value === "string" ? Date.parse(value) : NaN;
  return Number.isNaN(at) ? null : new Date(at).toISOString();
};

/** What the till says about itself, cut to size. Throws when the shop or till is missing. */
export function cleanTillReport(value: unknown): TillReport | null {
  if (value === undefined || value === null) return null;
  const data = value as Record<string, unknown>;
  const register = text(data.register, 20);
  if (typeof data.storeId !== "string" || !/^[\w-]{1,128}$/.test(data.storeId) || !register) throw new Error("till");
  const errorId = text(data.errorId, 20);
  const known = /^ZPOS-[A-Z]{2,6}-\d{3}$/.test(errorId);
  return {
    storeId: data.storeId,
    register,
    version: text(data.version, 40),
    language: data.language === "fr" ? "fr" : "en",
    online: data.online === true,
    writtenAt: time(data.writtenAt),
    writtenBy: text(data.writtenBy, 120) || null,
    unsent: count(data.unsent),
    refused: count(data.refused),
    errorId: known ? errorId : null,
    errorAt: known ? time(data.errorAt) : null,
  };
}
