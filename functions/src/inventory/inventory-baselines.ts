/* eslint-disable max-len */
/**
 * Baselines, "saved pictures" on screen (ZEB-INV-ARC-001 section 7.5): what
 * an item needed and what needed it on a day, to compare with later. Items
 * only: people and teams are left out, so nothing here names a person.
 * saveBaseline and deleteBaseline: administrators; compareBaseline: managers.
 */
import {DocumentData, FieldValue, Timestamp} from "firebase-admin/firestore";
import {Context, audit, id, need, newId, notFound} from "./inventory-context";
import {Data, InventoryError, RANK, cleanText} from "./inventory-core";
import {linksAt} from "./inventory-graph";
import {ciRef} from "./inventory-items";
import {Home} from "./inventory-store";
import {BaselineLink, BaselineNode, MAX_BASELINE_ITEMS, MAX_BASELINE_LINKS, compareBaselines} from "./baseline-core";

const LEVELS = 5;
/** Kept three years (section 13). */
const KEPT_MS = 3 * 365 * 86_400_000;

export interface Picture { nodes: BaselineNode[]; links: BaselineLink[]; capped: boolean }

/** What the item needs, step by step, and what needs it: the two directions are walked apart, so a shared printer does not bring in everything. */
export async function pictureOf(home: Home, ciId: string): Promise<Picture> {
  const root = `ci_${ciId}`;
  const keys = new Set([root]);
  const links = new Map<string, DocumentData>();
  let capped = false;
  for (const end of ["fromKey", "toKey"] as const) {
    const far = end === "fromKey" ? "toKey" : "fromKey";
    const seen = new Set([root]);
    let frontier = [root];
    for (let level = 0; level < LEVELS && frontier.length; level++) {
      const page = await linksAt(home, end, frontier);
      capped ||= page.capped;
      const next: string[] = [];
      for (const link of page.links) {
        const key = String(link[far]);
        if (!key.startsWith("ci_") && !key.startsWith("loc_")) continue;
        if ((!keys.has(key) && keys.size >= MAX_BASELINE_ITEMS) || links.size >= MAX_BASELINE_LINKS) {
          capped = true;
          continue;
        }
        links.set(link.id, link);
        keys.add(key);
        if (key.startsWith("ci_") && !seen.has(key)) next.push(key);
        seen.add(key);
      }
      frontier = next;
    }
  }
  const items = [...keys].filter((key) => key.startsWith("ci_"));
  const documents = (await Promise.all(Array.from({length: Math.ceil(items.length / 100)}, (_, index) =>
    home.db.getAll(...items.slice(index * 100, index * 100 + 100).map((key) => ciRef(home, key.slice(3))), {fieldMask: ["name", "tag", "class", "status"]})))).flat();
  const nodes: BaselineNode[] = documents.filter((item) => item.exists).map((item) => ({key: `ci_${item.id}`, name: item.get("tag") ? `${item.get("name")} (${item.get("tag")})` : String(item.get("name")), class: String(item.get("class")), status: String(item.get("status"))}));
  for (const link of links.values()) {
    for (const [key, end] of [[link.fromKey, link.from], [link.toKey, link.to]]) if (String(key).startsWith("loc_") && !nodes.some((node) => node.key === key)) nodes.push({key, name: String(end?.name ?? ""), class: "location", status: ""});
  }
  return {nodes, links: [...links.values()].map((link) => ({from: String(link.fromKey), type: String(link.type), to: String(link.toKey)})), capped};
}

/** Writes a picture; used by the item's page and by planned changes. */
export async function keepBaseline(context: Context, ciId: string, name: string): Promise<{baselineId: string; items: number; capped: boolean}> {
  const {home, caller} = context;
  const ci = (await ciRef(home, ciId).get()).data();
  if (!ci) throw notFound();
  const picture = await pictureOf(home, ciId);
  const baselineId = newId();
  await home.tenant.collection("baselines").doc(baselineId).set({
    ciId, ciName: String(ci.name), name, ...picture, count: picture.nodes.length, by: caller.uid, byName: caller.name, at: FieldValue.serverTimestamp(), expireAt: Timestamp.fromMillis(Date.now() + KEPT_MS),
  });
  return {baselineId, items: picture.nodes.length, capped: picture.capped};
}

async function saveBaseline(context: Context, data: Data): Promise<Data> {
  need(context, RANK.admin);
  const name = cleanText(data.name, 80);
  if (!name) throw new InventoryError("ZINV-BAS-001", "Give the saved picture a name.", "invalid-argument");
  return keepBaseline(context, id(data.ciId), name);
}

/** What changed since: against today, or against another picture of the same item. */
async function compareBaseline(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const baselines = context.home.tenant.collection("baselines");
  const [before, other] = await Promise.all([baselines.doc(id(data.baselineId)).get(), data.withId ? baselines.doc(id(data.withId)).get() : null]);
  if (!before.exists || (other && other.get("ciId") !== before.get("ciId"))) throw new InventoryError("ZINV-BAS-001", "This saved picture no longer exists. Reload the page.", "not-found");
  const after = other ? other.data() as unknown as Picture : await pictureOf(context.home, String(before.get("ciId")));
  return {...compareBaselines(before.data() as unknown as Picture, after), capped: before.get("capped") === true || after.capped};
}

async function deleteBaseline(context: Context, data: Data): Promise<Data> {
  need(context, RANK.admin);
  const ref = context.home.tenant.collection("baselines").doc(id(data.baselineId));
  const found = await ref.get();
  if (!found.exists) return {ok: true};
  await ref.delete();
  await audit(context, "deleted", "baseline", ref.id, String(found.get("name")), `Saved picture “${found.get("name")}” of ${found.get("ciName")} deleted`, true);
  return {ok: true};
}

export const BASELINE_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {saveBaseline, compareBaseline, deleteBaseline};
