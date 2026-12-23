/* eslint-disable max-len */
/**
 * Automatic rules, "when … then …" (ZEB-INV-ARC-001 section 12), as pure
 * functions (no Firebase), tested in tests/unit/inventory-automation.test.ts.
 * A rule only tells people something or prepares a draft for a person: it
 * never changes an item, approves, orders or sends anything outside Zebron.
 * The web app keeps a copy of the lists (care/automation-model.ts; the same
 * test checks that they agree).
 */
import {CI_CLASSES, Data, InventoryError, STATUSES, cleanText} from "./inventory-core";

export const MAX_AUTO_RULES = 20;
export const MAX_CONDITIONS = 5;
export const MAX_ACTIONS = 5;
/** Rules carried out for one organization in a day; above it they stop until the next day (ZINV-AUT-002). */
export const MAX_RUNS_A_DAY = 500;
export const KEPT_RUNS = 50;

/** What a condition can look at. */
export const FIELDS = ["class", "typeId", "storeId", "status", "value", "dependents", "relType"] as const;
export type Field = (typeof FIELDS)[number];
/** Compared as numbers; the others are chosen from a list. */
export const NUMBER_FIELDS: readonly Field[] = ["value", "dependents"];
export const OPS = ["is", "is_not", "above", "below"] as const;
export type Op = (typeof OPS)[number];

export const ACTIONS = ["notify", "notify_dependents", "draft_request"] as const;
export type ActionName = (typeof ACTIONS)[number];

const ITEM: Field[] = ["class", "typeId", "storeId", "status", "value", "dependents"];
const DATED: Field[] = ["typeId", "storeId", "value"];

/** Each event: the fields its conditions may use, and the actions that make sense besides "notify". */
export const EVENTS: Record<string, {fields: Field[]; extra: ActionName[]}> = {
  // Noticed when it happens.
  status: {fields: ITEM, extra: ["notify_dependents"]},
  assigned: {fields: ITEM, extra: []},
  link_added: {fields: ["class", "typeId", "relType"], extra: []},
  link_ended: {fields: ["class", "typeId", "relType"], extra: []},
  request_submitted: {fields: ["storeId", "value"], extra: []},
  request_approved: {fields: ["storeId", "value"], extra: []},
  request_rejected: {fields: ["storeId", "value"], extra: []},
  delivery_short: {fields: ["storeId", "value"], extra: []},
  count_submitted: {fields: ["storeId"], extra: []},
  found: {fields: [], extra: []},
  // Noticed in the morning (care-core.ts REMINDER_KINDS).
  low: {fields: ["storeId"], extra: ["draft_request"]},
  batch: {fields: ["storeId"], extra: []},
  service: {fields: DATED, extra: []},
  warranty: {fields: DATED, extra: []},
  insurance: {fields: DATED, extra: []},
  licence: {fields: ["typeId", "value"], extra: []},
  contract: {fields: ["typeId", "value"], extra: []},
  return: {fields: DATED, extra: []},
  employment_return: {fields: [], extra: []},
  unconfirmed: {fields: DATED, extra: []},
  order: {fields: ["storeId"], extra: []},
  verify: {fields: ["storeId"], extra: []},
};

export interface Condition { field: Field; op: Op; value: string | number }
export interface RuleAction {
  action: ActionName;
  /** notify: these roles, these people, and the person responsible for the item. */
  roles?: string[];
  people?: {uid: string; name: string}[];
  responsible?: boolean;
  message?: string;
}
export interface Rule {
  id: string; name: string; active: boolean; when: string; if: Condition[]; then: RuleAction[];
  /** Who saved it: a drafted purchase request is theirs. */
  by: {uid: string; name: string};
}

export const RULE_ROLES = ["manager", "admin", "owner"] as const;

/** In force until an administrator saves their own list. */
export const DEFAULT_RULES: Rule[] = [{
  id: "dependents", name: "", active: true, when: "status",
  if: [{field: "status", op: "is", value: "in_repair"}, {field: "dependents", op: "above", value: 0}],
  then: [{action: "notify_dependents"}], by: {uid: "", name: ""},
}, {
  id: "dependents-down", name: "", active: true, when: "status",
  if: [{field: "status", op: "is", value: "down"}, {field: "dependents", op: "above", value: 0}],
  then: [{action: "notify_dependents"}], by: {uid: "", name: ""},
}];

const refuse = (template: string, params: Record<string, string | number> = {}) => new InventoryError("ZINV-AUT-001", template, "invalid-argument", params);
const REF = /^[A-Za-z0-9_-]{1,128}$/;

function checkCondition(input: Data, when: string, line: number): Condition {
  const field = input?.field as Field;
  const op = input?.op as Op;
  if (!EVENTS[when].fields.includes(field) || !OPS.includes(op)) throw refuse("Rule {number}: a condition cannot be used with this event.", {number: line});
  if (NUMBER_FIELDS.includes(field)) {
    const value = Number(input.value);
    if (input.value === "" || input.value === null || !Number.isFinite(value) || value < 0 || value > 1e12 || !["above", "below"].includes(op)) throw refuse("Rule {number}: write a number in each condition that compares one.", {number: line});
    return {field, op, value};
  }
  const value = cleanText(input.value, 128);
  const known = field === "class" ? CI_CLASSES.includes(value as never) : field === "status" ? Object.values(STATUSES).some((list) => list.includes(value)) : REF.test(value);
  if (!known || !["is", "is_not"].includes(op)) throw refuse("Rule {number}: choose a value in each condition.", {number: line});
  return {field, op, value};
}

/** The rules as the Rules page sends them. `people`: who may be named. `before`: a rule nobody changed keeps who saved it. */
export function checkRules(input: unknown, people: {uid: string; name: string}[], caller: {uid: string; name: string}, before: Rule[]): Rule[] {
  const rows = Array.isArray(input) ? input as Data[] : [];
  if (rows.length > MAX_AUTO_RULES) throw refuse("Keep at most {max} automatic rules.", {max: MAX_AUTO_RULES});
  const ids = new Set<string>();
  return rows.map((row, index): Rule => {
    const line = index + 1;
    const when = String(row?.when ?? "");
    if (!Object.prototype.hasOwnProperty.call(EVENTS, when)) throw refuse("Rule {number}: choose what starts it.", {number: line});
    const conditions = Array.isArray(row.if) ? row.if as Data[] : [];
    const actions = Array.isArray(row.then) ? row.then as Data[] : [];
    if (conditions.length > MAX_CONDITIONS) throw refuse("Rule {number}: at most {max} conditions.", {number: line, max: MAX_CONDITIONS});
    if (!actions.length || actions.length > MAX_ACTIONS) throw refuse("Rule {number}: choose 1 to {max} things to do.", {number: line, max: MAX_ACTIONS});
    const id = typeof row.id === "string" && REF.test(row.id) && !ids.has(row.id) ? row.id : `r${line}${Math.random().toString(36).slice(2, 10)}`;
    ids.add(id);
    const rule: Rule = {
      id, name: cleanText(row.name, 80), active: row.active !== false, when, if: conditions.map((item) => checkCondition(item, when, line)),
      then: actions.map((item): RuleAction => {
        const action = item?.action as ActionName;
        if (action === "notify") {
          const roles = RULE_ROLES.filter((role) => Array.isArray(item.roles) && item.roles.includes(role));
          const wanted = new Set((Array.isArray(item.people) ? item.people as Data[] : []).map((person) => String(person?.uid ?? "")));
          const named = people.filter((person) => wanted.has(person.uid)).slice(0, 20).map(({uid, name}) => ({uid, name}));
          const responsible = item.responsible === true && EVENTS[when].fields.includes("typeId");
          if (!roles.length && !named.length && !responsible) throw refuse("Rule {number}: choose who is told.", {number: line});
          return {action, roles, people: named, responsible, message: cleanText(item.message, 200)};
        }
        if (!EVENTS[when].extra.includes(action)) throw refuse("Rule {number}: this cannot be done for this event.", {number: line});
        return {action};
      }),
      by: caller,
    };
    const same = before.find((item) => item.id === id);
    const plain = ({by: _by, ...rest}: Rule) => JSON.stringify(rest);
    return same && plain(same) === plain(rule) ? {...rule, by: same.by} : rule;
  });
}

/** Something that happened, as the rules see it. */
export interface AutoEvent {
  when: string;
  /** What it is about: an item, request, product… */
  id: string;
  /** The same event reported twice has the same key. */
  key: string;
  name: string;
  /** Below /partner/org/{organization}/inventory. */
  path: string;
  fields: Partial<Record<Field, string | number>>;
  /** The item, when it is about one. */
  ciId?: string;
  ownerUid?: string;
  detail?: string;
}

export function matches(rule: Rule, event: AutoEvent): boolean {
  return rule.active && rule.when === event.when && rule.if.every(({field, op, value}) => {
    const actual = event.fields[field];
    if (op === "above" || op === "below") return typeof actual === "number" && (op === "above" ? actual > Number(value) : actual < Number(value));
    return (String(actual ?? "") === String(value)) === (op === "is");
  });
}

/** What to do for these events: each rule once, with everything it matched. */
export function planRuns(rules: Rule[], events: AutoEvent[]): {rule: Rule; events: AutoEvent[]}[] {
  return rules.map((rule) => ({rule, events: events.filter((event) => matches(rule, event))})).filter((run) => run.events.length);
}

const TITLES: Record<string, {en: string; fr: string}> = {
  status: {en: "An item changed status", fr: "Un élément a changé de statut"},
  assigned: {en: "An item was assigned", fr: "Un élément a été attribué"},
  link_added: {en: "A link was added", fr: "Un lien a été ajouté"},
  link_ended: {en: "A link ended", fr: "Un lien a pris fin"},
  request_submitted: {en: "A purchase request was sent", fr: "Une demande d’achat a été envoyée"},
  request_approved: {en: "A purchase request was approved", fr: "Une demande d’achat a été approuvée"},
  request_rejected: {en: "A purchase request was rejected", fr: "Une demande d’achat a été refusée"},
  delivery_short: {en: "A delivery was not complete", fr: "Une livraison n’était pas complète"},
  count_submitted: {en: "A count is ready to check", fr: "Un comptage est à vérifier"},
  found: {en: "Somebody found an item", fr: "Quelqu’un a trouvé un élément"},
  low: {en: "Low in stock", fr: "Bientôt épuisé"},
  batch: {en: "Close to expiry", fr: "Proche de la péremption"},
  service: {en: "Service due", fr: "Entretien à faire"},
  warranty: {en: "Warranty ending", fr: "Garantie qui se termine"},
  insurance: {en: "Insurance ending", fr: "Assurance qui se termine"},
  licence: {en: "Licence ending", fr: "Licence qui se termine"},
  contract: {en: "Contract ending", fr: "Contrat qui se termine"},
  return: {en: "Not given back in time", fr: "Non rendu à temps"},
  employment_return: {en: "Former employee with items to return", fr: "Ancien employé avec du matériel à rendre"},
  unconfirmed: {en: "Receipt not confirmed", fr: "Réception non confirmée"},
  order: {en: "Late delivery", fr: "Livraison en retard"},
  verify: {en: "Location to verify", fr: "Lieu à vérifier"},
};

/** One notification for everything a rule matched. */
export function ruleMessage(rule: Rule, events: AutoEvent[], french: boolean): {title: string; body: string} {
  const names = events.slice(0, 5).map((event) => (event.detail ? `${event.name} (${event.detail})` : event.name)).join(", ");
  const more = events.length > 5 ? (french ? ` et ${events.length - 5} autres` : ` and ${events.length - 5} more`) : "";
  const message = rule.then.find((item) => item.action === "notify")?.message;
  return {title: TITLES[rule.when][french ? "fr" : "en"], body: `${message ? `${message}: ` : ""}${names}${more}`.slice(0, 300)};
}

/** How much to order: up to the maximum, or twice the minimum; at least enough to pass the minimum. */
export function suggestedQuantity(stock: number, min: number, max: number | null, per: number | null): number {
  const wanted = Math.max((max && max > min ? max : min * 2) - stock, 1);
  return Math.max(1, Math.ceil(per ? wanted / per : wanted));
}
