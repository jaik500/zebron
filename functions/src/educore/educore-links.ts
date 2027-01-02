/* eslint-disable max-len */
/**
 * Zebron EduCore: the links between a family and a pupil, as the school manages
 * them (ZEB-EDU-ARC-002 section 7). guardians, portalInvitations and
 * portalPeople have no access rule: no browser reads them.
 *
 *   guardians/{id} in the school       who, for which pupil, their state and rights
 *   portalInvitations/{scrambled code} where a code leads, used once
 *   portalPeople/{uid}                 where a person's links are, and their wrong codes
 */
import {DocumentSnapshot, FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import {DEMO_NOTHING_SENT, isDemoOrganization} from "../demo/demo-core";
import {Data, EducoreError, may, refuseRole} from "./educore-core";
import {LinkState, PORTAL_LIMITS, addDays, ageOn, checkGuardian, checkPortals, codeHash, newCode} from "./educore-portal-core";
import {notClosed, readPlace} from "./educore-marks";
import {Context, audit, gone, id, need, today} from "./educore-store";

const now = () => FieldValue.serverTimestamp();
/** Codes and people are looked up before the organization is known. */
export const directory = () => getFirestore("zebron-pos");
export const personRef = (uid: string) => directory().collection("portalPeople").doc(uid);
export const invitationRef = (hash: string) => directory().collection("portalInvitations").doc(hash);
export const linkKey = (organizationId: string, schoolId: string, guardianId: string) => `${organizationId}/${schoolId}/${guardianId}`;
const guardianRef = (context: Context, guardianId: unknown) => context.school.collection("guardians").doc(id(guardianId));
const keyOf = (context: Context, guardianId: string) => linkKey(context.home.organizationId, context.school.id, guardianId);

export const stateOf = (guardian: DocumentSnapshot): LinkState => (["waiting", "active", "stopped"] as const).find((state) => state === guardian.get("state")) ?? "invited";

/** Takes the link out of the account, and an unused code out of use. */
async function unhook(context: Context, guardian: DocumentSnapshot): Promise<void> {
  // The accounts of a demo are invented: nothing of them stands outside it.
  if (isDemoOrganization(context.home.organizationId)) return;
  const [uid, hash] = [String(guardian.get("uid") ?? ""), String(guardian.get("codeHash") ?? "")];
  await Promise.all([
    uid ? personRef(uid).set({links: FieldValue.arrayRemove(keyOf(context, guardian.id))}, {merge: true}) : null,
    hash ? invitationRef(hash).delete() : null,
  ]);
}

async function savePortals(context: Context, data: Data): Promise<Data> {
  need(context, "settings");
  const portals = checkPortals(data.portals);
  await context.school.update({portals, updatedAt: now()});
  await audit(context.home, context.caller, "updated", "portals", context.school.id, String(context.schoolData.name), `Portals: parents ${portals.parents ? "on" : "off"}, pupils ${portals.pupils ? "on" : "off"}, rank ${portals.rank ? "shown" : "hidden"}`, true);
  return {ok: true};
}

/** What staff see of a link. Never the code: it is shown once, when it is made. */
const shown = (guardian: DocumentSnapshot): Data => ({
  id: guardian.id, pupilId: guardian.get("pupilId"), pupilNumber: guardian.get("pupilNumber"), kind: guardian.get("kind") ?? "parent", name: guardian.get("name") ?? "", relation: guardian.get("relation") ?? "", phone: guardian.get("phone") ?? "",
  state: stateOf(guardian), accountName: guardian.get("accountName") ?? "", accountEmail: guardian.get("accountEmail") ?? "", accountVerified: guardian.get("accountVerified") === true, codeUntil: guardian.get("codeUntil") ?? "",
  rights: {cards: guardian.get("rights.cards") !== false, fees: guardian.get("rights.fees") !== false}, documentOn: guardian.get("documentOn") ?? "", lastVisit: guardian.get("lastVisit") ?? "", agreedOn: guardian.get("agreed.on") ?? "",
});

async function pupilLinks(context: Context, data: Data): Promise<Data> {
  need(context, "pupils");
  const found = await context.school.collection("guardians").where("pupilId", "==", id(data.pupilId)).get();
  return {links: found.docs.map(shown)};
}
/** The links that wait for the office, with the pupil's name to compare. */
async function waitingLinks(context: Context): Promise<Data> {
  need(context, "pupils");
  const found = await context.school.collection("guardians").where("state", "==", "waiting").limit(PORTAL_LIMITS.confirm).get();
  if (found.empty) return {links: []};
  const pupils = await context.home.db.getAll(...found.docs.map((item) => context.school.collection("pupils").doc(String(item.get("pupilId")))));
  return {links: found.docs.map((item, index) => ({...shown(item), pupilName: `${pupils[index].get("lastName") ?? ""} ${pupils[index].get("firstName") ?? ""}`.trim()}))};
}

/** Adds somebody to a pupil, or corrects their name, relation and telephone. */
async function saveGuardian(context: Context, data: Data): Promise<Data> {
  need(context, "pupils");
  const fields = checkGuardian(data.guardian);
  if (data.guardianId) {
    const ref = guardianRef(context, data.guardianId);
    const before = await ref.get();
    if (!before.exists) throw gone();
    await ref.update({name: fields.name, relation: fields.relation, phone: fields.phone, updatedAt: now()});
    return {guardianId: ref.id};
  }
  const ref = guardianRef(context, data.requestId);
  const pupilRef = context.school.collection("pupils").doc(id(data.pupilId));
  const number = await context.home.db.runTransaction(async (transaction) => {
    const [pupil, known, details] = await transaction.getAll(pupilRef, ref, context.school.collection("pupilDetails").doc(pupilRef.id));
    if (!pupil.exists || pupil.get("status") !== "active") throw gone();
    if (known.exists) return "";
    const others = await transaction.get(context.school.collection("guardians").where("pupilId", "==", pupilRef.id));
    const same = others.docs.filter((item) => item.get("kind") === fields.kind && stateOf(item) !== "stopped");
    const max = fields.kind === "pupil" ? 1 : PORTAL_LIMITS.parents;
    if (same.length >= max) throw new EducoreError("ZEDU-SET-003", "The limit is {max}.", "failed-precondition", {max});
    if (fields.kind === "pupil" && (ageOn(details.get("birthDate"), today()) ?? 0) < PORTAL_LIMITS.pupilAge) {
      throw new EducoreError("ZEDU-POR-007", "A pupil can open the student portal from 16 years.", "failed-precondition");
    }
    transaction.create(ref, {...fields, pupilId: pupilRef.id, pupilNumber: pupil.get("number"), state: "invited", uid: "", rights: {cards: true, fees: fields.kind === "parent"}, createdBy: context.caller.uid, createdAt: now(), updatedAt: now()});
    return String(pupil.get("number"));
  });
  if (number) await audit(context.home, context.caller, "created", "portal_link", ref.id, number, `${fields.kind === "pupil" ? "Student account" : "Parent or guardian"} added to pupil ${number}`);
  return {guardianId: ref.id};
}

/** Makes a code for a paper, shown once. An older code and an older account stop working. */
async function inviteGuardian(context: Context, data: Data): Promise<Data> {
  need(context, "pupils");
  // A code would let somebody from outside into a demo.
  if (isDemoOrganization(context.home.organizationId)) throw new EducoreError("ZPLT-DEM-001", DEMO_NOTHING_SENT, "failed-precondition");
  const ref = guardianRef(context, data.guardianId);
  const guardian = await ref.get();
  if (!guardian.exists) throw gone();
  // Who stopped a link decides whether it opens again.
  if (stateOf(guardian) === "stopped" && !may(context.roles, "settings")) throw refuseRole();
  await unhook(context, guardian);
  const code = newCode();
  const [hash, until] = [codeHash(code), addDays(today(), PORTAL_LIMITS.codeDays)];
  await ref.update({state: "invited", uid: "", accountName: "", accountEmail: "", codeHash: hash, codeUntil: until, updatedAt: now()});
  await invitationRef(hash).set({organizationId: context.home.organizationId, schoolId: context.school.id, guardianId: ref.id, until, expiresAt: Timestamp.fromMillis(Date.parse(`${addDays(until, 2)}T00:00:00Z`))});
  const number = String(guardian.get("pupilNumber"));
  await audit(context.home, context.caller, "updated", "portal_link", ref.id, number, `Invitation made for pupil ${number}`, true);
  return {code, until, number};
}

/** Opens the links whose owner the office knows. Several at once. */
async function confirmLinks(context: Context, data: Data): Promise<Data> {
  need(context, "pupils");
  const ids = Array.isArray(data.guardianIds) ? [...new Set(data.guardianIds)].slice(0, PORTAL_LIMITS.confirm) : [];
  let confirmed = 0;
  for (const guardianId of ids) {
    const ref = guardianRef(context, guardianId);
    const number = await context.home.db.runTransaction(async (transaction) => {
      const guardian = await transaction.get(ref);
      if (stateOf(guardian) !== "waiting" || !guardian.get("uid")) return "";
      transaction.update(ref, {state: "active", confirmedBy: context.caller.uid, confirmedOn: today(), updatedAt: now()});
      return String(guardian.get("pupilNumber"));
    });
    if (!number) continue;
    confirmed++;
    await audit(context.home, context.caller, "updated", "portal_link", ref.id, number, `Link to pupil ${number} confirmed`, true);
  }
  return {confirmed};
}

/** Stops a link, or limits what it shows. The office may only refuse one that waits; the rest is for the owner and the head. */
async function limitLink(context: Context, data: Data): Promise<Data> {
  need(context, "pupils");
  const ref = guardianRef(context, data.guardianId);
  const guardian = await ref.get();
  if (!guardian.exists) throw gone();
  const refusing = data.stop === true && ["waiting", "invited"].includes(stateOf(guardian));
  if (!refusing && !may(context.roles, "settings")) throw refuseRole();
  const number = String(guardian.get("pupilNumber"));
  if (data.stop === true) {
    await ref.update({state: "stopped", codeHash: "", codeUntil: "", stoppedBy: context.caller.uid, stoppedOn: today(), updatedAt: now()});
    await unhook(context, guardian);
  } else {
    const rights = (data.rights ?? {}) as Data;
    await ref.update({rights: {cards: rights.cards === true, fees: guardian.get("kind") === "parent" && rights.fees === true}, documentOn: data.documentSeen === true ? today() : guardian.get("documentOn") ?? "", updatedAt: now()});
  }
  await audit(context.home, context.caller, "updated", "portal_link", ref.id, number, `Link to pupil ${number} ${data.stop === true ? "stopped" : "limited or widened"}`, true);
  return {ok: true};
}

/** A guardian signed on paper that the pupil may have an account, or took it back. */
async function recordAgreement(context: Context, data: Data): Promise<Data> {
  need(context, "pupils");
  const ref = guardianRef(context, data.guardianId);
  const guardian = await ref.get();
  if (!guardian.exists || guardian.get("kind") !== "pupil") throw gone();
  const agreed = data.agreed === true;
  await ref.update({agreed: agreed ? {on: today(), by: "paper", recordedBy: context.caller.uid} : null, updatedAt: now()});
  const number = String(guardian.get("pupilNumber"));
  await audit(context.home, context.caller, "updated", "portal_link", ref.id, number, `Agreement of a guardian for the account of pupil ${number} ${agreed ? "recorded" : "taken back"}`, true);
  return {ok: true};
}

/** Parents see the published report cards of a class only from here on. A new version waits for a new press. */
async function showCards(context: Context, data: Data): Promise<Data> {
  need(context, "results");
  const show = data.show === true;
  const place = await context.home.db.runTransaction(async (transaction) => {
    const found = await readPlace(context, transaction, data);
    if (!found.closed) throw notClosed();
    const version = Number(found.closing.get("cards.version") ?? 0);
    if (show && !version) throw new EducoreError("ZEDU-POR-009", "Publish the report cards first.", "failed-precondition");
    transaction.update(found.state, {shownToParents: show ? version : 0, shownOn: show ? today() : "", updatedAt: now()});
    return found;
  });
  await audit(context.home, context.caller, "updated", "cards", place.state.id, place.className, `Report cards of ${place.className}, ${place.term.en}: ${show ? "shown to" : "hidden from"} families`, true);
  return {ok: true};
}

export const LINK_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {
  savePortals, pupilLinks, waitingLinks, saveGuardian, inviteGuardian, confirmLinks, limitLink, recordAgreement, showCards,
};
