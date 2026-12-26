/* eslint-disable max-len */
/** Zebron EduCore: the organization's data home, the school, and who calls (ZEB-EDU-ARC-001 sections 3 and 4). */
import {randomUUID} from "crypto";
import {DocumentReference, DocumentSnapshot, Firestore, getFirestore} from "firebase-admin/firestore";
import {OrganizationCaller, recordOrganizationEvent} from "../organization-caller";
import {isApplicationDatabase} from "../organization-data-home";
import {Data, EducoreError, ROLES, Right, Role, may, refuseRole} from "./educore-core";

const DIRECTORY_DATABASE = "zebron-pos";
export const ID = /^[A-Za-z0-9_-]{1,128}$/;

export interface Home {organizationId: string; db: Firestore; tenant: DocumentReference}

/** Who calls, in which school. */
export interface Context {
  home: Home;
  caller: OrganizationCaller;
  school: DocumentReference;
  schoolData: Data;
  roles: Role[];
}

/** The organization's data home when the application is switched on, or null. One read. */
export async function educoreHome(organizationId: string): Promise<Home | null> {
  const directory = await getFirestore(DIRECTORY_DATABASE).doc(`tenants/${organizationId}`).get();
  if (directory.get("educore") !== true) return null;
  const databaseId = directory.get("dataHome");
  const db = getFirestore(isApplicationDatabase("pos", databaseId) ? databaseId : DIRECTORY_DATABASE);
  return {organizationId, db, tenant: db.doc(`tenants/${organizationId}`)};
}

export const rolesOf = (person: DocumentSnapshot): Role[] => {
  const saved = person.get("roles");
  return Array.isArray(saved) ? ROLES.filter((role) => saved.includes(role)) : [];
};

export const newId = (): string => randomUUID().replace(/-/g, "").slice(0, 20);
export const gone = () => new EducoreError("ZEDU-SET-002", "This no longer exists. Reload the page.", "not-found");
export const need = (context: Context, right: Right): void => {
  if (!may(context.roles, right)) throw refuseRole();
};
export function id(value: unknown): string {
  if (typeof value !== "string" || !ID.test(value)) throw gone();
  return value;
}

/** Today in Cameroon, YYYY-MM-DD. */
export const today = (now = new Date()): string => new Intl.DateTimeFormat("en-CA", {timeZone: "Africa/Douala"}).format(now);

/** A line in the organization's audit log. Never a pupil's name: the number only. */
export function audit(home: Home, caller: OrganizationCaller, action: string, entity: string, entityId: string, label: string, summary: string, notice = false): Promise<void> {
  return recordOrganizationEvent(home.organizationId, caller, {
    id: `educore_${entity}_${entityId}_${action}_${Date.now()}`.slice(0, 400),
    action, entityType: `educore_${entity}`, entityId, entityPath: `tenants/${home.organizationId}/schools`,
    entityLabel: label, summary, severity: notice ? "notice" : "info",
  }).catch(() => undefined);
}
