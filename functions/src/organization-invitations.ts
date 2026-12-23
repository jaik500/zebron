import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { canHandleInvitation } from './organization-invitation-roles';
import { OrganizationInvitationRecord } from './organization-invitation.types';
import { isPlatformAdministrator } from './platform-admin-authorization';

import {
  advanceOnboarding,
  assertCurrentOnboardingStep,
  type OrganizationOnboardingTransitionState,
} from './organization-onboarding-transition';


const millis = (value: unknown): number | null =>
  typeof (value as { toMillis?: unknown } | null | undefined)?.toMillis === 'function' ?
    (value as { toMillis: () => number }).toMillis() :
    value instanceof Date ? value.getTime() : null;

/**
 * An organization's invitations, newest first, for its managers and above
 * and platform administrators. `canManage` says whether the caller may
 * resend or cancel each one (roles below their own).
 */
export const getOrganizationInvitations = onCall(
  {
    region: 'us-central1',
  },
  async (request) => {
    const uid = request.auth?.uid;
    if (!uid) {
      throw new HttpsError('unauthenticated', 'You must be signed in.');
    }

    const data = (request.data ?? {}) as Record<string, unknown>;
    const organizationId = typeof data.organizationId === 'string' ? data.organizationId.trim() : '';
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(organizationId)) {
      throw new HttpsError('invalid-argument', 'Organization ID is required.');
    }

    const db = getFirestore();
    const [membership, isAdmin] = await Promise.all([
      db.doc(`organizationMemberships/${uid}_${organizationId}`).get(),
      isPlatformAdministrator(request),
    ]);
    const role = membership.get('active') === true ? membership.get('role') : null;
    if (!isAdmin && !canHandleInvitation(role, 'org_member')) {
      throw new HttpsError(
        'permission-denied',
        'Only organization owners, administrators and managers can see invitations.',
      );
    }

    const snapshot = await db
      .collection('organizationInvitations')
      .where('organizationId', '==', organizationId)
      .get();

    const invitations = snapshot.docs.map((document) => {
      const invitation = document.data() as OrganizationInvitationRecord;
      return {
        id: document.id,
        organizationId,
        email: invitation.email,
        normalizedEmail: invitation.normalizedEmail,
        role: invitation.role,
        status: invitation.status,
        createdAtMillis: millis(invitation.createdAt),
        expiresAtMillis: millis(invitation.expiresAt),
        canManage: isAdmin || canHandleInvitation(role, invitation.role),
      };
    });
    invitations.sort((one, other) => (other.createdAtMillis ?? 0) - (one.createdAtMillis ?? 0));

    return {
      invitations,
    };
  },
);

/**
 * Complete the Invite Team onboarding step.
 *
 * Invitations are optional, so an organization
 * may continue without inviting additional users.
 */

export const completeOrganizationInviteMembersStep = onCall(
  {
    region: 'us-central1',
  },
  async (request) => {
    if (!request.auth?.uid) {
      throw new HttpsError('unauthenticated', 'Authentication is required.');
    }

    const organizationId = request.data?.organizationId;

    if (typeof organizationId !== 'string' || !organizationId.trim()) {
      throw new HttpsError('invalid-argument', 'organizationId is required.');
    }

    const normalizedOrganizationId = organizationId.trim();

    const callerUid = request.auth.uid;

    const db = getFirestore();

    const organizationRef = db.collection('organizations').doc(normalizedOrganizationId);

    const membershipRef = db
      .collection('organizationMemberships')
      .doc(`${callerUid}_${normalizedOrganizationId}`);

    const onboardingRef = db.collection('organizationOnboarding').doc(normalizedOrganizationId);

    const result = await db.runTransaction(async (transaction) => {
      const [organizationSnapshot, membershipSnapshot, onboardingSnapshot] = await Promise.all([
        transaction.get(organizationRef),
        transaction.get(membershipRef),
        transaction.get(onboardingRef),
      ]);

      if (!organizationSnapshot.exists) {
        throw new HttpsError('not-found', 'Organization not found.');
      }

      const organization = organizationSnapshot.data();

      if (organization?.status !== 'onboarding') {
        throw new HttpsError(
          'failed-precondition',
          'The organization is not currently onboarding.',
        );
      }

      if (!membershipSnapshot.exists) {
        throw new HttpsError('permission-denied', 'You are not a member of this organization.');
      }

      const membership = membershipSnapshot.data();

      if (membership?.active !== true) {
        throw new HttpsError('permission-denied', 'Your organization membership is not active.');
      }

      if (membership.role !== 'org_owner' && membership.role !== 'org_admin') {
        throw new HttpsError(
          'permission-denied',
          'Only an organization owner or administrator can complete onboarding.',
        );
      }

      if (!onboardingSnapshot.exists) {
        throw new HttpsError(
          'failed-precondition',
          'Organization onboarding has not been initialized.',
        );
      }

      const onboarding = onboardingSnapshot.data() as OrganizationOnboardingTransitionState;

      assertCurrentOnboardingStep(onboarding, 'invite_members');

      const now = FieldValue.serverTimestamp();

      const transition = advanceOnboarding(onboarding);

      transaction.update(onboardingRef, {
        completedSteps: transition.completedSteps,

        currentStep: transition.currentStep,

        status: transition.status,

        ...(transition.isComplete
          ? {
              completedAt: now,
            }
          : {
              completedAt: null,
            }),

        updatedAt: now,
      });

      return {
        organizationId: normalizedOrganizationId,

        currentStep: transition.currentStep,

        completedSteps: transition.completedSteps,

        status: transition.status,

        isComplete: transition.isComplete,
      };
    });

    return {
      success: true,
      ...result,
    };
  },
);
