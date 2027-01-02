/* eslint-disable max-len */
/**
 * educoreAction (ZEB-EDU-ARC-001 section 4): every change in the school
 * application. Browsers read the organization's data home directly (rules in
 * the zebron-pos repository) and never write there.
 *
 *   createSchool                                               the organization's owner
 *   saveSchool, saveScale, saveYear, setYear, saveSubject,
 *   saveClass, deleteClass, people, saveStaff, removeStaff     owner, head      (educore-school.ts)
 *   savePupil, movePupil, leavePupil, checkPupils, importPupils owner, head, registrar (educore-pupils.ts)
 *   saveFees, recordPayment, cancelPayment, saveDiscount       owner, bursar    (educore-fees.ts)
 *   saveMarks (with the remarks)                               owner, head, and teachers in their subjects (educore-marks.ts)
 *   saveParts, closeTerm, reopenTerm                           owner, head      (educore-marks.ts)
 *   saveComments, publishCards                                 owner, head      (educore-cards.ts)
 *   saveHome, saveImage, sumResults                            owner, head      (educore-home.ts)
 *   sumFees                                                    owner, head, bursar (educore-home.ts)
 *   saveHours, saveDate, addDaysOff, saveAnnouncement, deleteAnnouncement,
 *   saveClub, saveBook, deleteBook                             owner, head, registrar (educore-life.ts)
 *   clubMembers, changeMember                                  the same, and the person in charge of the club
 *   pupilLinks, waitingLinks, saveGuardian, inviteGuardian,
 *   confirmLinks, limitLink, recordAgreement                   owner, head, registrar (educore-links.ts)
 *   savePortals, showCards, previewPortal                      owner, head (educore-links.ts, educore-portal.ts)
 *
 * No email or SMS is ever sent.
 */
import "../firebase-admin";

import {CallableRequest, HttpsError, onCall} from "firebase-functions/v2/https";
import {isDemoOrganization} from "../demo/demo-core";
import {isProduction} from "../environment";
import {ORGANIZATION_ROLE_RANK, loadOrganizationCaller} from "../organization-caller";
import {CARD_ACTIONS} from "./educore-cards";
import {Data, EducoreError, refuseRole} from "./educore-core";
import {FEE_ACTIONS} from "./educore-fees";
import {HOME_ACTIONS} from "./educore-home";
import {LIFE_ACTIONS} from "./educore-life";
import {LINK_ACTIONS} from "./educore-links";
import {MARK_ACTIONS} from "./educore-marks";
import {PREVIEW_ACTIONS} from "./educore-portal";
import {PUPIL_ACTIONS} from "./educore-pupils";
import {SCHOOL_ACTIONS, createSchool} from "./educore-school";
import {ID, educoreHome, gone, id, rolesOf} from "./educore-store";

/** Also for the example school of the demo (demo/demo-educore.ts). */
export const EDUCORE_ACTIONS = {...SCHOOL_ACTIONS, ...PUPIL_ACTIONS, ...FEE_ACTIONS, ...MARK_ACTIONS, ...CARD_ACTIONS, ...HOME_ACTIONS, ...LIFE_ACTIONS, ...LINK_ACTIONS, ...PREVIEW_ACTIONS};

export async function runEducoreAction(request: CallableRequest<unknown>): Promise<Data> {
  const data = (request.data ?? {}) as Data;
  const organizationId = typeof data.organizationId === "string" && ID.test(data.organizationId) ? data.organizationId : "";
  const op = String(data.op);
  const action = Object.prototype.hasOwnProperty.call(EDUCORE_ACTIONS, op) ? EDUCORE_ACTIONS[op] : null;
  if (!organizationId || (!action && op !== "createSchool")) throw new HttpsError("invalid-argument", "Unknown action.");
  if (!request.auth) throw new HttpsError("unauthenticated", "You must be signed in.");
  try {
    const [caller, home] = await Promise.all([
      loadOrganizationCaller(request, organizationId, ORGANIZATION_ROLE_RANK.org_member, "You are not a member of this organization."),
      educoreHome(organizationId),
    ]);
    // Not released: in production only Zebron's administrators try it, with invented pupils. The demo school is open to those who may enter the demo.
    if (isProduction() && !caller.isPlatformAdmin && !isDemoOrganization(organizationId)) {
      throw new EducoreError("ZEDU-ACC-005", "This application is a preview for Zebron's administrators only.", "permission-denied");
    }
    // Zebron's own administrators have no access to a school without a role in it.
    if (!caller.role) throw refuseRole();
    if (!home) throw new EducoreError("ZEDU-ACC-001", "This application is not switched on for this organization.", "failed-precondition");
    const organizationOwner = caller.role === "org_owner";
    if (!action) {
      if (!organizationOwner) throw refuseRole();
      return await createSchool(home, caller, data);
    }
    const school = home.tenant.collection("schools").doc(id(data.schoolId));
    const [found, person] = await home.db.getAll(school, school.collection("staff").doc(caller.uid));
    const roles = organizationOwner ? ["owner" as const] : rolesOf(person);
    if (!roles.length) throw refuseRole();
    if (!found.exists) throw gone();
    return await action({home, caller, school, schoolData: found.data() ?? {}, roles}, data);
  } catch (error) {
    if (error instanceof EducoreError) throw new HttpsError(error.code, `${error.message} (${error.id})`, {id: error.id, template: error.template, params: error.params});
    throw error;
  }
}

export const educoreAction = onCall({region: "us-central1", memory: "512MiB", timeoutSeconds: 60}, runEducoreAction);
