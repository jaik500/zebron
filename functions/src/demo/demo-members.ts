/* eslint-disable max-len */
/**
 * Who has which role in a demo (ZEB-PLT-ARC-011): the same role as in the real
 * organization, for managers and above, and for staff when the owner allows it.
 */
import {FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import {DemoRecord, demoIdOf, isDemoOrganization, mayEnter, statusOf} from "./demo-core";
import {joinDemoSchool} from "./demo-educore";

export const spaceRef = (organizationId: string) => getFirestore().doc(`demoSpaces/${organizationId}`);
export const millis = (value: unknown): number | undefined => (value instanceof Timestamp ? value.toMillis() : undefined);

export function recordOf(data: FirebaseFirestore.DocumentData | undefined): DemoRecord | undefined {
  return data && {
    status: data.status, busySince: millis(data.busySince), lastUsedAt: millis(data.lastUsedAt), offAt: millis(data.offAt), noticedAt: millis(data.noticedAt),
  };
}

/** Gives the right people of the real organization their role in the demo, and takes it from the others. */
export async function syncMembers(organizationId: string, allowStaff: boolean, open: boolean): Promise<void> {
  const db = getFirestore();
  const demoId = demoIdOf(organizationId);
  const [real, demo] = await Promise.all([
    db.collection("organizationMemberships").where("organizationId", "==", organizationId).where("role", "in", ["org_staff", "org_manager", "org_admin", "org_owner"]).limit(500).get(),
    db.collection("organizationMemberships").where("organizationId", "==", demoId).limit(600).get(),
  ]);
  const wanted = new Map(real.docs.filter((item) => open && mayEnter(item.get("role"), item.get("active"), allowStaff)).map((item) => [String(item.get("userId")), String(item.get("role"))]));
  const writer = db.bulkWriter();
  for (const item of demo.docs) {
    const uid = String(item.get("userId"));
    if (!wanted.has(uid) && item.get("active") === true) void writer.update(item.ref, {active: false, updatedAt: FieldValue.serverTimestamp()});
    if (wanted.get(uid) === item.get("role") && item.get("active") === true) wanted.delete(uid);
  }
  for (const [uid, role] of wanted) void writer.set(db.doc(`organizationMemberships/${uid}_${demoId}`), membership(uid, demoId, role));
  await writer.close();
  await joinDemoSchool(demoId, wanted);
}

const membership = (uid: string, demoId: string, role: string) => ({
  id: `${uid}_${demoId}`, userId: uid, organizationId: demoId, role, active: true, demo: true,
  // Staff are let in to practise: the till too.
  ...(role === "org_staff" ? {canUseTill: true} : {}), createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
});

/** One person's role in the real organization changed (user-claims.ts): the demo follows. */
export async function syncDemoMember(uid: string, organizationId: string): Promise<void> {
  if (isDemoOrganization(organizationId)) return;
  const space = await spaceRef(organizationId).get();
  if (!["on", "filling"].includes(statusOf(recordOf(space.data())))) return;
  const db = getFirestore();
  const demoId = demoIdOf(organizationId);
  const [real, demo] = await db.getAll(db.doc(`organizationMemberships/${uid}_${organizationId}`), db.doc(`organizationMemberships/${uid}_${demoId}`));
  if (mayEnter(real.get("role"), real.get("active"), space.get("allowStaff") === true)) {
    if (demo.get("active") === true && demo.get("role") === real.get("role")) return;
    const role = String(real.get("role"));
    await demo.ref.set(membership(uid, demoId, role));
    await joinDemoSchool(demoId, new Map([[uid, role]]), demo.get("role") !== role);
  } else if (demo.get("active") === true) {
    await demo.ref.update({active: false, updatedAt: FieldValue.serverTimestamp()});
  }
}
