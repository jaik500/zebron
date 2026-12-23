/* eslint-disable max-len */
/**
 * Carries out the organization's automatic rules (ZEB-INV-ARC-001 section
 * 12), after the action or in the morning job that noticed the event: no
 * function run of its own. The rules are one document, kept a minute by each
 * server; an event no rule wants costs nothing more. A rule never undoes or
 * stops the action it follows.
 */
import {FieldValue, Transaction} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {ApplicationAccess} from "../application-access-core";
import {OrganizationCaller} from "../organization-caller";
import {Context, audit, need} from "./inventory-context";
import {Data, RANK, cleanText} from "./inventory-core";
import {affectedBy, linksAt, responsibleFor} from "./inventory-graph";
import {notifyPeople, organizationLanguage} from "./inventory-notify";
import {managersOf, namedManagers, stillMembers} from "./inventory-people";
import {PURCHASE_ACTIONS} from "./inventory-purchasing";
import {automationRef} from "./inventory-reminders";
import {Home, today} from "./inventory-store";
import {AutoEvent, DEFAULT_RULES, Field, KEPT_RUNS, MAX_RUNS_A_DAY, Rule, checkRules, planRuns, ruleMessage, suggestedQuantity} from "./automation-core";
import {DueLine} from "./care-core";

const KEEP_MS = 60_000;
const kept = new Map<string, {at: number; rules: Rule[]}>();
const logRef = (home: Home) => home.tenant.collection("daily").doc("automation");

async function rulesOf(home: Home): Promise<Rule[]> {
  const key = home.tenant.path + home.db.databaseId;
  const before = kept.get(key);
  if (before && Date.now() - before.at < KEEP_MS) return before.rules;
  const saved = (await automationRef(home).get()).get("rules");
  const rules = Array.isArray(saved) ? saved as Rule[] : DEFAULT_RULES;
  kept.set(key, {at: Date.now(), rules});
  return rules;
}
/** Tests start clean. */
export const forgetRules = (): void => kept.clear();

/** Takes a place in today's limit; null when there is none left. */
async function takeRuns(home: Home, wanted: number): Promise<{allowed: number; first: boolean}> {
  return home.db.runTransaction(async (transaction: Transaction) => {
    const log = await transaction.get(logRef(home));
    const day = today();
    const used = log.get("day") === day ? Number(log.get("runs") ?? 0) : 0;
    const allowed = Math.max(0, Math.min(wanted, MAX_RUNS_A_DAY - used));
    const paused = allowed < wanted;
    const first = paused && !(log.get("day") === day && log.get("paused") === true);
    if (allowed || first) transaction.set(logRef(home), {day, runs: used + allowed, paused, at: FieldValue.serverTimestamp()}, {merge: true});
    return {allowed, first};
  });
}

/** Never throws. */
export async function runRules(home: Home, access: ApplicationAccess, events: AutoEvent[]): Promise<number> {
  if (!events.length) return 0;
  try {
    const runs = planRuns(await rulesOf(home), events);
    if (!runs.length) return 0;
    const {allowed, first} = await takeRuns(home, runs.length);
    if (first) await tellPaused(home, access);
    const lines: Data[] = [];
    for (const run of runs.slice(0, allowed)) {
      let result = "done";
      try {
        await carryOut(home, access, run.rule, run.events);
      } catch (error) {
        result = "failed";
        logger.error("An automatic rule failed", {organizationId: home.organizationId, rule: run.rule.id, error});
      }
      lines.push({ruleId: run.rule.id, when: run.rule.when, name: run.events[0].name, count: run.events.length, result, at: Date.now()});
    }
    if (lines.length) {
      await home.db.runTransaction(async (transaction) => {
        const last = ((await transaction.get(logRef(home))).get("last") ?? []) as Data[];
        transaction.set(logRef(home), {last: [...lines.reverse(), ...last].slice(0, KEPT_RUNS)}, {merge: true});
      });
    }
    return lines.length;
  } catch (error) {
    logger.error("Automatic rules not carried out", {organizationId: home.organizationId, error});
    return 0;
  }
}

/** For an action: after its write, with the caller left out of what they did themselves. */
export const fire = (context: Context, ...events: AutoEvent[]): Promise<number> => runRules(context.home, context.access, events);

async function tellPaused(home: Home, access: ApplicationAccess): Promise<void> {
  logger.warn("Automatic rules paused for today (ZINV-AUT-002)", {organizationId: home.organizationId});
  const [people, language] = await Promise.all([managersOf(home.organizationId, access), organizationLanguage(home.organizationId)]);
  const french = language === "fr";
  await notifyPeople(people.filter((person) => person.rank >= RANK.admin).map((person) => person.uid), `inventory_rules_paused_${today()}`, {
    title: french ? "Règles automatiques en pause (ZINV-AUT-002)" : "Automatic rules paused (ZINV-AUT-002)",
    body: french ? `Plus de ${MAX_RUNS_A_DAY} exécutions aujourd’hui. Elles reprennent demain ; vérifiez vos règles.` : `More than ${MAX_RUNS_A_DAY} runs today. They start again tomorrow; check your rules.`,
    link: `/partner/org/${home.organizationId}/inventory/rules?section=automation`,
  });
}

async function carryOut(home: Home, access: ApplicationAccess, rule: Rule, events: AutoEvent[]): Promise<void> {
  const base = `/partner/org/${home.organizationId}/inventory`;
  const link = events.length === 1 ? `${base}/${events[0].path}` : `${base}/reminders`;
  const id = `inventory_rule_${rule.id}_${events.length === 1 ? events[0].key : today()}`.slice(0, 300);
  const french = (await organizationLanguage(home.organizationId)) === "fr";
  for (const action of rule.then) {
    if (action.action === "notify") {
      const named = await withLinked(home, rule, events);
      const wanted = new Set((action.people ?? []).map((person) => person.uid));
      // Whoever left, or may no longer use the application, is not told.
      const people = await managersOf(home.organizationId, access);
      const ranks = (action.roles ?? []).map((role): number => RANK[role as "manager"]);
      const uids = people.filter((person) => ranks.includes(person.rank) || wanted.has(person.uid)).map((person) => person.uid);
      const owners = action.responsible ? await stillMembers(home.organizationId, named.map((event) => event.ownerUid ?? "")) : [];
      await notifyPeople([...new Set([...uids, ...owners])], id, {...ruleMessage(rule, named, french), link});
    } else if (action.action === "notify_dependents") await tellDependents(home, events, french, base);
    else await draftRequests(home, access, rule, events);
  }
}

/** For a licence, who uses it; for a contract, what it covers. */
async function withLinked(home: Home, rule: Rule, events: AutoEvent[]): Promise<AutoEvent[]> {
  if (!["licence", "contract"].includes(rule.when)) return events;
  const end = rule.when === "licence" ? "fromKey" : "toKey";
  const type = rule.when === "licence" ? "licensed_to" : "covered_by";
  const {links} = await linksAt(home, end, events.slice(0, 5).map((event) => `ci_${event.id}`));
  return events.map((event) => {
    const names = links.filter((item) => item.type === type && item[end] === `ci_${event.id}`).map((item) => String((rule.when === "licence" ? item.to : item.from)?.name ?? ""));
    return names.length ? {...event, detail: names.slice(0, 5).join(", ") + (names.length > 5 ? ` +${names.length - 5}` : "")} : event;
  });
}

/** The people responsible for what needs these items. */
async function tellDependents(home: Home, events: AutoEvent[], french: boolean, base: string): Promise<void> {
  for (const event of events) {
    if (!event.ciId) continue;
    const {items} = await affectedBy(home, [event.ciId]);
    const owners = await responsibleFor(home, items.map((item) => item.id));
    const members = await stillMembers(home.organizationId, [...owners.keys()]);
    for (const [uid, names] of owners) {
      if (!members.has(uid)) continue;
      await notifyPeople([uid], `inventory_dependents_${event.key}`.slice(0, 300), {
        title: french ? `${event.name} ne fonctionne pas` : `${event.name} is not available`,
        body: (french ? `Vous êtes responsable de : ${names.join(", ")}` : `You are responsible for: ${names.join(", ")}`).slice(0, 300),
        link: `${base}/item/${event.ciId}?tab=map`,
      });
    }
  }
}

/** A draft purchase request for each location, for the person who saved the rule: they check it and send it. */
async function draftRequests(home: Home, access: ApplicationAccess, rule: Rule, events: AutoEvent[]): Promise<void> {
  const owner = (await managersOf(home.organizationId, access)).find((person) => person.uid === rule.by.uid);
  if (!owner) return;
  const settings = await home.tenant.collection("settings").doc("inventory").get();
  const day = today();
  const places = new Map<string, AutoEvent[]>();
  for (const event of events) places.set(String(event.fields.storeId), [...places.get(String(event.fields.storeId)) ?? [], event]);
  for (const [storeId, list] of places) {
    const requestId = `auto_${rule.id}_${day}_${storeId}`.slice(0, 128);
    if ((await home.tenant.collection("requests").doc(requestId).get()).exists) continue;
    const products = await home.db.getAll(...list.slice(0, 50).map((event) => home.tenant.collection("stores").doc(storeId).collection("products").doc(event.id.slice(storeId.length + 1))));
    const linked = products.filter((product) => product.exists && product.get("itemId"));
    if (!linked.length) continue;
    const items = new Map((await home.db.getAll(...linked.map((product) => home.tenant.collection("items").doc(String(product.get("itemId")))))).map((item) => [item.id, item]));
    const unpriced: string[] = [];
    const lines = linked.flatMap((product) => {
      const item = items.get(String(product.get("itemId")));
      const cost = Number(item?.get("costPrice") ?? product.get("cost") ?? 0);
      const per = Number(item?.get("perPurchaseUnit") ?? 0) || null;
      if (!item?.exists) return [];
      // Approval depends on the price: without one, a person adds the line.
      if (!(cost > 0)) {
        unpriced.push(String(item.get("name") ?? ""));
        return [];
      }
      return [{
        itemId: item.id, name: String(item.get("name") ?? ""), supplierId: String(item.get("usualSupplierId") ?? ""), unitPrice: Math.round(cost * (per ?? 1) * 100) / 100,
        qty: suggestedQuantity(Number(product.get("stock") ?? 0), Number(product.get("lowStock") ?? 0), Number(product.get("max") ?? 0) || null, per),
      }];
    });
    if (!lines.length) continue;
    const french = (await organizationLanguage(home.organizationId)) === "fr";
    const caller: OrganizationCaller = {uid: rule.by.uid, name: rule.by.name, email: "", role: "", isPlatformAdmin: false};
    await PURCHASE_ACTIONS.saveRequest({home, caller, rank: owner.rank, deletingRank: owner.rank, access, pos: false, inventory: true}, {
      requestId, submit: false,
      request: {lines, storeId, currency: settings.get("currency") ?? "XAF", reason: (french ? "Stock sous le minimum (préparé par une règle automatique)." : "Stock below the minimum (prepared by an automatic rule).") +
        (unpriced.length ? `${french ? " Sans prix connu, à ajouter :" : " No known price, to add:"} ${unpriced.join(", ")}` : "")},
    });
    await notifyPeople([rule.by.uid], `inventory_draft_${requestId}`, {
      title: french ? "Une demande d’achat est prête à vérifier" : "A purchase request is ready to check",
      body: lines.map((line) => line.name).join(", ").slice(0, 300), link: `/partner/org/${home.organizationId}/inventory/requests/${requestId}`,
    });
  }
}

// ------------------------------------------------------------ events

/** An item as the rules see it. */
export function itemEvent(when: string, ciId: string, ci: Data, key: string, more: Partial<Record<Field, string | number>> = {}, detail = ""): AutoEvent {
  return {
    when, id: ciId, ciId, key: `${ciId}_${key}`, name: ci.tag ? `${ci.name} (${ci.tag})` : String(ci.name), path: `item/${ciId}`, detail, ownerUid: String((ci.owner as Data | null | undefined)?.userId ?? ""),
    fields: {
      class: String(ci.class), typeId: String(ci.typeId ?? ""), storeId: String(ci.storeId ?? ""), status: String(ci.status), ...(typeof ci.cost === "number" ? {value: ci.cost} : {}),
      dependents: Number((ci.rel as Data | undefined)?.dependents ?? 0), ...more,
    },
  };
}

const PATHS: Partial<Record<DueLine["kind"], string>> = {order: "orders", employment_return: "returns", verify: "counts", batch: "stock", low: "stock"};

/** The morning's new lines as events. Items are read again only when a rule looks at more than the place. */
export async function dueEvents(home: Home, lines: DueLine[]): Promise<AutoEvent[]> {
  const wanted = new Set((await rulesOf(home)).filter((rule) => rule.active).map((rule) => rule.when));
  const useful = lines.filter((line) => wanted.has(line.kind));
  const items = useful.filter((line) => !PATHS[line.kind]);
  const documents = items.length ? await home.db.getAll(...items.map((line) => home.tenant.collection("cis").doc(line.id))) : [];
  const known = new Map(documents.map((item) => [item.id, item.data()]));
  return useful.flatMap((line) => {
    const key = `${line.kind}_${today()}`;
    const path = PATHS[line.kind];
    if (path) return [{when: line.kind, id: line.id, key: `${line.id}_${key}`, name: line.name, detail: line.detail, path: line.kind === "order" ? `${path}/${line.id}` : path, fields: {storeId: line.storeId}}];
    const ci = known.get(line.id);
    return ci ? [itemEvent(line.kind, line.id, ci, key, {}, line.date)] : [];
  });
}

// ------------------------------------------------------------ the Rules page

/** The rules in force, with the people who can be named. */
async function automation(context: Context): Promise<Data> {
  need(context, RANK.admin);
  const [saved, people] = await Promise.all([automationRef(context.home).get(), namedManagers(context.home.organizationId, context.access)]);
  return {rules: Array.isArray(saved.get("rules")) ? saved.get("rules") : DEFAULT_RULES, people: people.map(({uid, name}) => ({uid, name}))};
}

async function saveAutomation(context: Context, data: Data): Promise<Data> {
  need(context, RANK.admin);
  const [saved, people] = await Promise.all([automationRef(context.home).get(), namedManagers(context.home.organizationId, context.access)]);
  const before = Array.isArray(saved.get("rules")) ? saved.get("rules") as Rule[] : DEFAULT_RULES;
  const rules = checkRules(data.rules, people, {uid: context.caller.uid, name: cleanText(context.caller.name, 120)}, before);
  await automationRef(context.home).set({rules, updatedAt: FieldValue.serverTimestamp()}, {merge: true});
  kept.delete(context.home.tenant.path + context.home.db.databaseId);
  await audit(context, "updated", "settings", "automation", "Automatic rules", `Assets & Inventory automatic rules changed (${rules.length})`);
  return {rules};
}

export const AUTOMATION_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {automation, saveAutomation};
