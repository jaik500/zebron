/* eslint-disable max-len, require-jsdoc */
/**
 * aboutPageAction (ZEB-PLT-ARC-008, phase 1): every change to an
 * organization's About page.
 *
 *   organizations/{id}/aboutViews/setup      tabs and editors (no rule: read here only)
 *   organizations/{id}/aboutSections/{id}    draft and published text (no rule: read here only)
 *   organizations/{id}/aboutVersions/{id}    each published version of a rules section, never changed (no rule)
 *   organizations/{id}/aboutViews/staff      the page as staff read it, in one read (firestore.rules)
 *   Storage organizations/{id}/about/staff/  photos (storage.rules: staff read, nobody writes)
 *
 * Owners, administrators and the editors they name write; owners and
 * administrators name editors. People of a school who are only "members" of
 * the organization but have a role in EduCore read through "read" and "photo".
 */
import "./firebase-admin";

import {randomUUID} from "crypto";
import {DocumentReference, FieldPath, Transaction, getFirestore} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import {CallableRequest, HttpsError, onCall} from "firebase-functions/v2/https";

import {
  AUDIENCES, AboutError, Audience, Data, KINDS, Kind, LIMITS, PHOTO_MAX_BYTES, RESTORE_DAYS, Section, Setup, checkLimits, checkSize, filesOf, hasContent, inOrder,
  moved, newSection, photoFile, readContent, readTitle, same, staffView, startPage,
} from "./about-page-core";
import {aboutChanged} from "./educore/educore-home";
import {educoreHome, rolesOf} from "./educore/educore-store";
import {readPhoto} from "./inventory/inventory-core";
import {ORGANIZATION_ROLE_RANK, OrganizationCaller, loadOrganizationCaller, recordOrganizationEvent} from "./organization-caller";

const ID = /^[A-Za-z0-9_-]{1,128}$/;
const DAY_MS = 86_400_000;
const newId = (): string => randomUUID().replace(/-/g, "").slice(0, 20);
const gone = () => new AboutError("ZPLT-ABT-003", "This no longer exists. Reload the page.", "not-found");
const refuse = () => new AboutError("ZPLT-ABT-001", "You cannot change this page. Ask the owner or an administrator of your organization.", "permission-denied");

interface Page {setup: Setup; sections: Section[]}
interface Context {organizationId: string; caller: OrganizationCaller; organization: DocumentReference; administrator: boolean}
interface Event {action: string; label: string; summary: string; notice?: boolean}

const setupRef = (organization: DocumentReference) => organization.collection("aboutViews").doc("setup");
const staffRef = (organization: DocumentReference) => organization.collection("aboutViews").doc("staff");
const photoPath = (organizationId: string, file: string) => `organizations/${organizationId}/about/staff/${file}`;
const nameOf = (user: Data): string => String(user.displayName || [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email || "").trim().slice(0, 120);
const label = (section: Section): string => section.draft.title.en || section.draft.title.fr;

function sectionIn(page: Page, id: unknown, deleted = false): Section {
  const section = page.sections.find((item) => item.id === id);
  if (!section || (section.deletedAt !== null) !== deleted) throw gone();
  return section;
}
function tabIn(page: Page, id: unknown): number {
  const index = page.setup.tabs.findIndex((tab) => tab.id === id);
  if (index < 0) throw gone();
  return index;
}

async function readPage(organization: DocumentReference, transaction?: Transaction): Promise<Page | null> {
  const sections = organization.collection("aboutSections");
  const [setup, saved] = transaction ?
    await Promise.all([transaction.get(setupRef(organization)), transaction.get(sections)]) :
    await Promise.all([setupRef(organization).get(), sections.get()]);
  return setup.exists ? {setup: setup.data() as Setup, sections: saved.docs.map((doc) => doc.data() as Section)} : null;
}

const editorPage = (context: Context, page: Page) => ({
  setup: page.setup,
  sections: page.sections.sort((a, b) => a.order - b.order),
  mayNameEditors: context.administrator,
});

/**
 * Changes the page in one transaction: `change` edits the page it is given
 * and says what to record. Only documents that changed are written, and the
 * staff copy with them, so a hidden or deleted section disappears at once.
 */
async function change(context: Context, edit: (page: Page, transaction: Transaction) => Event | null): Promise<{page: Page; dropped: Map<string, string[]>}> {
  const {organization, organizationId, caller} = context;
  const db = getFirestore();
  const result = await db.runTransaction(async (transaction) => {
    const page = await readPage(organization, transaction);
    if (!page) throw gone();
    const before = structuredClone(page);
    const event = edit(page, transaction);
    checkLimits(page.setup, page.sections);
    const dropped = new Map<string, string[]>();
    const old = new Map(before.sections.map((section) => [section.id, section]));
    for (const section of page.sections) {
      const saved = old.get(section.id);
      if (saved && same(saved, section)) continue;
      if (saved && !same([saved.draft, saved.published], [section.draft, section.published])) section.revision = saved.revision + 1;
      transaction.set(organization.collection("aboutSections").doc(section.id), section);
      const used = new Set([...filesOf(section.draft), ...filesOf(section.published)]);
      const left = saved ? [...filesOf(saved.draft), ...filesOf(saved.published)].filter((file) => !used.has(file)) : [];
      if (left.length && !section.rules) dropped.set(section.id, [...new Set(left)]);
    }
    if (!same(before.setup, page.setup)) transaction.set(setupRef(organization), page.setup);
    // On the organization itself, which every page has loaded: menus show the page without another read.
    if (before.setup.off !== page.setup.off) transaction.update(organization, {aboutPage: page.setup.off ? "off" : "on"});
    const view = staffView(page.setup, page.sections);
    if (!same(staffView(before.setup, before.sections), view)) {
      checkSize(view);
      transaction.set(staffRef(organization), {...view, updatedAt: Date.now()});
    }
    return {page, dropped, event, view: same(staffView(before.setup, before.sections), view) ? null : view};
  });
  // The school home shows the motto, a photo and the school rules.
  if (result.view) await aboutChanged(organizationId, result.view as unknown as Data);
  if (result.event) {
    const {event} = result;
    await recordOrganizationEvent(organizationId, caller, {
      id: `about_${newId()}`, action: event.action, entityType: "about_page", entityId: organizationId, entityPath: setupRef(organization).path,
      entityLabel: event.label, summary: event.summary, severity: event.notice ? "notice" : "info",
    }).catch(() => undefined);
  }
  return result;
}

/** Removes files nothing uses any more. One left behind is not worth failing for. */
async function dropFiles(organizationId: string, files: readonly string[]): Promise<void> {
  await Promise.all(files.map((file) => getStorage().bucket().file(photoPath(organizationId, file)).delete({ignoreNotFound: true}).catch(() => undefined)));
}

/** Photos sent for a section but never saved with it, after a day. */
async function sweep(context: Context, section: Section): Promise<void> {
  try {
    const versions = section.rules ? await context.organization.collection("aboutVersions").where("sectionId", "==", section.id).get() : null;
    const used = new Set([...filesOf(section.draft), ...filesOf(section.published), ...(versions?.docs ?? []).flatMap((doc) => filesOf(doc.get("content")))]);
    const [files] = await getStorage().bucket().getFiles({prefix: photoPath(context.organizationId, `${section.id}__`)});
    const old = files.filter((file) => !used.has(file.name.split("/").pop() ?? "") && Date.parse(String(file.metadata.timeCreated)) < Date.now() - DAY_MS);
    await dropFiles(context.organizationId, old.map((file) => file.name.split("/").pop() ?? ""));
  } catch {
    // The next save tries again.
  }
}

/** Sections deleted more than 30 days ago go for good, with their versions and photos. */
async function purge(context: Context, page: Page): Promise<void> {
  const due = page.sections.filter((section) => section.deletedAt !== null && section.deletedAt < Date.now() - RESTORE_DAYS * DAY_MS);
  for (const section of due) {
    const versions = await context.organization.collection("aboutVersions").where("sectionId", "==", section.id).get();
    await Promise.all(versions.docs.map((doc) => doc.ref.delete()));
    await getStorage().bucket().deleteFiles({prefix: photoPath(context.organizationId, `${section.id}__`)}).catch(() => undefined);
    await context.organization.collection("aboutSections").doc(section.id).delete();
  }
  page.sections = page.sections.filter((section) => !due.includes(section));
}

/** Puts the draft on the page; a rules section keeps the version. False when nothing changed. */
function publishSection(context: Context, section: Section, transaction: Transaction, now: number): boolean {
  if (section.published ? same(section.draft, section.published) : !hasContent(section.draft)) return false;
  section.published = structuredClone(section.draft);
  section.publishedAt = now;
  section.version += 1;
  if (section.rules) {
    transaction.create(context.organization.collection("aboutVersions").doc(`${section.id}__${section.version}`), {
      sectionId: section.id, version: section.version, content: section.published, publishedAt: now, publishedBy: context.caller.uid, publishedByName: context.caller.name,
    });
  }
  return true;
}

const readKind = (value: unknown): Kind => KINDS.find((kind) => kind === value) ?? "text";
const readAudience = (value: unknown): Audience => AUDIENCES.find((audience) => audience === value) ?? "staff";

type Action = (context: Context, data: Data) => Promise<unknown>;
/** A change whose answer is the whole page, as the editor shows it. */
const edits = (edit: (context: Context, page: Page, data: Data, transaction: Transaction) => Event | null): Action => async (context, data) => {
  const {page, dropped} = await change(context, (current, transaction) => edit(context, current, data, transaction));
  await dropFiles(context.organizationId, [...dropped.values()].flat());
  const touched = page.sections.find((section) => section.id === data.sectionId);
  if (data.op === "saveSection" && touched && (filesOf(touched.draft).length || dropped.size)) await sweep(context, touched);
  return editorPage(context, page);
};

const ACTIONS: Record<string, Action> = {
  load: async (context) => {
    const page = await readPage(context.organization);
    if (!page) return {setup: null, sections: [], mayNameEditors: context.administrator};
    // Pages started before 28 December 2026 did not say their kind on the organization.
    if (!(await context.organization.get()).get("aboutPageKind")) await context.organization.update({aboutPageKind: page.setup.template});
    await purge(context, page);
    return editorPage(context, page);
  },

  start: async (context, data) => {
    const page = startPage(data.template === "school" ? "school" : "organization");
    const {organization} = context;
    await getFirestore().runTransaction(async (transaction) => {
      if ((await transaction.get(setupRef(organization))).exists) return;
      transaction.set(setupRef(organization), page.setup);
      transaction.update(organization, {aboutPage: "on", aboutPageKind: page.setup.template});
      transaction.set(staffRef(organization), {...staffView(page.setup, page.sections), updatedAt: Date.now()});
      for (const section of page.sections) transaction.set(organization.collection("aboutSections").doc(section.id), section);
    });
    const saved = await readPage(organization);
    if (!saved) throw gone();
    return editorPage(context, saved);
  },

  saveSection: edits((context, page, data, transaction) => {
    const section = sectionIn(page, data.sectionId);
    if (data.revision !== section.revision) {
      throw new AboutError("ZPLT-ABT-002", "Someone else changed this section in the meantime. Copy your text, reload the page, and make your change again.", "aborted");
    }
    section.draft = readContent(section, data.content);
    if (data.publish !== true || !publishSection(context, section, transaction, Date.now())) return null;
    return {action: "published", label: label(section), summary: `Section "${label(section)}" published on the About page`};
  }),

  publish: edits((context, page, _data, transaction) => {
    const now = Date.now();
    const done = page.sections.filter((section) => !section.deletedAt && publishSection(context, section, transaction, now));
    if (!done.length) return null;
    return {action: "published", label: "About page", summary: `Published on the About page: ${done.map(label).join(", ")}`.slice(0, 500)};
  }),

  addSection: edits((_context, page, data) => {
    const tab = page.setup.tabs[tabIn(page, data.tabId)];
    const order = Math.max(-1, ...inOrder(page.sections, tab.id).map((section) => section.order)) + 1;
    const section = newSection(`s${newId()}`, tab.id, order, readKind(data.kind), readTitle(data.title), data.rules === true, readAudience(data.audience));
    page.sections.push(section);
    return {action: "created", label: label(section), summary: `Section "${label(section)}" added to the About page`};
  }),

  arrangeSection: edits((_context, page, data) => {
    const section = sectionIn(page, data.sectionId);
    if (data.move) {
      const list = inOrder(page.sections, section.tab);
      moved(list, list.indexOf(section), data.move).forEach((item, index) => {
        item.order = index;
      });
    }
    if (data.tabId !== undefined && data.tabId !== section.tab) {
      const tab = page.setup.tabs[tabIn(page, data.tabId)].id;
      section.order = Math.max(-1, ...inOrder(page.sections, tab).map((item) => item.order)) + 1;
      section.tab = tab;
    }
    if (typeof data.hidden === "boolean") section.hidden = data.hidden;
    const audience = data.audience === undefined ? section.audience : readAudience(data.audience);
    if (audience === section.audience) return null;
    section.audience = audience;
    return {action: "updated", label: label(section), summary: `Section "${label(section)}" is now for ${audience === "staff" ? "staff" : "the editors only"}`, notice: true};
  }),

  deleteSection: edits((_context, page, data) => {
    const section = sectionIn(page, data.sectionId);
    section.deletedAt = Date.now();
    return {action: "deleted", label: label(section), summary: `Section "${label(section)}" deleted from the About page (can be brought back for ${RESTORE_DAYS} days)`, notice: true};
  }),

  restoreSection: edits((_context, page, data) => {
    const section = sectionIn(page, data.sectionId, true);
    // Its tab may be gone: it comes back in the first one.
    if (!page.setup.tabs.some((tab) => tab.id === section.tab)) section.tab = page.setup.tabs[0].id;
    section.order = Math.max(-1, ...inOrder(page.sections, section.tab).map((item) => item.order)) + 1;
    section.deletedAt = null;
    return {action: "restored", label: label(section), summary: `Section "${label(section)}" brought back on the About page`};
  }),

  addTab: edits((_context, page, data) => {
    const title = readTitle(data.title);
    page.setup.tabs.push({id: `t${newId()}`, title, hidden: false});
    return {action: "created", label: title.en || title.fr, summary: `Tab "${title.en || title.fr}" added to the About page`};
  }),

  changeTab: edits((_context, page, data) => {
    const index = tabIn(page, data.tabId);
    const tab = page.setup.tabs[index];
    if (data.title !== undefined) tab.title = readTitle(data.title);
    if (typeof data.hidden === "boolean") tab.hidden = data.hidden;
    if (data.move) page.setup.tabs = moved(page.setup.tabs, index, data.move);
    return null;
  }),

  deleteTab: edits((_context, page, data) => {
    const index = tabIn(page, data.tabId);
    const tab = page.setup.tabs[index];
    if (inOrder(page.sections, tab.id).length) throw new AboutError("ZPLT-ABT-015", "This tab still has sections. Move or delete them first.", "failed-precondition");
    if (page.setup.tabs.length === 1) throw new AboutError("ZPLT-ABT-016", "The page needs at least one tab.", "failed-precondition");
    page.setup.tabs.splice(index, 1);
    return {action: "deleted", label: tab.title.en || tab.title.fr, summary: `Tab "${tab.title.en || tab.title.fr}" deleted from the About page`};
  }),

  /** The whole page on or off for staff. Nothing is lost: the editors go on writing. */
  switchPage: async (context, data) => {
    if (!context.administrator) throw refuse();
    return edits((_context, page) => {
      const off = data.on !== true;
      if (page.setup.off === off) return null;
      page.setup.off = off;
      return {action: "updated", label: "About page", summary: `The About page is switched ${off ? "off: staff no longer see it" : "on for staff"}`, notice: true};
    })(context, data);
  },

  /** Who can be named: active people who may not write yet. A membership does not always carry the name, the user does. */
  people: async (context) => {
    if (!context.administrator) throw refuse();
    const db = getFirestore();
    const members = await db.collection("organizationMemberships").where("organizationId", "==", context.organizationId).where("active", "==", true).limit(500).get();
    const uids = members.docs.filter((item) => !["org_owner", "org_admin"].includes(item.get("role"))).map((item) => String(item.get("userId")));
    const chunks = Array.from({length: Math.ceil(uids.length / 30)}, (_, index) => uids.slice(index * 30, index * 30 + 30));
    const found = await Promise.all(chunks.map((chunk) => db.collection("users").where(FieldPath.documentId(), "in", chunk).select("displayName", "firstName", "lastName", "email").get()));
    return {people: found.flatMap((users) => users.docs.map((user) => ({uid: user.id, name: nameOf(user.data())}))).filter((person) => person.name).sort((a, b) => a.name.localeCompare(b.name))};
  },

  setEditors: async (context, data) => {
    if (!context.administrator) throw refuse();
    const uids = [...new Set(Array.isArray(data.uids) ? data.uids : [])].filter((uid): uid is string => typeof uid === "string" && ID.test(uid));
    if (uids.length > LIMITS.editors) throw new AboutError("ZPLT-ABT-017", "At most {max} people can be named.", "invalid-argument", {max: LIMITS.editors});
    const db = getFirestore();
    const people = uids.length ? await db.getAll(...uids.map((uid) => db.doc(`organizationMemberships/${uid}_${context.organizationId}`)), ...uids.map((uid) => db.doc(`users/${uid}`))) : [];
    const editors = uids.map((uid, index) => {
      if (people[index].get("active") !== true) throw new AboutError("ZPLT-ABT-018", "Only people of your organization can be named.");
      const user = people[index + uids.length].data() ?? {};
      return {uid, name: nameOf(user)};
    });
    return edits((_context, page) => {
      page.setup.editors = editors;
      return {action: "updated", label: "Editors", summary: `People who may change the About page: ${editors.map((editor) => editor.name).join(", ") || "owners and administrators only"}`.slice(0, 500), notice: true};
    })(context, data);
  },

  addPhoto: async (context, data) => {
    const section = await context.organization.collection("aboutSections").doc(typeof data.sectionId === "string" && ID.test(data.sectionId) ? data.sectionId : "-").get();
    if (!section.exists) throw gone();
    const picture = readPhoto(data.photo, PHOTO_MAX_BYTES);
    if (!picture) throw new AboutError("ZPLT-ABT-019", "The photo could not be saved. Use a JPEG, PNG or WebP picture of at most 1 MB.");
    const file = photoFile(section.id, newId(), picture.contentType.split("/")[1]);
    await getStorage().bucket().file(photoPath(context.organizationId, file)).save(picture.bytes, {
      contentType: picture.contentType, resumable: false, metadata: {cacheControl: "private, max-age=31536000, immutable"},
    });
    return {file};
  },

  versions: async (context, data) => {
    const versions = await context.organization.collection("aboutVersions").where("sectionId", "==", String(data.sectionId)).get();
    return {versions: versions.docs.map((doc) => doc.data()).sort((a, b) => Number(b.version) - Number(a.version))};
  },
};

/** A role in one of the organization's schools (EduCore) makes a plain member staff here. */
async function hasSchoolRole(organizationId: string, uid: string): Promise<boolean> {
  const home = await educoreHome(organizationId);
  if (!home) return false;
  const schools = await home.tenant.collection("schools").select().get();
  if (schools.empty) return false;
  return (await home.db.getAll(...schools.docs.map((school) => school.ref.collection("staff").doc(uid)))).some((person) => rolesOf(person).length > 0);
}

export async function runAboutPageAction(request: CallableRequest<unknown>): Promise<unknown> {
  const data = (request.data ?? {}) as Data;
  const organizationId = typeof data.organizationId === "string" && ID.test(data.organizationId) ? data.organizationId : "";
  const op = String(data.op);
  const action = Object.prototype.hasOwnProperty.call(ACTIONS, op) ? ACTIONS[op] : null;
  if (!organizationId || (!action && op !== "read" && op !== "photo")) throw new HttpsError("invalid-argument", "Unknown action.");
  const organization = getFirestore().collection("organizations").doc(organizationId);
  try {
    const [caller, found] = await Promise.all([
      loadOrganizationCaller(request, organizationId, ORGANIZATION_ROLE_RANK.org_member, "You are not a member of this organization."),
      organization.get(),
    ]);
    const status = found.get("status") ?? (found.get("active") === false ? "suspended" : "active");
    if (!found.exists || (!caller.isPlatformAdmin && status !== "active" && status !== "onboarding")) {
      throw new AboutError("ZPLT-ABT-020", "This organization is not active.", "failed-precondition");
    }
    const rank = ORGANIZATION_ROLE_RANK[caller.role] ?? 0;
    const administrator = caller.isPlatformAdmin || rank >= ORGANIZATION_ROLE_RANK.org_admin;

    if (!action) {
      if (!caller.isPlatformAdmin && rank < ORGANIZATION_ROLE_RANK.org_staff && !await hasSchoolRole(organizationId, caller.uid)) {
        throw new AboutError("ZPLT-ABT-021", "This page is for the staff of the organization.", "permission-denied");
      }
      const view = await staffRef(organization).get();
      if (op === "read") return {view: view.data() ?? null};
      // Only photos on the page: never one of a draft.
      const onPage = ((view.get("tabs") ?? []) as {sections: {content: Section["draft"]}[]}[])
        .flatMap((tab) => tab.sections.flatMap((section) => filesOf(section.content)));
      const file = onPage.find((name) => name === data.file);
      if (!file) throw gone();
      const [bytes] = await getStorage().bucket().file(photoPath(organizationId, file)).download();
      return {photo: `data:image/${file.split(".").pop()};base64,${bytes.toString("base64")}`};
    }

    if (!administrator) {
      const editors = ((await setupRef(organization).get()).get("editors") ?? []) as {uid: string}[];
      if (!editors.some((editor) => editor.uid === caller.uid)) throw refuse();
    }
    return await action({organizationId, caller, organization, administrator}, data);
  } catch (error) {
    if (error instanceof AboutError) throw new HttpsError(error.code, `${error.message} (${error.id})`, {id: error.id, template: error.template, params: error.params});
    throw error;
  }
}

export const aboutPageAction = onCall({region: "us-central1", memory: "512MiB", timeoutSeconds: 60}, runAboutPageAction);
