/* eslint-disable max-len */
/**
 * The links between items, read on the server: what is affected when an item
 * stops (for the automatic rules and planned changes) and what surrounds an
 * item (for baselines). Level by level with limits, never the whole graph
 * (ZEB-INV-ARC-001 section 7.4).
 */
import {DocumentData} from "firebase-admin/firestore";
import {DEFAULT_RELATIONSHIP_TYPES, Data, RelationshipType} from "./inventory-core";
import {Home} from "./inventory-store";

export const IMPACT_LEVELS = 5;
export const IMPACT_ITEMS = 300;
const LINKS_PER_QUERY = 300;

export async function relationshipTypes(home: Home): Promise<RelationshipType[]> {
  const saved = (await home.tenant.collection("settings").doc("relationshipTypes").get()).get("types");
  return Array.isArray(saved) ? saved as RelationshipType[] : DEFAULT_RELATIONSHIP_TYPES;
}

/** The active links of these items at one end, 30 items to a query. */
export async function linksAt(home: Home, end: "fromKey" | "toKey", keys: string[]): Promise<{links: DocumentData[]; capped: boolean}> {
  const groups = Array.from({length: Math.ceil(keys.length / 30)}, (_, index) => keys.slice(index * 30, index * 30 + 30));
  const pages = await Promise.all(groups.map((group) => home.tenant.collection("relationships").where(end, "in", group).where("active", "==", true).limit(LINKS_PER_QUERY).get()));
  return {links: pages.flatMap((page) => page.docs.map((item) => ({...item.data(), id: item.id}))), capped: pages.some((page) => page.size === LINKS_PER_QUERY)};
}

export interface Affected {
  /** Items affected, nearest first, without the one asked about. */
  items: {id: string; name: string; class: string; level: number}[];
  people: number;
  capped: boolean;
}

/** What stops or suffers when these items are unavailable: along the links that carry impact, from the cause to what is affected. */
export async function affectedBy(home: Home, ciIds: string[]): Promise<Affected> {
  const impact = new Map((await relationshipTypes(home)).map((type) => [type.id, type.impact]));
  const seen = new Set(ciIds.map((id) => `ci_${id}`));
  const people = new Set<string>();
  const result: Affected = {items: [], people: 0, capped: false};
  let frontier = [...seen];
  for (let level = 1; level <= IMPACT_LEVELS && frontier.length; level++) {
    const [incoming, outgoing] = await Promise.all([linksAt(home, "toKey", frontier), linksAt(home, "fromKey", frontier)]);
    result.capped ||= incoming.capped || outgoing.capped;
    const next: string[] = [];
    const reach = (key: string, end: Data) => {
      if (seen.has(key)) return;
      seen.add(key);
      if (!key.startsWith("ci_")) {
        if (key.startsWith("emp_")) people.add(key);
        return;
      }
      if (result.items.length >= IMPACT_ITEMS) {
        result.capped = true;
        return;
      }
      result.items.push({id: key.slice(3), name: String(end?.name ?? ""), class: String(end?.class ?? ""), level});
      next.push(key);
    };
    for (const link of incoming.links) if (impact.get(link.type) === "from") reach(link.fromKey, link.from);
    for (const link of outgoing.links) if (impact.get(link.type) === "to") reach(link.toKey, link.to);
    frontier = next;
  }
  if (frontier.length) result.capped = true;
  result.people = people.size;
  return result;
}

/** The accounts of the people responsible for these items, each once, with the names of what they answer for. */
export async function responsibleFor(home: Home, ciIds: string[]): Promise<Map<string, string[]>> {
  const owners = new Map<string, string[]>();
  for (let index = 0; index < ciIds.length; index += 100) {
    const documents = await home.db.getAll(...ciIds.slice(index, index + 100).map((id) => home.tenant.collection("cis").doc(id)), {fieldMask: ["owner", "name"]});
    for (const item of documents) {
      const uid = item.get("owner")?.userId;
      if (typeof uid === "string" && uid) owners.set(uid, [...owners.get(uid) ?? [], String(item.get("name") ?? "")]);
    }
  }
  return owners;
}
