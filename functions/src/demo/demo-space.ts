/* eslint-disable max-len */
/**
 * The demo space (ZEB-PLT-ARC-011): an organization's own demo organization,
 * filled with invented data, switched on and off by its owner.
 *
 * demoSpaceAction (callable):
 *   status             administrators: is it on, when was it filled
 *   on, off, restart   administrators; "on" brings back a demo that still exists
 *   allowStaff         administrators: may staff enter too
 *   seen               everybody in the demo: it is being used (at most one write a day)
 *   platform, savePlatform   Zebron platform administrators: the switch for everybody
 *
 * demoSpaceDaily: switches off demos nobody opens (after a notice) and
 * deletes the ones that were switched off 30 days ago.
 *
 * demoSpaces/{organizationId} holds the state (no rule: functions only), and
 * platformConfig/demoSpace the platform's switch. The demo itself is an
 * ordinary organization "demo_{organizationId}" with `demo: true` and
 * `demoOf`, so the applications and their rules need nothing special.
 *
 * Emptying a demo refuses to run unless the id starts with "demo_" AND the
 * organization document says `demo: true` and names its real organization.
 */
import "../firebase-admin";

import {FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import * as logger from "firebase-functions/logger";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {onSchedule} from "firebase-functions/v2/scheduler";
import {isProduction} from "../environment";
import {Home, dataHome} from "../inventory/inventory-store";
import {OrganizationCaller, loadOrganizationCaller, recordOrganizationEvent} from "../organization-caller";
import {requirePlatformAdministrator} from "../platform-admin-authorization";
import {syncPosTenant} from "../pos-tenants";
import {DEMO_KEEP_DAYS, DEMO_UNUSED_DAYS, dailyStep, demoIdOf, isBusy, isDemoOrganization, realIdOf, statusOf} from "./demo-core";
import {EDUCORE_SET_VERSION, fillEducore} from "./demo-educore";
import {DemoLanguage, INVENTORY_SET_VERSION, fillInventory} from "./demo-inventory";
import {POS_SET_VERSION, fillPos} from "./demo-pos";
import {EMPLOYEES_SET_VERSION, WORK_SET_VERSION, fillEmployees, fillWork, giveOwnTasks} from "./demo-work";
import {millis, recordOf, spaceRef, syncMembers} from "./demo-members";

const ADMIN_RANK = 4;
const ID = /^[A-Za-z0-9_-]{1,120}$/;
const DAY = 86_400_000;

/**
 * One example set for each application, in the order they are filled: the only place a new one is added.
 * `everywhere`: a page every organization has, so there is no application to switch on.
 */
export const DEMO_SETS: Record<string, {version: number; everywhere?: true; fill: (home: Home, language: DemoLanguage, currency: string, shopId: string) => Promise<void>}> = {
  "assets-inventory": {version: INVENTORY_SET_VERSION, fill: fillInventory},
  "pos": {version: POS_SET_VERSION, fill: fillPos},
  "employees": {version: EMPLOYEES_SET_VERSION, everywhere: true, fill: fillEmployees},
  "work": {version: WORK_SET_VERSION, everywhere: true, fill: fillWork},
  "educore": {version: EDUCORE_SET_VERSION, fill: fillEducore},
};

/** Example sets that wait for the owner's word on zebron.org: an id leaves this list with its own release. */
export const STAGING_ONLY: readonly string[] = ["employees", "work", "educore"];

/** The applications a demo can have here. The till opens at an address of its own (pos-address.ts, DEMO_POS_URLS). */
export const offeredSets = (production = isProduction()): string[] => Object.keys(DEMO_SETS).filter((id) => !(production && STAGING_ONLY.includes(id)));

/** Documents outside the demo's own folders that carry its organizationId. */
const LOOSE_COLLECTIONS = ["organizationMemberships", "organizationInvitations", "organizationServiceRequests", "supportTickets"];

const platformRef = () => getFirestore().doc("platformConfig/demoSpace");
const organizationRef = (organizationId: string) => getFirestore().doc(`organizations/${organizationId}`);
const iso = (value: unknown): string | null => (value instanceof Timestamp ? value.toDate().toISOString() : null);

/** The platform's switch: off until a platform administrator turns it on. */
async function released(): Promise<{on: boolean; applications: string[]}> {
  const data = (await platformRef().get()).data() ?? {};
  const applications = (Array.isArray(data.applications) ? data.applications : []).filter((id): id is string => typeof id === "string" && offeredSets().includes(id))
    .sort((a, b) => Object.keys(DEMO_SETS).indexOf(a) - Object.keys(DEMO_SETS).indexOf(b));
  return {on: data.on === true, applications};
}

// ------------------------------------------------------------ making, filling, emptying

/** Throws unless this really is the demo of that organization. Every deletion goes through it. */
async function requireDemo(demoId: string): Promise<void> {
  const demo = await organizationRef(demoId).get();
  if (!isDemoOrganization(demoId) || demo.get("demo") !== true || demo.get("demoOf") !== realIdOf(demoId)) {
    throw new Error(`Not a demo: ${demoId}`);
  }
}

const onboardingRef = (organizationId: string) => getFirestore().doc(`organizationOnboarding/${organizationId}`);

async function writeOrganization(organizationId: string, demoId: string, language: DemoLanguage): Promise<string> {
  const real = (await organizationRef(organizationId).get()).data() ?? {};
  const currency = typeof real.currency === "string" && real.currency ? real.currency : "USD";
  await organizationRef(demoId).set({
    id: demoId, demo: true, demoOf: organizationId,
    name: `${String(real.name ?? real.organizationName ?? "Zebron").slice(0, 100)} (${language === "fr" ? "Démo" : "Demo"})`,
    description: language === "fr" ? "Organisation de démonstration : rien ici n’est réel." : "Demo organization: nothing here is real.",
    country: real.country ?? null, currency, timeZone: real.timeZone ?? null, defaultLanguage: real.defaultLanguage ?? null, dataRegion: real.dataRegion ?? null,
    address: language === "fr" ? "Rue de l’Exemple 1" : "1 Example Street",
    status: "active", active: true, ownerUserId: real.ownerUserId ?? null, approvedAt: FieldValue.serverTimestamp(),
    // Not `createdAt`: the figures count new organizations by it.
    demoMadeAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  });
  // Without a finished first set-up, the dashboard shows no application.
  const steps = ["organization_profile", "owner_profile", "invite_members", "configuration"];
  await onboardingRef(demoId).set({
    id: demoId, organizationId: demoId, ownerUserId: real.ownerUserId ?? null, status: "completed", requiredSteps: steps, completedSteps: steps, currentStep: null,
    startedAt: FieldValue.serverTimestamp(), completedAt: FieldValue.serverTimestamp(), createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  });
  return currency;
}

async function writeApplications(demoId: string, applications: string[]): Promise<void> {
  const batch = getFirestore().batch();
  for (const applicationId of ["core", ...applications.filter((id) => !DEMO_SETS[id].everywhere)]) {
    batch.set(organizationRef(demoId).collection("applications").doc(applicationId), {
      applicationId, organizationId: demoId, status: "active", version: 1, provisioningStrategy: "default", configuration: {}, provisioningError: null,
      activatedAt: FieldValue.serverTimestamp(), activatedBy: "demo", provisionedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
    });
  }
  await batch.commit();
}

/** The files of a demo; the tests put their own function here, so they never reach a real bucket. */
export const demoFiles = {
  remove: async (demoId: string): Promise<void> => {
    await getStorage().bucket().deleteFiles({prefix: `organizations/${demoId}/`});
  },
};

/** Removes the records and files of a demo; `all` also the organization itself and everybody's role in it. */
async function empty(demoId: string, all: boolean): Promise<void> {
  await requireDemo(demoId);
  const db = getFirestore();
  const {home} = await dataHome(demoId);
  for (const collection of await home.tenant.listCollections()) await home.db.recursiveDelete(collection);
  for (const collection of await organizationRef(demoId).listCollections()) {
    if (all || collection.id !== "applications") await db.recursiveDelete(collection);
  }
  for (const name of LOOSE_COLLECTIONS) {
    if (!all && name === "organizationMemberships") continue;
    const found = await db.collection(name).where("organizationId", "==", demoId).select().get();
    for (const item of found.docs) await db.recursiveDelete(item.ref);
  }
  await demoFiles.remove(demoId);
  if (!all) return;
  // The tenant document last but one: while the organization exists, a stopped deletion can go on.
  await home.tenant.delete();
  await onboardingRef(demoId).delete();
  await organizationRef(demoId).delete();
  // Deleting the organization runs syncPosTenant, which may write the tenant again.
  await getFirestore("zebron-pos").doc(`tenants/${demoId}`).delete();
}

/** Takes the demo for filling or deleting; refuses when somebody else has it. */
async function take(organizationId: string, status: "filling" | "deleting", values: Record<string, unknown> = {}): Promise<FirebaseFirestore.DocumentData> {
  return getFirestore().runTransaction(async (transaction) => {
    const before = (await transaction.get(spaceRef(organizationId))).data() ?? {};
    if (isBusy(recordOf(before), Date.now())) throw new HttpsError("failed-precondition", "The demo is being prepared. Wait a moment and try again (ZPLT-DEM-002).");
    transaction.set(spaceRef(organizationId), {organizationId, demoId: demoIdOf(organizationId), status, busySince: FieldValue.serverTimestamp(), ...values}, {merge: true});
    return before;
  });
}

async function fill(organizationId: string, applications: string[], allowStaff: boolean): Promise<void> {
  const demoId = demoIdOf(organizationId);
  const real = await organizationRef(organizationId).get();
  const language: DemoLanguage = String(real.get("defaultLanguage") ?? "").toLowerCase().startsWith("fr") ? "fr" : "en";
  if ((await organizationRef(demoId).get()).exists) await empty(demoId, false);
  const currency = await writeOrganization(organizationId, demoId, language);
  await writeApplications(demoId, applications);
  await syncPosTenant(demoId);
  // First the people: purchase requests are refused where nobody can approve them.
  await syncMembers(organizationId, allowStaff, true);
  const {home} = await dataHome(demoId);
  const shopId = `demo-shop-${Date.now().toString(36)}`;
  for (const applicationId of applications) await DEMO_SETS[applicationId].fill(home, language, currency, shopId);
  await spaceRef(organizationId).set({
    status: "on", busySince: null, filledAt: FieldValue.serverTimestamp(), lastUsedAt: FieldValue.serverTimestamp(), offAt: null, language,
    sets: Object.fromEntries(applications.map((id) => [id, DEMO_SETS[id].version])),
  }, {merge: true});
}

async function switchOff(organizationId: string, why: "person" | "unused" | "organization"): Promise<void> {
  const demoId = demoIdOf(organizationId);
  // First closed for everybody, then the rest.
  await syncMembers(organizationId, false, false);
  if ((await organizationRef(demoId).get()).exists) {
    await organizationRef(demoId).update({status: "archived", active: false, updatedAt: FieldValue.serverTimestamp()});
    await syncPosTenant(demoId);
  }
  await spaceRef(organizationId).set({status: "off", busySince: null, offAt: FieldValue.serverTimestamp(), offBecause: why}, {merge: true});
}

// ------------------------------------------------------------ what a person asks

async function statusFor(organizationId: string): Promise<Record<string, unknown>> {
  const [space, platform] = await Promise.all([spaceRef(organizationId).get(), released()]);
  const data = space.data();
  const record = recordOf(data);
  const status = statusOf(record);
  return {
    available: platform.on && platform.applications.length > 0, applications: platform.applications, demoId: demoIdOf(organizationId),
    // What this demo was filled with: an application opened later comes in with Start again.
    included: status === "on" ? Object.keys(DEMO_SETS).filter((id) => id in (data?.sets ?? {})) : platform.applications,
    // A filling that stopped half way shows as off: switching on again starts it from the beginning.
    status: status === "filling" && !isBusy(record, Date.now()) ? "off" : status,
    filledAt: iso(data?.filledAt), allowStaff: data?.allowStaff === true, offAt: iso(data?.offAt),
    deleteAfter: status === "off" && record?.offAt ? new Date(record.offAt + DEMO_KEEP_DAYS * DAY).toISOString() : null,
    unusedDays: DEMO_UNUSED_DAYS, keepDays: DEMO_KEEP_DAYS,
  };
}

const note = (organizationId: string, caller: OrganizationCaller, action: string, summary: string) =>
  recordOrganizationEvent(organizationId, caller, {
    id: `demo_${action}_${Date.now()}`, action, entityType: "demo_space", entityId: demoIdOf(organizationId), entityPath: `demoSpaces/${organizationId}`, entityLabel: "Demo", summary, severity: "info",
  }).catch(() => undefined);

async function switchOn(organizationId: string, restart: boolean): Promise<void> {
  const platform = await released();
  if (!platform.on || !platform.applications.length) throw new HttpsError("failed-precondition", "The demo is not available yet (ZPLT-DEM-004).");
  const real = await organizationRef(organizationId).get();
  if (real.get("status") !== "active") throw new HttpsError("failed-precondition", "Finish setting up your organization first (ZPLT-DEM-006).");
  const before = await take(organizationId, "filling");
  const allowStaff = before.allowStaff === true;
  const sameSets = platform.applications.every((id) => (before.sets ?? {})[id] !== undefined);
  try {
    if (!restart && before.status === "off" && before.offBecause && before.filledAt && sameSets && (await organizationRef(demoIdOf(organizationId)).get()).get("demo") === true) {
      // Still kept: as it was left.
      const demoId = demoIdOf(organizationId);
      await organizationRef(demoId).update({status: "active", active: true, updatedAt: FieldValue.serverTimestamp()});
      await syncPosTenant(demoId);
      await syncMembers(organizationId, allowStaff, true);
      await spaceRef(organizationId).set({status: "on", busySince: null, offAt: null, offBecause: null, lastUsedAt: FieldValue.serverTimestamp()}, {merge: true});
    } else {
      await fill(organizationId, platform.applications, allowStaff);
    }
  } catch (error) {
    logger.error("Demo space: filling failed", {organizationId, reason: String(error)});
    // filledAt goes: what is there is not complete, so the next try starts again.
    await syncMembers(organizationId, false, false).catch(() => undefined);
    await spaceRef(organizationId).set({status: "off", busySince: null, offAt: FieldValue.serverTimestamp(), offBecause: null, filledAt: null}, {merge: true});
    throw new HttpsError("internal", "The demo could not be prepared. Your own data is not affected. Try again in a few minutes (ZPLT-DEM-003).");
  }
}

export const demoSpaceAction = onCall({region: "us-central1", memory: "512MiB", timeoutSeconds: 300}, async (request) => {
  const input = (request.data ?? {}) as Record<string, unknown>;
  const op = String(input.op ?? "");

  if (op === "platform" || op === "savePlatform") {
    await requirePlatformAdministrator(request);
    if (op === "savePlatform") {
      const applications = (Array.isArray(input.applications) ? input.applications : []).filter((id): id is string => typeof id === "string" && offeredSets().includes(id));
      await platformRef().set({on: input.on === true, applications, updatedAt: FieldValue.serverTimestamp(), updatedBy: request.auth?.uid ?? ""});
    }
    const [platform, on, off] = await Promise.all([
      released(),
      getFirestore().collection("demoSpaces").where("status", "==", "on").count().get(),
      getFirestore().collection("demoSpaces").where("status", "==", "off").count().get(),
    ]);
    return {...platform, sets: offeredSets(), demosOn: on.data().count, demosOff: off.data().count};
  }

  const organizationId = typeof input.organizationId === "string" && ID.test(input.organizationId) ? input.organizationId : "";
  if (!organizationId) throw new HttpsError("invalid-argument", "organizationId is required.");

  if (op === "seen") {
    const real = realIdOf(organizationId);
    if (!real) throw new HttpsError("invalid-argument", "This is not a demo.");
    await loadOrganizationCaller(request, organizationId, 2, "You have no access to this demo.");
    const space = await spaceRef(real).get();
    if (statusOf(recordOf(space.data())) === "on" && Date.now() - (millis(space.get("lastUsedAt")) ?? 0) > DAY) {
      await space.ref.update({lastUsedAt: FieldValue.serverTimestamp()});
    }
    return {ok: true};
  }

  if (isDemoOrganization(organizationId)) throw new HttpsError("failed-precondition", "Open your own organization to change its demo (ZPLT-DEM-007).");
  const caller = await loadOrganizationCaller(request, organizationId, ADMIN_RANK, "Only the owner and administrators can change the demo (ZPLT-DEM-005).");
  switch (op) {
  case "status":
    break;
  case "on":
    if (statusOf(recordOf((await spaceRef(organizationId).get()).data())) === "on") break;
    await switchOn(organizationId, false);
    await note(organizationId, caller, "switched_on", "Demo switched on");
    break;
  case "restart":
    await switchOn(organizationId, true);
    await note(organizationId, caller, "restarted", "Demo started again with fresh examples");
    break;
  case "off":
    if (isBusy(recordOf((await spaceRef(organizationId).get()).data()), Date.now())) throw new HttpsError("failed-precondition", "The demo is being prepared. Wait a moment and try again (ZPLT-DEM-002).");
    if (statusOf(recordOf((await spaceRef(organizationId).get()).data())) !== "on") break;
    await switchOff(organizationId, "person");
    await note(organizationId, caller, "switched_off", "Demo switched off");
    break;
  case "allowStaff": {
    const allowStaff = input.allow === true;
    await spaceRef(organizationId).set({organizationId, allowStaff}, {merge: true});
    if (statusOf(recordOf((await spaceRef(organizationId).get()).data())) === "on") {
      await syncMembers(organizationId, allowStaff, true);
      const space = await spaceRef(organizationId).get();
      if (allowStaff && space.get("sets.work")) await giveOwnTasks(demoIdOf(organizationId), space.get("language") === "fr" ? "fr" : "en");
    }
    await note(organizationId, caller, "staff", `Staff ${allowStaff ? "may" : "may no longer"} enter the demo`);
    break;
  }
  default:
    throw new HttpsError("invalid-argument", "Unknown action.");
  }
  return statusFor(organizationId);
});

// ------------------------------------------------------------ every day

/** In the bell of the owner: the demo will be switched off. */
async function notice(organizationId: string): Promise<void> {
  const organization = await organizationRef(organizationId).get();
  const owner = organization.get("ownerUserId");
  const french = String(organization.get("defaultLanguage") ?? "").toLowerCase().startsWith("fr");
  if (typeof owner === "string" && owner) {
    await getFirestore().doc(`users/${owner}/notifications/demo_${organizationId}`).set({
      kind: "organization", read: false, emailedAt: FieldValue.serverTimestamp(), createdAt: FieldValue.serverTimestamp(),
      link: `/partner/org/${organizationId}/settings?section=demo`,
      title: french ? "Votre démo sera désactivée" : "Your demo will be switched off",
      body: french ? "Personne ne l’a ouverte depuis presque deux mois. Ouvrez-la pour la garder." : "Nobody has opened it for almost two months. Open it to keep it.",
    });
  }
  await spaceRef(organizationId).update({noticedAt: FieldValue.serverTimestamp()});
}

/** The daily work, with the time as a parameter for the tests. */
export async function runDemoSpaceDaily(now: number): Promise<{off: number; deleted: number; noticed: number}> {
  const done = {off: 0, deleted: 0, noticed: 0};
  for (const space of (await getFirestore().collection("demoSpaces").get()).docs) {
    try {
      const real = await organizationRef(space.id).get();
      const step = dailyStep(recordOf(space.data()) ?? {}, real.get("status") === "active", now);
      if (step === "notice") {
        await notice(space.id);
        done.noticed++;
      } else if (step === "off") {
        await switchOff(space.id, real.get("status") === "active" ? "unused" : "organization");
        done.off++;
      } else if (step === "delete") {
        await take(space.id, "deleting");
        if ((await organizationRef(demoIdOf(space.id)).get()).exists) await empty(demoIdOf(space.id), true);
        await space.ref.delete();
        done.deleted++;
      }
    } catch (error) {
      logger.error("Demo space: daily step failed", {organizationId: space.id, reason: String(error)});
    }
  }
  return done;
}

export const demoSpaceDaily = onSchedule(
  {region: "us-central1", schedule: "50 4 * * *", timeZone: "America/New_York", timeoutSeconds: 540, memory: "512MiB"},
  async () => {
    logger.info("Demo space: daily", await runDemoSpaceDaily(Date.now()));
  },
);
