/* eslint-disable max-len */
/**
 * The service desk (ZEB-INV-ARC-001 section 15.9, phase 5), operations of
 * inventoryAction:
 *
 *   askService                                      everyone
 *   finishService                                   who does the service, and managers
 *   saveOffer, deskPeople, saveProblem, problemTicket, problemTickets,
 *   changeImpact, saveChange, decideChange, startChange, finishChange,
 *   cancelChange                                    managers (a change is approved by whom the rules name)
 *   saveDesk                                        administrators
 *
 * measureTicket is called by the support ticket functions after each change
 * of a ticket that the organization answers itself. Everyone is told in
 * Zebron only: no email, no SMS.
 */
import {DocumentReference, FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import {effectiveRank} from "../application-access-core";
import {ORGANIZATION_ROLE_RANK} from "../organization-caller";
import {keepBaseline} from "./inventory-baselines";
import {Context, ID, audit, id, need, notFound, settingsOf} from "./inventory-context";
import {Data, InventoryError, RANK, cleanNote} from "./inventory-core";
import {Affected, affectedBy, responsibleFor} from "./inventory-graph";
import {ciRef} from "./inventory-items";
import {notifyPeople, organizationLanguage} from "./inventory-notify";
import {managersOf, stillMembers} from "./inventory-people";
import {approvalsOf, askedOf, nextNumber, requestRef, tellApprovers, tellDoer, waitingFor} from "./inventory-purchasing";
import {Home, Writes, dataHome, millis} from "./inventory-store";
import {RequestLine, Step, canFinish, chooseRule, refusalOf, refuseUnapprovable} from "./purchase-core";
import {
  ChangeStatus, DeskSettings, MAX_CHANGE_ITEMS, MAX_OFFERS, MAX_PROBLEM_TICKETS, MAX_SERVICE_TARGETS, TicketClock, changeStep, checkAnswers, checkChange, checkDesk, checkNeededBy,
  checkOffer, checkProblem, deskOf, needsApproval, runClock,
} from "./service-desk-core";
import {ACTIVE_TICKETS} from "./ticket-links";

const col = (home: Home, name: string) => home.tenant.collection(name);
const tickets = () => getFirestore().collection("supportTickets");
/** What the clock knew of a ticket is kept two years. */
const KEPT_MS = 2 * 365 * 86_400_000;
/** Affected items kept on a change, to show them; the count is of all. */
const SHOWN = 50;

const page = (home: Home, path: string) => `/partner/org/${home.organizationId}/inventory/${path}`;

export async function deskSettings(home: Home): Promise<DeskSettings> {
  return deskOf((await col(home, "settings").doc("serviceDesk").get()).data());
}

// ------------------------------------------------------------ response times

/**
 * Works a ticket's clock out again. Called after a ticket changed; costs one
 * read where Assets & Inventory is off, two where nobody switched response
 * times on. Never throws: a clock must not undo a ticket.
 */
export async function measureTicket(organizationId: string, ticketId: string): Promise<void> {
  if (!organizationId) return;
  try {
    const {home, inventory} = await dataHome(organizationId);
    if (!inventory) return;
    const desk = await deskSettings(home);
    if (desk.on) await measure(home, desk, ticketId);
  } catch (error) {
    logger.error("Response time of a ticket not measured.", {organizationId, ticketId, error});
  }
}

async function measure(home: Home, desk: DeskSettings, ticketId: string): Promise<void> {
  const ref = col(home, "ticketTimes").doc(ticketId);
  await home.db.runTransaction(async (transaction) => {
    // The clock is locked first, so the last of two changes also sees the other one's ticket.
    const before = (await transaction.get(ref)).data() as TicketClock | undefined;
    const ticket = (await tickets().doc(ticketId).get()).data();
    if (!ticket || ticket.organizationId !== home.organizationId) return;
    if (ticket.handledBy !== "organization") {
      // Passed on to Zebron: the organization's clock stops.
      if (before) transaction.update(ref, {nextDue: null, status: "escalated"});
      return;
    }
    const clock = runClock(before ?? null, {
      status: String(ticket.status), priority: String(ticket.priority), createdAt: millis(ticket.createdAt) ?? Date.now(),
      answeredAt: ticket.lastMessageBy === "staff" ? millis(ticket.lastMessageAt) : null, solvedAt: millis(ticket.resolvedAt) ?? millis(ticket.closedAt),
      serviceIds: Array.isArray(ticket.ciIds) ? ticket.ciIds : [],
    }, desk, Date.now());
    transaction.set(ref, {...clock, status: String(ticket.status), number: String(ticket.number ?? ""), subject: String(ticket.subject ?? ""), expireAt: Timestamp.fromMillis(clock.createdAt + KEPT_MS)});
  });
}

/** Takes every ticket off the list of late ones; what is still open is measured again when response times are on. */
async function stopClocks(home: Home): Promise<void> {
  const running = await col(home, "ticketTimes").where("nextDue", ">", 0).get();
  for (let start = 0; start < running.docs.length; start += 400) {
    const batch = home.db.batch();
    for (const item of running.docs.slice(start, start + 400)) batch.update(item.ref, {nextDue: null});
    await batch.commit();
  }
}

/** Opening hours, response times and who approves changes. Switched on, the requests that are open now are measured too. */
async function saveDesk(context: Context, data: Data): Promise<Data> {
  need(context, RANK.admin);
  const {home, caller} = context;
  const input = (data.desk ?? {}) as Data;
  const ids = Object.keys((input.services ?? {}) as Data).filter((item) => ID.test(item)).slice(0, MAX_SERVICE_TARGETS + 1);
  const services = ids.length ? await home.db.getAll(...ids.map((item) => ciRef(home, item))) : [];
  const desk = checkDesk(input, new Map(services.filter((item) => item.exists && item.get("class") !== "equipment").map((item) => [item.id, String(item.get("name"))])));
  await col(home, "settings").doc("serviceDesk").set({...desk, updatedBy: caller.uid, updatedByName: caller.name, updatedAt: FieldValue.serverTimestamp()});
  await audit(context, "updated", "settings", "serviceDesk", "Help desk", `Response times ${desk.on ? "on" : "off"}, opening hours or approval of changes saved`, true);
  // Nothing stays "late" from before: a ticket solved while it was off would never leave the list.
  await stopClocks(home);
  if (desk.on) {
    const open = await tickets().where("organizationId", "==", home.organizationId).where("status", "in", ACTIVE_TICKETS).limit(200).get();
    const own = open.docs.filter((item) => item.get("handledBy") === "organization");
    for (let index = 0; index < own.length; index += 20) await Promise.all(own.slice(index, index + 20).map((item) => measure(home, desk, item.id)));
  }
  return {desk};
}

// ------------------------------------------------------------ problems

const problemChanged = () => new InventoryError("ZINV-PRB-002", "This problem no longer exists. Reload the page.", "not-found");

/** Adds or changes a problem: what keeps happening, the item it may come from, the cause and the solution. */
async function saveProblem(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const ref = col(home, "problems").doc(id(data.problemId));
  const fields = checkProblem(data.problem);
  const ciId = data.ciId ? id(data.ciId) : "";
  const ci = ciId ? (await ciRef(home, ciId).get()).data() : null;
  if (ciId && !ci) throw notFound();
  const first = data.ticketId ? await ticketLine(home, data.ticketId) : null;
  const {number, solved} = await home.db.runTransaction(async (transaction) => {
    const before = await transaction.get(ref);
    const next = before.exists ? null : await nextNumber(transaction, home, "PB");
    const writes = new Writes(home, caller);
    next?.take(writes);
    const isSolved = fields.status === "solved";
    writes.set(ref, {
      ...fields, ciId, ciName: ci ? (ci.tag ? `${ci.name} (${ci.tag})` : String(ci.name)) : "", updatedByName: caller.name, updatedAt: FieldValue.serverTimestamp(),
      solvedAt: isSolved ? before.get("solvedAt") ?? FieldValue.serverTimestamp() : null,
      ...(next ? {number: next.number, tickets: first ? [first] : [], ticketIds: first ? [first.id] : [], createdBy: caller.uid, createdByName: caller.name, createdAt: FieldValue.serverTimestamp()} : {}),
    }, true);
    writes.flush(transaction);
    return {number: next?.number ?? String(before.get("number")), solved: isSolved && before.get("status") !== "solved"};
  });
  if (solved) await audit(context, "solved", "problem", ref.id, number, `Problem ${number} (${fields.title}) solved`);
  return {problemId: ref.id, number};
}

async function ticketLine(home: Home, ticketId: unknown): Promise<{id: string; number: string; subject: string}> {
  const ticket = typeof ticketId === "string" && ID.test(ticketId) ? await tickets().doc(ticketId).get() : null;
  if (!ticket?.exists || ticket.get("organizationId") !== home.organizationId) throw new InventoryError("ZINV-PRB-003", "This request does not belong to your organization.", "not-found");
  return {id: ticket.id, number: String(ticket.get("number") ?? ""), subject: String(ticket.get("subject") ?? "")};
}

/** Puts a support request with a problem, or takes it off. The request itself does not change. */
async function problemTicket(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home} = context;
  const ref = col(home, "problems").doc(id(data.problemId));
  const line = data.remove === true ? null : await ticketLine(home, data.ticketId);
  await home.db.runTransaction(async (transaction) => {
    const problem = (await transaction.get(ref)).data();
    if (!problem) throw problemChanged();
    const others = (problem.tickets as {id: string}[]).filter((item) => item.id !== data.ticketId);
    if (line && others.length >= MAX_PROBLEM_TICKETS) throw new InventoryError("ZINV-PRB-004", "A problem can hold at most {max} requests.", "failed-precondition", {max: MAX_PROBLEM_TICKETS});
    const next = line ? [...others, line] : others;
    transaction.update(ref, {tickets: next, ticketIds: next.map((item) => item.id), updatedAt: FieldValue.serverTimestamp()});
  });
  return {ok: true};
}

/** The requests of a problem as they are now. */
async function problemTickets(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const ids = ((await col(context.home, "problems").doc(id(data.problemId)).get()).get("ticketIds") ?? []) as string[];
  if (!ids.length) return {tickets: []};
  const found = await getFirestore().getAll(...ids.map((item) => tickets().doc(item)));
  return {
    tickets: found.filter((item) => item.exists && item.get("organizationId") === context.home.organizationId)
      .map((item) => ({id: item.id, number: item.get("number"), subject: item.get("subject"), status: item.get("status"), createdAt: millis(item.get("createdAt"))})),
  };
}

// ------------------------------------------------------------ planned changes

const changeChanged = () => new InventoryError("ZINV-CHG-002", "This change was updated since you opened it. Reload the page.");
const summaryOf = (affected: Affected): Data => ({count: affected.items.length, people: affected.people, capped: affected.capped, items: affected.items.slice(0, SHOWN), at: Date.now()});

/** The items to change, checked: 1 to 5 that exist. */
async function changeItems(home: Home, input: unknown, submit: boolean): Promise<{id: string; name: string}[]> {
  const ids = [...new Set(Array.isArray(input) ? input : [])].map(id);
  if (ids.length > MAX_CHANGE_ITEMS || (submit && !ids.length)) throw new InventoryError("ZINV-CHG-001", "Choose 1 to {max} items that will change.", "invalid-argument", {max: MAX_CHANGE_ITEMS});
  const found = ids.length ? await home.db.getAll(...ids.map((item) => ciRef(home, item))) : [];
  if (found.some((item) => !item.exists)) throw notFound();
  return found.map((item) => ({id: item.id, name: item.get("tag") ? `${item.get("name")} (${item.get("tag")})` : String(item.get("name"))}));
}

/** What the change would affect, before anything is saved. */
async function changeImpact(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const items = await changeItems(context.home, data.ciIds, true);
  return summaryOf(await affectedBy(context.home, items.map((item) => item.id)));
}

const approversOf = (change: Data, people: {uid: string; name: string; rank: number}[]): string[] =>
  people.filter((person) => !refusalOf({requesterUid: String(change.requesterUid), totalBase: 0, storeId: ""}, change.step as Step, person, {}, [], 0)).map((person) => person.uid).slice(0, 50);

const when = (at: number, french: boolean): string => new Intl.DateTimeFormat(french ? "fr-FR" : "en-GB", {timeZone: "Africa/Douala", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"}).format(at);

async function tellChangeApprovers(home: Home, changeId: string, change: Data): Promise<void> {
  const french = (await organizationLanguage(home.organizationId)) === "fr";
  await notifyPeople(change.waitingFor as string[], `inventory_change_${changeId}_${change.round}`, {
    title: french ? "Un changement prévu attend votre accord" : "A planned change waits for your approval",
    body: `${change.number}, ${change.requesterName}: ${change.title}`.slice(0, 300), link: page(home, `desk/changes/${changeId}`),
  });
}

/** Tells the people responsible for the items and for what needs them. Never throws. */
async function tellResponsible(context: Context, changeId: string, change: Data, stage: "planned" | "done" | "undone" | "cancelled"): Promise<void> {
  const {home, caller, access} = context;
  try {
    const items = change.items as {id: string}[];
    const affected = await affectedBy(home, items.map((item) => item.id));
    const owners = await responsibleFor(home, [...items.map((item) => item.id), ...affected.items.map((item) => item.id)]);
    owners.delete(caller.uid);
    if (!owners.size) return;
    const [members, managers, language] = await Promise.all([stillMembers(home.organizationId, [...owners.keys()]), managersOf(home.organizationId, access), organizationLanguage(home.organizationId)]);
    const french = language === "fr";
    const titles = {
      planned: french ? "Changement prévu" : "Planned change", done: french ? "Changement terminé" : "Change finished",
      undone: french ? "Changement annulé, tout est comme avant" : "Change undone, all is as before", cancelled: french ? "Le changement prévu n’aura pas lieu" : "The planned change will not happen",
    };
    const time = stage === "planned" ? ` ${when(Number(change.startAt), french)} → ${when(Number(change.endAt), french)}.` : "";
    for (const [uid, names] of owners) {
      if (!members.has(uid)) continue;
      await notifyPeople([uid], `inventory_change_${changeId}_${stage}`, {
        title: titles[stage], body: `${change.title}.${time} ${french ? "Concerne" : "Concerns"}: ${names.join(", ")}`.slice(0, 300),
        // Only managers can open the change; for the others the message says it all.
        link: managers.some((person) => person.uid === uid) ? page(home, `desk/changes/${changeId}`) : "/notifications",
      });
    }
  } catch (error) {
    logger.error("People responsible not told about a change", {organizationId: home.organizationId, changeId, error});
  }
}

/** Adds or changes a planned change (a draft, or one sent back); with `submit` what it affects is worked out and it goes to whoever approves. */
async function saveChange(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller, rank} = context;
  const ref = col(home, "changes").doc(id(data.changeId));
  const submit = data.submit === true;
  const fields = checkChange(data.change, submit, Date.now());
  const items = await changeItems(home, data.ciIds, submit);
  const change: Data = {...fields, items, ciIds: items.map((item) => item.id), updatedAt: FieldValue.serverTimestamp()};
  if (submit) {
    const [affected, desk, people] = await Promise.all([affectedBy(home, items.map((item) => item.id)), deskSettings(home), managersOf(home.organizationId, context.access)]);
    const step = changeStep(desk.changes, affected.items.length);
    const waits = needsApproval(step, {uid: caller.uid, rank}, people);
    Object.assign(change, {affected: summaryOf(affected), step: waits ? step : null, alone: Boolean(step) && !waits, status: waits ? "submitted" : "approved", requesterUid: caller.uid, requesterName: caller.name, dueAt: waits ? null : fields.endAt});
    change.waitingFor = waits ? approversOf(change, people) : [];
  }
  const saved = await home.db.runTransaction(async (transaction) => {
    const before = await transaction.get(ref);
    if (before.exists && (before.get("requesterUid") !== caller.uid || !["draft", "changes_requested"].includes(String(before.get("status"))))) throw changeChanged();
    const own = String(before.get("number") ?? "");
    const next = submit && !own ? await nextNumber(transaction, home, "CH") : null;
    const writes = new Writes(home, caller);
    next?.take(writes);
    const all: Data = {
      ...(before.exists ? {} : {status: "draft", requesterUid: caller.uid, requesterName: caller.name, number: "", round: 0, step: null, waitingFor: [], decisions: [], affected: null, pictures: [], dueAt: null, createdAt: FieldValue.serverTimestamp()}),
      ...change, ...(submit ? {number: next?.number ?? own, round: Number(before.get("round") ?? 0) + 1} : {}),
    };
    writes.set(ref, all, true);
    writes.flush(transaction);
    return {...before.data(), ...all} as Data;
  });
  if (saved.status === "submitted") await tellChangeApprovers(home, ref.id, saved);
  if (saved.status === "approved") await tellResponsible(context, ref.id, saved, "planned");
  return {changeId: ref.id, number: saved.number, status: saved.status};
}

/** An approver's answer. What the change affects is worked out again first: nobody approves something else than what they saw. */
async function decideChange(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller, rank} = context;
  const ref = col(home, "changes").doc(id(data.changeId));
  const decision = (["approve", "change", "reject"] as const).find((item) => item === data.decision);
  const note = cleanNote(data.note, 500);
  if (!decision) throw changeChanged();
  if (decision !== "approve" && !note) throw new InventoryError("ZINV-CHG-001", "Write why, so the person knows what to do.", "invalid-argument");
  const seen = (await ref.get()).data();
  if (!seen) throw changeChanged();
  if (decision === "approve" && seen.status === "submitted") {
    const affected = await affectedBy(home, seen.ciIds as string[]);
    if (affected.items.length !== (seen.affected as Data).count) {
      const [desk, people] = await Promise.all([deskSettings(home), managersOf(home.organizationId, context.access)]);
      const next: Data = {...seen, affected: summaryOf(affected), step: changeStep(desk.changes, affected.items.length) ?? seen.step};
      if (!canFinish({requesterUid: String(seen.requesterUid), totalBase: 0, storeId: ""}, [next.step as Step], people, {})) next.step = seen.step;
      next.waitingFor = approversOf(next, people);
      await ref.update({affected: next.affected, step: next.step, waitingFor: next.waitingFor, updatedAt: FieldValue.serverTimestamp()});
      throw new InventoryError("ZINV-CHG-004", "What this change affects is no longer the same. Look at the new list, then decide.");
    }
  }
  const change = await home.db.runTransaction(async (transaction) => {
    const now = (await transaction.get(ref)).data();
    if (now?.status !== "submitted" || Number(data.round) !== now.round) throw changeChanged();
    const refusal = refusalOf({requesterUid: String(now.requesterUid), totalBase: 0, storeId: ""}, now.step as Step, {uid: caller.uid, name: caller.name, rank}, {}, [], 0);
    if (refusal) throw refusal;
    const status: ChangeStatus = decision === "approve" ? "approved" : decision === "change" ? "changes_requested" : "rejected";
    const patch = {
      status, waitingFor: [], dueAt: status === "approved" ? now.endAt : null, updatedAt: FieldValue.serverTimestamp(),
      decisions: [...now.decisions as Data[], {decision, note, byUid: caller.uid, byName: caller.name, round: now.round, at: Date.now()}].slice(-30),
    };
    transaction.update(ref, patch);
    return {...now, ...patch} as Data;
  });
  await audit(context, decision, "change", ref.id, String(change.number), `Planned change ${change.number} (${change.title}): ${change.status}${note ? `. ${note}` : ""}`, true);
  const french = (await organizationLanguage(home.organizationId)) === "fr";
  const titles = {
    approve: french ? "Votre changement prévu est approuvé" : "Your planned change is approved", change: french ? "Votre changement prévu est à modifier" : "Your planned change needs an edit",
    reject: french ? "Votre changement prévu est refusé" : "Your planned change was rejected",
  };
  await notifyPeople([String(change.requesterUid)], `inventory_change_${ref.id}_${change.round}_done`, {title: titles[decision], body: `${change.number}: ${change.title}${note ? `. ${note}` : ""}`.slice(0, 300), link: page(home, `desk/changes/${ref.id}`)});
  if (decision === "approve") await tellResponsible(context, ref.id, change, "planned");
  return {status: change.status};
}

/** A picture of each item, kept with the change. A picture that fails does not stop the work. */
async function takePictures(context: Context, ref: DocumentReference, change: Data, moment: "before" | "after"): Promise<void> {
  const french = (await organizationLanguage(context.home.organizationId)) === "fr";
  const word = moment === "before" ? (french ? "avant" : "before") : (french ? "après" : "after");
  const made = await Promise.all((change.items as {id: string}[]).map(async (item) => {
    try {
      return {ciId: item.id, [moment]: (await keepBaseline(context, item.id, `${change.number} ${word}`)).baselineId};
    } catch (error) {
      logger.warn("No picture for a change", {changeId: ref.id, ciId: item.id, error});
      return {ciId: item.id};
    }
  }));
  const earlier = (change.pictures ?? []) as Data[];
  await ref.update({pictures: made.map((item) => ({...earlier.find((line) => line.ciId === item.ciId), ...item}))});
}

async function moveChange(context: Context, changeId: unknown, from: ChangeStatus[], patch: (change: Data) => Data, write?: (writes: Writes, change: Data) => void): Promise<{ref: DocumentReference; change: Data}> {
  const ref = col(context.home, "changes").doc(id(changeId));
  const change = await context.home.db.runTransaction(async (transaction) => {
    const now = (await transaction.get(ref)).data();
    if (!now || !from.includes(now.status as ChangeStatus)) throw changeChanged();
    const next = patch(now);
    const writes = new Writes(context.home, context.caller);
    writes.patch(ref, {...next, updatedAt: FieldValue.serverTimestamp()});
    write?.(writes, now);
    writes.flush(transaction);
    return {...now, ...next} as Data;
  });
  return {ref, change};
}

async function startChange(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {ref, change} = await moveChange(context, data.changeId, ["approved"], () => ({status: "started", startedAt: Date.now(), startedByName: context.caller.name}));
  await takePictures(context, ref, change, "before");
  return {status: "started"};
}

/** Done as planned, or undone (everything put back). The history of each item says so. */
async function finishChange(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const status = data.result === "undone" ? "undone" : "done";
  const note = cleanNote(data.note, 1000);
  if (status === "undone" && !note) throw new InventoryError("ZINV-CHG-001", "Write what went wrong.", "invalid-argument");
  const {ref, change} = await moveChange(context, data.changeId, ["started"], () => ({status, finishedAt: Date.now(), finishedByName: context.caller.name, result: note, dueAt: null}), (writes, now) => {
    for (const item of now.items as {id: string}[]) writes.event(item.id, status === "done" ? "change_done" : "change_undone", {to: String(now.number), note: `${now.title}${note ? `. ${note}` : ""}`.slice(0, 500)});
  });
  await takePictures(context, ref, change, "after");
  await tellResponsible(context, ref.id, change, status);
  await audit(context, status, "change", ref.id, String(change.number), `Planned change ${change.number} (${change.title}): ${status}`, true);
  return {status};
}

/** The person who planned it takes it back at any time before it starts; another manager can cancel one that was approved. */
async function cancelChange(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const ref = col(home, "changes").doc(id(data.changeId));
  const found = await ref.get();
  const own = found.get("requesterUid") === caller.uid;
  if (own && found.get("status") === "draft") {
    await ref.delete();
    return {deleted: true};
  }
  const wasApproved = found.get("status") === "approved";
  const {change} = await moveChange(context, data.changeId, own ? ["submitted", "changes_requested", "approved"] : ["approved"], () => ({status: "cancelled", waitingFor: [], dueAt: null, finishedByName: caller.name, result: cleanNote(data.note, 500)}));
  if (wasApproved) await tellResponsible(context, ref.id, change, "cancelled");
  return {status: "cancelled"};
}

// ------------------------------------------------------------ services people can ask for

/** Staff and above who may use the application, with their names: who can do a service. */
async function deskPeople(context: Context): Promise<Data> {
  need(context, RANK.manager);
  const roles = Object.keys(ORGANIZATION_ROLE_RANK).filter((role) => ORGANIZATION_ROLE_RANK[role] >= RANK.staff);
  const db = getFirestore();
  const members = await db.collection("organizationMemberships").where("organizationId", "==", context.home.organizationId).where("role", "in", roles).limit(100).get();
  const uids = members.docs.filter((item) => item.get("active") === true && effectiveRank(ORGANIZATION_ROLE_RANK[String(item.get("role"))], context.access) >= RANK.staff).map((item) => String(item.get("userId")));
  if (!uids.length) return {people: []};
  const profiles = await db.getAll(...uids.map((uid) => db.doc(`users/${uid}`)));
  const people = profiles.map((profile, index) => ({
    uid: uids[index], name: String(profile.get("displayName") || [profile.get("firstName"), profile.get("lastName")].filter(Boolean).join(" ") || profile.get("email") || "").slice(0, 120),
  }));
  return {people: people.filter((person) => person.name).sort((a, b) => a.name.localeCompare(b.name))};
}

async function saveOffer(context: Context, data: Data): Promise<Data> {
  need(context, RANK.manager);
  const {home, caller} = context;
  const offers = col(home, "serviceOffers");
  const ref = offers.doc(id(data.offerId));
  const fields = checkOffer(data.offer);
  const [before, count] = await Promise.all([ref.get(), offers.count().get()]);
  const ci = data.ciId ? await ciRef(home, id(data.ciId)).get() : null;
  const people = data.doerUid ? await deskPeople(context) : null;
  if (!before.exists && count.data().count >= MAX_OFFERS) throw new InventoryError("ZINV-SVC-002", "Keep at most {max} services. Switch off or change one you no longer offer.", "failed-precondition", {max: MAX_OFFERS});
  if (ci && !ci.exists) throw notFound();
  const doer = (people?.people as {uid: string; name: string}[] | undefined)?.find((person) => person.uid === data.doerUid) ?? null;
  if (data.doerUid && !doer) throw new InventoryError("ZINV-SVC-002", "The person who does this must have the Staff role or higher.", "invalid-argument");
  await ref.set({
    ...fields, doer, ciId: ci?.id ?? "", ciName: String(ci?.get("name") ?? ""), sortName: fields.name.toLowerCase(), updatedByName: caller.name, updatedAt: FieldValue.serverTimestamp(),
  });
  return {offerId: ref.id};
}

const serviceLine = (offer: Data): RequestLine => ({
  itemId: "", kind: "other", name: String(offer.name), unit: "unit", per: null, perName: "", qty: 1, unitPrice: Number(offer.cost), total: Number(offer.cost), supplierId: "", supplierName: "", poId: "",
});

/** Somebody asks for a service: a request of type "service" with one line, approved like a purchase when the service says so. */
async function askService(context: Context, data: Data): Promise<Data> {
  need(context, RANK.member);
  const {home, caller, rank} = context;
  const ref = requestRef(home, id(data.requestId));
  const [offer, before, settings] = await Promise.all([col(home, "serviceOffers").doc(id(data.offerId)).get(), ref.get(), settingsOf(home)]);
  if (!offer.exists || offer.get("active") !== true) throw new InventoryError("ZINV-SVC-004", "This service can no longer be asked for. Reload the page.", "not-found");
  const mine = before.get("requesterUid") === caller.uid && before.get("type") === "service";
  // The same press sent twice: the first one counts.
  if (mine && ["submitted", "approved"].includes(String(before.get("status")))) return {requestId: ref.id, number: before.get("number"), status: before.get("status")};
  if (before.exists && (!mine || before.get("status") !== "changes_requested")) throw notFound();
  const currency = String(settings.currency ?? "XAF");
  const line = serviceLine(offer.data() as Data);
  const request: Data = {
    type: "service", offerId: offer.id, answers: checkAnswers(offer.get("questions") as string[], data.answers), doer: offer.get("doer") ?? null,
    requesterUid: caller.uid, requesterName: caller.name, storeId: "", storeName: "", reason: cleanNote(data.reason, 500), neededBy: checkNeededBy(data.neededBy),
    lines: [line], total: line.total, currency, baseCurrency: currency, totalBase: line.total, rate: 1, rule: null, step: 0, waitingFor: [], poIds: [],
    status: "approved", round: Number(before.get("round") ?? 0) + 1, submittedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  };
  if (offer.get("approval") === true) {
    const [approvals, people] = await Promise.all([approvalsOf(home, currency), managersOf(home.organizationId, context.access)]);
    const rule = chooseRule(approvals.rules, line.total);
    // Without a cost there is nothing to guard from an owner who works alone.
    const alone = !line.total && rank >= RANK.owner && !canFinish(askedOf(request), rule.steps, people, approvals.people);
    if (!alone) {
      refuseUnapprovable(askedOf(request), rule.steps, people, approvals.people);
      Object.assign(request, {rule, status: "submitted"});
      request.waitingFor = waitingFor(request, people, approvals);
    }
  }
  const number = await home.db.runTransaction(async (transaction) => {
    const now = await transaction.get(ref);
    if (now.exists && now.get("status") !== "changes_requested") return String(now.get("number"));
    const next = now.exists ? null : await nextNumber(transaction, home, "REQ");
    const writes = new Writes(home, caller);
    next?.take(writes);
    writes.set(ref, {...request, number: next?.number ?? now.get("number"), ...(now.exists ? {} : {approvals: [], createdAt: FieldValue.serverTimestamp()})}, true);
    writes.flush(transaction);
    return next?.number ?? String(now.get("number"));
  });
  if (request.status === "submitted") await tellApprovers(home, ref.id, {...request, number}, request.waitingFor as string[]);
  else await tellDoer(context, ref.id, {...request, number});
  return {requestId: ref.id, number, status: request.status};
}

/** The service was given: the person who does it, or a manager, says so. */
async function finishService(context: Context, data: Data): Promise<Data> {
  need(context, RANK.staff);
  const {home, caller, rank} = context;
  const ref = requestRef(home, id(data.requestId));
  const note = cleanNote(data.note, 500);
  const request = await home.db.runTransaction(async (transaction) => {
    const now = (await transaction.get(ref)).data();
    if (now?.type !== "service" || (rank < RANK.manager && (now.doer as Data | null)?.uid !== caller.uid)) throw notFound();
    if (!["approved", "ordered"].includes(String(now.status))) throw new InventoryError("ZINV-REQ-010", "This request has changed since you opened it. Reload the page.");
    transaction.update(ref, {status: "done", closedByName: caller.name, doneNote: note, doneAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp()});
    return now;
  });
  if (request.requesterUid !== caller.uid) {
    const french = (await organizationLanguage(home.organizationId)) === "fr";
    await notifyPeople([String(request.requesterUid)], `inventory_service_${ref.id}_done`, {
      title: french ? "Votre demande est faite" : "Your request is done", body: `${request.number}: ${(request.lines as RequestLine[])[0].name}${note ? `. ${note}` : ""}`.slice(0, 300), link: page(home, `requests/${ref.id}`),
    });
  }
  return {status: "done"};
}

export const DESK_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {
  saveDesk, saveProblem, problemTicket, problemTickets, changeImpact, saveChange, decideChange, startChange, finishChange, cancelChange, deskPeople, saveOffer, askService, finishService,
};
