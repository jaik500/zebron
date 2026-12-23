/* eslint-disable max-len */
/** Who runs an organization's inventory: its managers, administrators and owners. */
import {getFirestore} from "firebase-admin/firestore";
import {ApplicationAccess, effectiveRank} from "../application-access-core";
import {ORGANIZATION_ROLE_RANK} from "../organization-caller";
import {RANK, cleanText} from "./inventory-core";
import type {Approver} from "./purchase-core";

/**
 * The organization's managers, administrators and owners who may act in the
 * application (its own access levels): one query, usually a handful of reads.
 */
export async function managersOf(organizationId: string, access: ApplicationAccess): Promise<Approver[]> {
  const roles = Object.keys(ORGANIZATION_ROLE_RANK).filter((role) => ORGANIZATION_ROLE_RANK[role] >= RANK.manager);
  const members = await getFirestore().collection("organizationMemberships").where("organizationId", "==", organizationId).where("role", "in", roles).limit(200).get();
  return members.docs.filter((item) => item.get("active") === true && typeof item.get("userId") === "string")
    .map((item) => ({uid: String(item.get("userId")), name: "", rank: effectiveRank(ORGANIZATION_ROLE_RANK[String(item.get("role"))], access)}))
    .filter((person) => person.rank >= RANK.manager);
}

export async function namedManagers(organizationId: string, access: ApplicationAccess): Promise<Approver[]> {
  const people = await managersOf(organizationId, access);
  if (!people.length) return [];
  const db = getFirestore();
  const profiles = await db.getAll(...people.map((person) => db.doc(`users/${person.uid}`)));
  return people.map((person, index) => {
    const data = profiles[index].data() ?? {};
    return {...person, name: cleanText(data.displayName, 120) || cleanText([data.firstName, data.lastName].filter(Boolean).join(" "), 120) || cleanText(data.email, 120)};
  }).sort((a, b) => b.rank - a.rank || a.name.localeCompare(b.name));
}

/** Of these accounts, the ones that still belong to the organization: one read each. */
export async function stillMembers(organizationId: string, uids: string[]): Promise<Set<string>> {
  const wanted = [...new Set(uids.filter(Boolean))];
  if (!wanted.length) return new Set();
  const db = getFirestore();
  const members = await db.getAll(...wanted.map((uid) => db.doc(`organizationMemberships/${uid}_${organizationId}`)));
  return new Set(wanted.filter((_, index) => members[index].get("active") === true));
}
