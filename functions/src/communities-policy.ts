/**
 * Joinable communities (network plan 1d): the rules the callables in
 * communities.ts apply, kept free of Firebase so unit tests cover them.
 *
 * communities/{communityId}: name, description, country (ISO code or ""
 * for every country), city, rules, visibility ("public": anyone joins;
 * "approval": a moderator approves), moderatorIds, memberCount,
 * pendingCount, active.
 * communityMembers/{communityId}_{userId}: status "member" or "pending",
 * role "moderator" or "member".
 */

export type CommunityVisibility = "public" | "approval";

export interface CommunityInput {
  name: string;
  description: string;
  country: string;
  city: string;
  rules: string;
  visibility: CommunityVisibility;
  active: boolean;
}

export const COMMUNITY_LIMITS = {
  name: 80,
  description: 600,
  city: 60,
  rules: 3000,
};

/** Text from the browser: a string, trimmed, at most max characters. */
function text(value: unknown, max: number): string | null {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length <= max ? trimmed : null;
}

/**
 * The community a form sent, cleaned; a message when something is wrong.
 * @param {unknown} raw What the browser sent.
 * @return {CommunityInput | string} The input, or what to fix.
 */
export function readCommunityInput(raw: unknown): CommunityInput | string {
  const data = (raw ?? {}) as Record<string, unknown>;
  const name = text(data.name, COMMUNITY_LIMITS.name);
  if (!name || name.length < 3) {
    return "Give the community a name (3 to 80 characters).";
  }
  const description = text(data.description, COMMUNITY_LIMITS.description);
  if (description === null) return "The description is too long.";
  const city = text(data.city, COMMUNITY_LIMITS.city);
  if (city === null) return "The city is too long.";
  const rules = text(data.rules, COMMUNITY_LIMITS.rules);
  if (rules === null) return "The rules are too long.";
  const country = text(data.country, 2);
  if (country === null || (country !== "" && !/^[A-Z]{2}$/.test(country))) {
    return "Choose a country.";
  }
  const visibility = data.visibility === "approval" ? "approval" :
    data.visibility === "public" || data.visibility === undefined ?
      "public" : null;
  if (!visibility) return "Choose who can join.";
  const active = data.active === undefined ? true : data.active;
  if (typeof active !== "boolean") return "Active must be true or false.";
  return {name, description, country, city, rules, visibility, active};
}

/**
 * The document id for a new community, from its name:
 * "Women in Technology Cameroon" -> "women-in-technology-cameroon".
 * @param {string} name The community's name.
 * @return {string} Lowercase letters, digits and dashes (at most 60).
 */
export function communitySlug(name: string): string {
  const slug = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return slug || "community";
}

/** A community or member id from the browser. */
export function validCommunityId(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9-]{1,64}$/.test(value);
}

/** The membership document id. */
export function memberDocId(communityId: string, userId: string): string {
  return `${communityId}_${userId}`;
}

/** The default rules of a new community. */
export const DEFAULT_COMMUNITY_RULES = [
  "Follow the RondConnect Community Standards (/community/standards).",
  "Stay on the community's subject.",
  "Be respectful: no insults, harassment or discrimination.",
  "No spam, scams or repeated advertising.",
].join("\n");

/** The communities Zebron starts with (network plan 1d). */
export const SEED_COMMUNITIES: readonly CommunityInput[] = [
  {
    name: "Cameroon Entrepreneurs",
    description: "Founders and business owners in Cameroon share what " +
      "works: starting up, financing, taxes, hiring and selling.",
    country: "CM", city: "", visibility: "public",
  },
  {
    name: "Cameroon Software Developers",
    description: "Developers, designers and students in Cameroon: " +
      "questions, projects, events and jobs in software.",
    country: "CM", city: "", visibility: "public",
  },
  {
    name: "Women in Technology Cameroon",
    description: "Women working or studying in technology in Cameroon " +
      "support each other: mentoring, opportunities and events.",
    country: "CM", city: "", visibility: "public",
  },
  {
    name: "Douala Business Network",
    description: "Business owners and professionals in Douala meet, " +
      "partner and refer clients. A moderator approves new members.",
    country: "CM", city: "Douala", visibility: "approval",
  },
  {
    name: "Cameroon Job Seekers",
    description: "Job seekers in Cameroon share openings, interview " +
      "tips and CV advice, and help each other find work.",
    country: "CM", city: "", visibility: "public",
  },
  {
    name: "African Freelancers",
    description: "Freelancers across Africa: finding clients, pricing, " +
      "getting paid and delivering great work.",
    country: "", city: "", visibility: "public",
  },
].map((seed) => ({
  ...seed,
  visibility: seed.visibility as CommunityVisibility,
  rules: DEFAULT_COMMUNITY_RULES,
  active: true,
}));
