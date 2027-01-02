/* eslint-disable max-len */

// Initialize Firebase Admin before importing modules that use Firebase services.
import "./firebase-admin";
import "./global-options";

import {
  onCall,
  HttpsError,
  CallableRequest,
} from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import {getAuth} from "firebase-admin/auth";
import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {randomUUID} from "node:crypto";
import Stripe from "stripe";
import {
  provisionOrganization as provisionOrganizationFunction,
} from "./organization-provisioning";

import {
  createOrganizationInvitation,
} from "./organization-invitation-create";

import {
  getOrganizationInvitations,
  completeOrganizationInviteMembersStep,
} from "./organization-invitations";

import { completeOrganizationFirstQuestion } from "./organization-onboarding-first-question";
import {
  suspendOrganization,
  reactivateOrganization,
  archiveOrganization,
  restoreOrganization,
  repairOrganizationApplicationRequestStatus,
  repairOrganizationApplicationProvisioning,
} from "./organization-lifecycle";

import {
  completeOrganizationConfiguration,
} from "./organization-onboarding-configuration";
import { recordEmailUsage } from "./email-usage";
import { cleanAttachments, cleanEmailHtml, emailDocument } from "./mail-content";
import { tooFastToBeHuman, visitorKey, withinHourlyLimit } from "./form-guard";
import { platformMailboxSender } from "./inbound-email";
import { isPlatformAdministrator } from "./platform-admin-authorization";
import { deleteReviewsOf } from "./reviews";
import { forgetLadderPlayer } from "./ladder-store";
import { forgetShopCustomer } from "./shop-orders/shop-orders";
import { checkQuizPointsSettled, forgetQuizPlayer } from "./weekly-quiz";
import { isPlatformAdminProfile } from "./user-claims";
import { cleanWhatsAppNumber, whatsappNumberOf } from "./push-notifications";


/**
 * Resend configuration.
 *
 * The API key is stored in Firebase Secret Manager.
 * It is never exposed to the Angular application.
 */
import {resendFetch} from "./environment";
const RESEND_API_URL = "https://api.resend.com/emails";
const ZEBRON_FROM_EMAIL = "Zebron <noreply@zebron.org>";

const db = getFirestore();
const auth = getAuth();

interface UpdateUserRequest {
  uid: string;
  profile: Record<string, unknown>;
}

interface UpdateUserResponse {
  success: boolean;
  uid: string;
}

interface DeleteUserRequest {
  uid: string;
}

interface DeleteUserResponse {
  success: boolean;
  uid: string;
}

type PlatformRole =
  | "platform-admin"
  | "platform-operator"
  | "platform-support"
  | "platform-auditor";

const PLATFORM_ROLES: readonly PlatformRole[] = [
  "platform-admin",
  "platform-operator",
  "platform-support",
  "platform-auditor",
];

/**
 * Determines whether a value is a recognized platform role.
 *
 * @param value The role value to validate.
 * @returns True when the value is a supported platform role.
 */
function isPlatformRole(
  value: string | undefined,
): value is PlatformRole {
  return (
    value !== undefined &&
    PLATFORM_ROLES.includes(
      value as PlatformRole,
    )
  );
}

/**
 * Return the initialized Firestore instance.
 *
 * @return {FirebaseFirestore.Firestore} Firestore database instance.
 */
function getDb() {
  return getFirestore();
}


/**
 * Require the authenticated caller to be a platform administrator.
 *
 * Canonical:
 *   platformRole == "platform-admin"
 *
 * Temporary migration fallback:
 *   role == "admin"
 *
 * The legacy role is only honored when platformRole
 * has not yet been established.
 */
async function requireAdmin(
  request: CallableRequest<unknown>,
): Promise<{
  uid: string;
  email?: string;
}> {
  /**
   * Firebase Authentication must be present.
   */
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "You must be signed in as an administrator.");
  }

  const uid = request.auth.uid;

  /**
   * Load the Zebron Firestore profile.
   */
  const profile = await getDb().collection("users").doc(uid).get();

  if (!profile.exists) {
    throw new HttpsError("permission-denied", "Administrator profile could not be found.");
  }

  const profileData = profile.data();

  /*
   * One definition of a platform administrator for every function:
   * platformRole "platform-admin", or the legacy role "admin" when
   * platformRole is absent (platform-admin-authorization.ts).
   */
  if (!(await isPlatformAdministrator(request))) {
    throw new HttpsError(
      "permission-denied",
      "Only platform administrators can do this.",
    );
  }

  return {
    uid,
    email: typeof profileData?.["email"] === "string" ? profileData["email"] : undefined,
  };
}

/**
 * Create a new Firebase Authentication user and
 * corresponding Firestore user profile.
 *
 * This function is intended for administrator use.
 */
export const createUser = onCall(
  {
    region: "us-central1",
  },
  async (request) => {
    /**
     * Verify that the caller is authenticated.
     */
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "You must be authenticated to create a user.");
    }

    const adminUid = request.auth.uid;

    /**
     * Retrieve the administrator's Firestore profile.
     */
    const adminProfile = await getDb().collection("users").doc(adminUid).get();

    if (!adminProfile.exists) {
      throw new HttpsError("permission-denied", "Administrator profile could not be found.");
    }

    /*
     * Same platform administrator check as every other function
     * (platform-admin-authorization.ts).
     */
    if (!(await isPlatformAdministrator(request))) {
      throw new HttpsError(
        "permission-denied",
        "Only platform administrators can create users.",
      );
    }

    /**
     * Extract submitted user information.
     */
    const data = request.data as {
  email?: unknown;
  password?: unknown;
  displayName?: unknown;
  role?: unknown;
  platformRole?: unknown;
};

    const email = clean(data.email);

    const password =
      typeof data.password === "string"
        ? data.password
        : undefined;

    const displayName =
      clean(data.displayName);

    const legacyRole =
      clean(data.role);

    const requestedPlatformRole =
      clean(data.platformRole);

    /**
     * Resolve the canonical platform role.
     *
     * New callers should provide platformRole.
     *
     * The legacy role is supported temporarily:
     *
     *   admin -> platform-admin
     *   user  -> no platform role
     */
    let platformRole: PlatformRole | null = null;

    if (requestedPlatformRole) {
      if (
        !isPlatformRole(
          requestedPlatformRole,
        )
      ) {
        throw new HttpsError(
          "invalid-argument",
          "Invalid platform role.",
        );
      }

      platformRole =
        requestedPlatformRole;
    } else if (
      legacyRole === "admin"
    ) {
      platformRole =
        "platform-admin";
    } else if (
      legacyRole &&
      legacyRole !== "user"
    ) {
      throw new HttpsError(
        "invalid-argument",
        "Invalid legacy user role.",
      );
    }

    let firebaseUser;

    try {
      /**
       * Create the Firebase Authentication account.
       */
      firebaseUser = await auth.createUser({
        email,
        password,
        displayName,
      });
    } catch (error: unknown) {
      const errorCode = getErrorCode(error);

      logger.error("Failed to create Firebase user.", {
        errorCode,
        email,
      });

      if (errorCode === "auth/email-already-exists") {
        throw new HttpsError("already-exists", "A user with this email already exists.");
      }

      throw new HttpsError("internal", "Unable to create the user account.");
    }

    try {
      /**
       * Create the corresponding Firestore profile.
       *
       * Optional fields are only included when
       * they contain actual values. This prevents
       * Firestore from receiving undefined values.
       */
      const userProfile: Record<string, unknown> = {
        uid: firebaseUser.uid,

        email,

        platformRole,

        createdAt: FieldValue.serverTimestamp(),

        updatedAt: FieldValue.serverTimestamp(),
      };

      if (displayName) {
        userProfile["displayName"] = displayName;
      }

      await getDb().collection("users").doc(firebaseUser.uid).set(userProfile);
    } catch (error: unknown) {
      logger.error("Failed to create Firestore user profile.", {
        error,
        uid: firebaseUser.uid,
        email,
      });

      /**
       * If the Firestore profile cannot be created,
       * remove the Firebase Authentication account
       * so we do not leave an incomplete user behind.
       */
      try {
        await auth.deleteUser(firebaseUser.uid);
      } catch (deleteError: unknown) {
        logger.error("Failed to roll back Firebase user after Firestore failure.", {
          deleteError,
          uid: firebaseUser.uid,
        });
      }

      throw new HttpsError("internal", "Unable to complete user creation.");
    }

    /**
     * Log the successful user creation.
     */
    logger.info("Administrator created a new Zebron user.", {
      adminUid,
      createdUserUid: firebaseUser.uid,
      email,
      platformRole,
    });

    /**
     * Return the newly created account information.
     */
    return {
      success: true,
      uid: firebaseUser.uid,
      email,
      platformRole,
    };
  },
);

/**
 * Platform roles an administrator may assign with updateUser: the
 * platform roles, or "user" (no platform role), which self-registration
 * also uses.
 *
 * @param {string} value Requested platform role.
 * @return {boolean} Whether the role can be assigned.
 */
function isAssignablePlatformRole(value: string): boolean {
  return value === "user" || isPlatformRole(value);
}

/**
 * Whether a platform administrator other than the given user exists.
 * Counts both platformRole "platform-admin" and legacy role "admin"
 * accounts that have no platformRole.
 *
 * @param {string} excludedUserId User being demoted.
 * @return {Promise<boolean>} True when another administrator remains.
 */
async function hasAnotherPlatformAdministrator(excludedUserId: string): Promise<boolean> {
  const users = getDb().collection("users");
  const [canonical, legacy] = await Promise.all([
    users.where("platformRole", "==", "platform-admin").limit(5).get(),
    users.where("role", "==", "admin").limit(50).get(),
  ]);

  return [...canonical.docs, ...legacy.docs].some(
    (document) => document.id !== excludedUserId && isPlatformAdminProfile(document.data()),
  );
}

/**
 * Update an existing Zebron user.
 *
 * This operation is restricted to administrators.
 *
 * Only known profile fields and valid platform roles are accepted.
 * Administrators cannot remove their own access or demote the last
 * platform administrator, and email changes also update sign-in.
 */
export const updateUser = onCall(
  {
    region: "us-central1",
  },
  async (request): Promise<UpdateUserResponse> => {
    const admin = await requireAdmin(request);

    const data = request.data as UpdateUserRequest | undefined;

    if (!data || typeof data.uid !== "string" || !data.uid.trim()) {
      throw new HttpsError(
        "invalid-argument",
        "A valid user ID is required.",
      );
    }

    if (!data.profile || typeof data.profile !== "object") {
      throw new HttpsError(
        "invalid-argument",
        "A valid user profile is required.",
      );
    }

    const userId = data.uid.trim();

    /*
     * Only the profile fields the admin Users page edits can be changed
     * here (see the User model). Authorization fields other than
     * platformRole (role, ids, timestamps) are always set by the backend.
     * Unknown fields are ignored.
     */
    const editableTextFields = new Set([
      "displayName",
      "email",
      "firstName",
      "lastName",
      "preferredName",
      "phone",
      "countryOfOrigin",
      "currentCountry",
      "city",
      "state",
      "postalCode",
      "preferredLanguage",
      "bio",
      "website",
      "photoUrl",
    ]);
    const MAX_FIELD_LENGTH = 5000;

    const updates: Record<string, unknown> = {};
    const ignoredFields: string[] = [];

    for (const [field, value] of Object.entries(data.profile)) {
      if (value === undefined) {
        continue;
      }

      if (field === "platformRole") {
        if (typeof value !== "string" || !isAssignablePlatformRole(value)) {
          throw new HttpsError(
            "invalid-argument",
            "Invalid platform role.",
          );
        }
        updates["platformRole"] = value;
        continue;
      }

      if (!editableTextFields.has(field)) {
        ignoredFields.push(field);
        continue;
      }

      if (value !== null && typeof value !== "string") {
        throw new HttpsError(
          "invalid-argument",
          `The field "${field}" must be text.`,
        );
      }

      if (typeof value === "string" && value.length > MAX_FIELD_LENGTH) {
        throw new HttpsError(
          "invalid-argument",
          `The field "${field}" is too long.`,
        );
      }

      updates[field] = field === "email" && typeof value === "string" ?
        value.trim().toLowerCase() :
        value;
    }

    if (ignoredFields.length) {
      logger.warn("updateUser ignored fields that cannot be edited.", {
        adminUid: admin.uid,
        targetUserUid: userId,
        ignoredFields,
      });
    }

    if (Object.keys(updates).length === 0) {
      throw new HttpsError(
        "invalid-argument",
        "No editable user fields were supplied.",
      );
    }

    const userReference = getDb()
      .collection("users")
      .doc(userId);

    const existingUser = await userReference.get();

    if (!existingUser.exists) {
      throw new HttpsError(
        "not-found",
        "The requested user could not be found.",
      );
    }

    const existingData = existingUser.data() ?? {};

    /*
     * Removing platform administrator access.
     *
     * - Administrators cannot remove their own access (ask another admin).
     * - The last platform administrator cannot be demoted, so the admin
     *   area can never be left without anyone who can manage it.
     * - The legacy role "admin" is cleared at the same time, so neither
     *   the app nor any older check still treats the user as an admin.
     */
    const wasAdmin = isPlatformAdminProfile(existingData);
    const staysAdmin = isPlatformAdminProfile({...existingData, ...updates});

    if (wasAdmin && !staysAdmin) {
      if (userId === admin.uid) {
        throw new HttpsError(
          "failed-precondition",
          "You cannot remove your own administrator access. Ask another platform administrator.",
        );
      }

      if (!(await hasAnotherPlatformAdministrator(userId))) {
        throw new HttpsError(
          "failed-precondition",
          "This is the last platform administrator. Make someone else a platform administrator first.",
        );
      }

      if (existingData["role"] === "admin") {
        updates["role"] = "user";
      }
    }

    /*
     * Keep the sign-in email and the profile email the same. The sign-in
     * account is changed first, so a rejected address (already used,
     * invalid) leaves the profile unchanged.
     */
    const newEmail = updates["email"];
    const currentEmail = typeof existingData["email"] === "string" ?
      existingData["email"].trim().toLowerCase() :
      "";

    if (typeof newEmail === "string" && newEmail !== currentEmail) {
      if (!newEmail) {
        throw new HttpsError(
          "invalid-argument",
          "An email address is required.",
        );
      }

      try {
        await getAuth().updateUser(userId, {email: newEmail});
      } catch (error: unknown) {
        const code = (error as {code?: string})?.code;

        if (code === "auth/email-already-exists") {
          throw new HttpsError(
            "already-exists",
            "Another account already uses this email address.",
          );
        }

        if (code === "auth/invalid-email") {
          throw new HttpsError(
            "invalid-argument",
            "The email address is not valid.",
          );
        }

        if (code !== "auth/user-not-found") {
          logger.error("Failed to update the sign-in email.", {
            error,
            adminUid: admin.uid,
            targetUserUid: userId,
          });

          throw new HttpsError(
            "internal",
            "Unable to update the sign-in email.",
          );
        }
      }
    }

    updates["updatedAt"] = FieldValue.serverTimestamp();

    try {
      await userReference.update(updates);
    } catch (error: unknown) {
      logger.error("Failed to update Zebron user.", {
        error,
        adminUid: admin.uid,
        targetUserUid: userId,
      });

      throw new HttpsError(
        "internal",
        "Unable to update the user.",
      );
    }

    logger.info("Administrator updated a Zebron user.", {
      adminUid: admin.uid,
      targetUserUid: userId,
      updatedFields: Object.keys(updates).filter(
        (field) => field !== "updatedAt",
      ),
    });

    return {
      success: true,
      uid: userId,
    };
  },
);

/**
 * Delete a Zebron user.
 *
 * This removes:
 *
 * 1. The Firebase Authentication account.
 * 2. The corresponding Firestore user profile.
 *
 * This operation is restricted to administrators.
 */
export const deleteUser = onCall(
  {
    region: "us-central1",
  },
  async (request): Promise<DeleteUserResponse> => {
    const admin = await requireAdmin(request);

    const data = request.data as DeleteUserRequest | undefined;

    if (!data || typeof data.uid !== "string" || !data.uid.trim()) {
      throw new HttpsError(
        "invalid-argument",
        "A valid user ID is required.",
      );
    }

    const userId = data.uid.trim();

    /**
     * Prevent an administrator from deleting their own account.
     */
    if (userId === admin.uid) {
      throw new HttpsError(
        "failed-precondition",
        "Administrators cannot delete their own account.",
      );
    }

    const userReference = getDb()
      .collection("users")
      .doc(userId);

    const existingUser = await userReference.get();

    if (!existingUser.exists) {
      throw new HttpsError(
        "not-found",
        "The requested user could not be found.",
      );
    }

    // Prize points of the weekly quiz are money Zebron owes: they are settled first.
    await checkQuizPointsSettled(userId);

    try {
      /**
       * What they wrote in reviews goes first, so nothing stays public under
       * their name; if it fails the account is still there to try again.
       */
      await deleteReviewsOf(userId);
      await forgetQuizPlayer(userId);
      await forgetLadderPlayer(userId);
      await forgetShopCustomer(userId);

      /**
       * Delete the Firebase Authentication account.
       */
      await auth.deleteUser(userId);

      /**
       * Delete the corresponding Firestore profile.
       */
      await userReference.delete();
    } catch (error: unknown) {
      logger.error("Failed to delete Zebron user.", {
        error,
        adminUid: admin.uid,
        targetUserUid: userId,
      });

      throw new HttpsError(
        "internal",
        "Unable to delete the user.",
      );
    }

    logger.info("Administrator deleted a Zebron user.", {
      adminUid: admin.uid,
      targetUserUid: userId,
    });

    return {
      success: true,
      uid: userId,
    };
  },
);

/**
 * Send a password-reset email for an existing user.
 *
 * Only authenticated administrators may use this function.
 *
 * The administrator never sees or handles the user's password.
 * Firebase generates the secure password-reset link and Resend
 * delivers it to the user's email address.
 */
export const resetUserPassword = onCall(
  {
    region: "us-central1",

    // Allow this function to access the Resend API key.
    secrets: ["RESEND_API_KEY"],
  },

  async (request) => {
    /**
     * Verify that the caller is an authenticated administrator.
     */
    const admin = await requireAdmin(request);

    /**
     * Read the target Firebase Authentication UID.
     */
    const data = request.data as {
      uid?: unknown;
    };

    const uid = clean(data.uid);

    if (!uid) {
      throw new HttpsError("invalid-argument", "User ID is required.");
    }

    /**
     * Find the target Firebase Authentication account.
     */
    let targetUser;

    try {
      targetUser = await auth.getUser(uid);
    } catch (error: unknown) {
      const errorCode = getErrorCode(error);

      logger.error("Failed to find Firebase user for password reset.", {
        errorCode,
        adminUid: admin.uid,
        uid,
      });

      if (errorCode === "auth/user-not-found") {
        throw new HttpsError("not-found", "The user account could not be found.");
      }

      throw new HttpsError("internal", "Unable to locate the user account.");
    }

    /**
     * The target account must have an email address.
     */
    const targetEmail = targetUser.email?.trim().toLowerCase();

    if (!targetEmail) {
      throw new HttpsError("failed-precondition", "This user does not have an email address.");
    }

    /**
     * Generate Firebase's secure password-reset link.
     *
     * The password itself is never exposed to the administrator.
     */
    let resetLink: string;

    try {
      resetLink = await auth.generatePasswordResetLink(targetEmail);
    } catch (error: unknown) {
      logger.error("Failed to generate password reset link.", {
        error,
        adminUid: admin.uid,
        uid,
      });

      throw new HttpsError("internal", "Unable to generate the password reset link.");
    }

    /**
     * Get the Resend API key from Firebase Secret Manager.
     */
    const apiKey = process.env["RESEND_API_KEY"];

    if (!apiKey) {
      logger.error("RESEND_API_KEY is not configured.");

      throw new HttpsError("failed-precondition", "Email service is not configured.");
    }

    /**
     * Build the password-reset email.
     */
    const subject = "Reset your Zebron password";

    const message = [
      "Hello,",
      "",
      "A password reset was requested for your Zebron account.",
      "",
      "Click the link below to create a new password:",
      "",
      resetLink,
      "",
      "If you did not request a password reset,",
      "you can safely ignore this email.",
      "",
      "Zebron",
    ].join("\n");

    /**
     * Send the password-reset email through Resend.
     */
    try {
      const response = await resendFetch(RESEND_API_URL, {
        method: "POST",

        headers: {
          "Authorization": `Bearer ${apiKey}`,

          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          from: ZEBRON_FROM_EMAIL,

          to: [targetEmail],

          subject,

          text: message,
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        logger.error("Resend failed to send password reset email.", {
          status: response.status,

          result,

          adminUid: admin.uid,

          targetUserUid: uid,

          to: targetEmail,
        });

        throw new HttpsError("internal", "Unable to send the password reset email.");
      }

      await recordEmailUsage("sent", "password_reset");

      /**
       * Record the administrative action.
       *
       * Do NOT store the password-reset link in Firestore.
       */
      await getDb().collection("passwordResetRequests").add({
        userId: uid,

        email: targetEmail,

        requestedBy: admin.uid,

        createdAt: FieldValue.serverTimestamp(),
      });

      /**
       * Log successful delivery.
       *
       * The reset link itself is intentionally
       * never written to the logs.
       */
      logger.info("Password reset email sent successfully.", {
        adminUid: admin.uid,

        targetUserUid: uid,

        email: targetEmail,
      });

      return {
        success: true,

        email: targetEmail,
      };
    } catch (error: unknown) {
      /**
       * Preserve Firebase HttpsErrors.
       */
      if (error instanceof HttpsError) {
        throw error;
      }

      logger.error("Unexpected error while sending password reset email.", {
        error,

        adminUid: admin.uid,

        targetUserUid: uid,

        email: targetEmail,
      });

      throw new HttpsError("internal", "Unable to send the password reset email.");
    }
  },
);

/** Contact form messages one visitor can send per hour. */
const CONTACT_HOURLY_LIMIT = 5;

/**
 * Receive a public contact form submission.
 *
 * The function validates and sanitizes the submitted
 * information before storing it in Firestore.
 */
export const submitContactMessage = onCall(
  {
    region: "us-central1",
  },
  async (request) => {
    const data = request.data as {
      name?: unknown;
      email?: unknown;
      subject?: unknown;
      message?: unknown;
      website?: unknown;
      elapsedMs?: unknown;
      whatsapp?: unknown;
    };

    /**
     * Honeypot protection.
     *
     * Normal users should never populate this field.
     * Bots that populate it receive a successful response
     * without creating a Firestore document.
     */
    if (typeof data.website === "string" && data.website.trim()) {
      return {
        success: true,
      };
    }

    /**
     * Sent faster than a person can type (form-guard.ts): treated like
     * the honeypot, a quiet "success" with nothing saved.
     */
    if (tooFastToBeHuman(data.elapsedMs)) {
      return {
        success: true,
      };
    }

    /**
     * Clean the submitted values.
     */
    const name = typeof data.name === "string" ? data.name.trim() : "";

    const email = typeof data.email === "string" ? data.email.trim().toLowerCase() : "";

    const subject = typeof data.subject === "string" ? data.subject.trim() : "";

    const message = typeof data.message === "string" ? data.message.trim() : "";

    /**
     * Validate the sender's name.
     */
    if (!name) {
      throw new HttpsError("invalid-argument", "Name is required.");
    }

    if (name.length > 100) {
      throw new HttpsError("invalid-argument", "Name is too long.");
    }

    /**
     * Validate the email address.
     */
    if (!email) {
      throw new HttpsError("invalid-argument", "Email is required.");
    }

    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new HttpsError("invalid-argument", "A valid email address is required.");
    }

    /**
     * Validate the subject.
     */
    if (!subject) {
      throw new HttpsError("invalid-argument", "Subject is required.");
    }

    if (subject.length > 200) {
      throw new HttpsError("invalid-argument", "Subject is too long.");
    }

    /**
     * Validate the message.
     */
    if (!message) {
      throw new HttpsError("invalid-argument", "Message is required.");
    }

    if (message.length > 5000) {
      throw new HttpsError("invalid-argument", "Message is too long.");
    }

    /**
     * At most CONTACT_HOURLY_LIMIT messages per visitor (account, or a
     * hash of the network address) per hour. Checked after validation,
     * so typing mistakes don't use up the allowance.
     */
    if (!(await withinHourlyLimit("contact", visitorKey(request), CONTACT_HOURLY_LIMIT))) {
      throw new HttpsError(
        "resource-exhausted",
        "You've sent several messages in the last hour. Please try again later.",
      );
    }

    /**
     * Capture the authenticated user's UID when
     * available. The contact form remains available
     * to public visitors.
     */
    const submittedBy = request.auth?.uid;

    /**
     * Optional WhatsApp number (Admin → Contact shows "Reply on WhatsApp").
     * Signed-in people who saved one on their Notifications page get it
     * without typing it again.
     */
    const whatsappRaw = typeof data.whatsapp === "string" ? data.whatsapp.trim().slice(0, 30) : "";
    let whatsapp = cleanWhatsAppNumber(whatsappRaw);
    if (whatsappRaw && !whatsapp) {
      throw new HttpsError("invalid-argument", "Enter your WhatsApp number with its country code, for example +1 514 555 0101.");
    }
    if (!whatsapp && submittedBy) {
      whatsapp = await whatsappNumberOf(submittedBy).catch(() => "");
    }

    /**
     * Build the Firestore document without
     * undefined values.
     */
    const contactMessage: Record<string, unknown> = {
      name,
      email,
      subject,
      message,

      status: "new",

      createdAt: FieldValue.serverTimestamp(),
    };

    if (submittedBy) {
      contactMessage["submittedBy"] = submittedBy;
    }

    if (whatsapp) {
      contactMessage["whatsapp"] = whatsapp;
    }

    /**
     * Store the contact message.
     */
    try {
      await getDb().collection("contactMessages").add(contactMessage);
    } catch (error: unknown) {
      logger.error("Failed to save contact message.", {
        error,
        email,
      });

      throw new HttpsError("internal", "Unable to receive your message.");
    }

    /**
     * Log successful contact reception.
     */
    logger.info("New Zebron contact message received.", {
      email,
      subject,
      submittedBy,
    });

    return {
      success: true,
    };
  },
);




/**
 * Send a reply from the administrator mailbox.
 *
 * Only authenticated administrators may use this function.
 *
 * The email is sent through Resend using the
 * RESEND_API_KEY Firebase Secret.
 */
export const sendContactReply = onCall(
  {
    region: "us-central1",

    /**
     * Make the Resend API key available to this function.
     */
    secrets: ["RESEND_API_KEY"],
  },
  async (request) => {
    const admin = await requireAdmin(request);

    const data = request.data as {
      messageId?: unknown;
      to?: unknown;
      subject?: unknown;
      message?: unknown;
      /** Formatted version from the composer (cleaned by cleanEmailHtml). */
      html?: unknown;
      /** Files: { filename, content (base64) }[]. */
      attachments?: unknown;
      /** Platform mailbox replying (support, billing...); defaults to the message's own mailbox. */
      mailboxId?: unknown;
    };

    const html = cleanEmailHtml(data.html);
    const attachments = cleanAttachments(data.attachments);

    /**
     * Clean incoming values.
     */
    const messageId = clean(data.messageId);

    const to = clean(data.to)?.toLowerCase();

    const subject = clean(data.subject);

    const message = clean(data.message);

    /**
     * Validate the message ID.
     */
    if (!messageId) {
      throw new HttpsError("invalid-argument", "Message ID is required.");
    }

    /**
     * Validate recipient.
     */
    if (!to || to.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      throw new HttpsError("invalid-argument", "A valid recipient email address is required.");
    }

    /**
     * Validate subject.
     */
    if (!subject) {
      throw new HttpsError("invalid-argument", "Subject is required.");
    }

    if (subject.length > 200) {
      throw new HttpsError("invalid-argument", "Subject is too long.");
    }

    /**
     * Validate message body.
     */
    if (!message) {
      throw new HttpsError("invalid-argument", "Message is required.");
    }

    if (message.length > 10000) {
      throw new HttpsError("invalid-argument", "Message is too long.");
    }

    /**
     * Read the Resend API key from Firebase Secret Manager.
     */
    const apiKey = process.env["RESEND_API_KEY"];

    if (!apiKey) {
      logger.error("RESEND_API_KEY is not configured.");

      throw new HttpsError("failed-precondition", "Email service is not configured.");
    }

    /**
     * Send as the mailbox the message arrived in ("Zebron Support"),
     * so the answer comes back to that mailbox.
     */
    const original = await getDb().collection("contactMessages").doc(messageId).get();
    const sender = await platformMailboxSender(data.mailboxId ?? original.data()?.mailboxId);

    /**
     * Send the email through Resend.
     */
    try {
      const response = await resendFetch(RESEND_API_URL, {
        method: "POST",

        headers: {
          "Authorization": `Bearer ${apiKey}`,

          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          from: sender.from,

          to: [to],

          reply_to: sender.replyTo,

          subject,

          text: message,

          ...(html ? { html: emailDocument(html) } : {}),

          ...(attachments.length ? { attachments } : {}),
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        logger.error("Resend failed to send contact reply.", {
          status: response.status,

          result,

          adminUid: admin.uid,

          to,
        });

        throw new HttpsError("internal", "Unable to send the email.");
      }

      await recordEmailUsage("sent", "admin_contact_reply");

      /**
       * Record the outbound reply.
       *
       * We use a subcollection under the
       * original contact message so the
       * conversation remains associated.
       */
      await getDb().collection("contactMessages").doc(messageId).collection("replies").add({
        from: sender.from,

        mailboxId: sender.mailboxId,

        to,

        subject,

        message,

        ...(html ? { html } : {}),

        ...(attachments.length ? { attachmentNames: attachments.map((file) => file.filename) } : {}),

        sentBy: admin.uid,

        createdAt: FieldValue.serverTimestamp(),
      });

      logger.info("Contact reply sent successfully.", {
        adminUid: admin.uid,

        to,

        subject,

        messageId,
      });

      return {
        success: true,
      };
    } catch (error: unknown) {
      /**
       * Re-throw Firebase HttpsErrors unchanged.
       */
      if (error instanceof HttpsError) {
        throw error;
      }

      logger.error("Unexpected error while sending contact reply.", {
        error,

        adminUid: admin.uid,

        to,
      });

      throw new HttpsError("internal", "Unable to send the email.");
    }
  },
);

/**
 * Send a new email from the administrator mailbox.
 *
 * Only authenticated administrators may use this function.
 */
export const sendNewContactMessage = onCall(
  {
    region: "us-central1",

    /**
     * Make the Resend API key available to this function.
     */
    secrets: ["RESEND_API_KEY"],
  },
  async (request) => {
    const admin = await requireAdmin(request);

    const data = request.data as {
  to?: unknown;
  subject?: unknown;
  message?: unknown;
  type?: unknown;
  /** Formatted version from the composer (cleaned by cleanEmailHtml). */
  html?: unknown;
  /** Files: { filename, content (base64) }[]. */
  attachments?: unknown;
  /** Platform mailbox sending (support, billing...); defaults to General. */
  mailboxId?: unknown;
};

    const html = cleanEmailHtml(data.html);
    const attachments = cleanAttachments(data.attachments);

    /**
     * Clean incoming values.
     */
    const to = clean(data.to)?.toLowerCase();

    const subject = clean(data.subject);

    const message = clean(data.message);

    /**
 * Identify how the administrator email was created.
 *
 * New emails default to "new" so existing callers
 * remain backwards compatible.
 */
    const type =
  data.type === "forward" ?
    "forward" :
    "new";

    /**
     * Validate recipient.
     */
    if (!to || to.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      throw new HttpsError("invalid-argument", "A valid recipient email address is required.");
    }

    /**
     * Validate subject.
     */
    if (!subject) {
      throw new HttpsError("invalid-argument", "Subject is required.");
    }

    if (subject.length > 200) {
      throw new HttpsError("invalid-argument", "Subject is too long.");
    }

    /**
     * Validate message body.
     */
    if (!message) {
      throw new HttpsError("invalid-argument", "Message is required.");
    }

    if (message.length > 10000) {
      throw new HttpsError("invalid-argument", "Message is too long.");
    }

    /**
     * Retrieve the Resend API key from
     * Firebase Secret Manager.
     */
    const apiKey = process.env["RESEND_API_KEY"];

    if (!apiKey) {
      logger.error("RESEND_API_KEY is not configured.");

      throw new HttpsError("failed-precondition", "Email service is not configured.");
    }

    const idempotencyKey =
  `admin-email:${randomUUID()}`;

    const sender = await platformMailboxSender(data.mailboxId);

    try {
      /**
       * Send the email through Resend.
       */
      const response = await resendFetch(RESEND_API_URL, {
        method: "POST",

        headers: {
          "Authorization": `Bearer ${apiKey}`,

          "Content-Type": "application/json",

          "Idempotency-Key": idempotencyKey,
        },

        body: JSON.stringify({
          from: sender.from,

          to: [to],

          reply_to: sender.replyTo,

          subject,

          text: message,

          ...(html ? { html: emailDocument(html) } : {}),

          ...(attachments.length ? { attachments } : {}),
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        logger.error("Resend failed to send new contact message.", {
          status: response.status,

          result,

          adminUid: admin.uid,

          to,
        });

        throw new HttpsError("internal", "Unable to send the email.");
      }

      await recordEmailUsage("sent", "admin_contact_new");

      /**
       * Keep a record of administrator-sent
       * messages in a dedicated collection.
       */
      await getDb().collection("outboundMessages").add({
        from: sender.from,

        mailboxId: sender.mailboxId,

        to,

        subject,

        message,

        ...(html ? { html } : {}),

        ...(attachments.length ? { attachmentNames: attachments.map((file) => file.filename) } : {}),

        type,

        sentBy: admin.uid,

        createdAt: FieldValue.serverTimestamp(),
      });

      logger.info("New administrator email sent successfully.", {
        adminUid: admin.uid,

        to,

        subject,
      });

      return {
        success: true,
      };
    } catch (error: unknown) {
      if (error instanceof HttpsError) {
        throw error;
      }

      logger.error("Unexpected error while sending new contact message.", {
        error,

        adminUid: admin.uid,

        to,
      });

      throw new HttpsError("internal", "Unable to send the email.");
    }
  },
);

/**
 * Safely extract a Firebase error code.
 *
 * @param {unknown} error The error to inspect.
 * @return {string|undefined} The Firebase error code.
 */
function getErrorCode(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (
      error as {
        code?: unknown;
      }
    ).code;

    return typeof code === "string" ? code : undefined;
  }

  return undefined;
}

/**
 * Return a trimmed string or undefined.
 *
 * Empty strings are converted to undefined so that
 * optional Firestore fields can be omitted entirely.
 *
 * @param {unknown} value The value to clean.
 * @return {string|undefined} The cleaned value.
 */
function clean(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();

  return trimmed || undefined;
}


/**
 * Sites a donor may be sent back to after Stripe Checkout. Anything else
 * (or nothing) goes back to zebron.org, so the function can't be used to
 * send people elsewhere.
 */
const DONATION_RETURN_ORIGINS = new Set([
  "https://zebron.org",
  "https://www.zebron.org",
  "https://zebron--zebron-staging.us-east4.hosted.app",
  "http://localhost:4200",
  "http://localhost:4000",
]);

function donationReturnOrigin(value: unknown): string {
  return typeof value === "string" && DONATION_RETURN_ORIGINS.has(value) ?
    value :
    "https://zebron.org";
}

export const createDonationCheckout = onCall(
  {
    region: "us-central1",
    secrets: ["STRIPE_SECRET_KEY"],
  },
  async (request) => {
    const data = request.data as {
      amount?: unknown;
      email?: unknown;
      returnOrigin?: unknown;
    };

    // Back to the site the donor came from: /donate/success or /donate/cancel.
    const origin = donationReturnOrigin(data.returnOrigin);

    const amount =
      typeof data.amount === "number" ?
        data.amount :
        Number(data.amount);

    const email =
      typeof data.email === "string" ?
        data.email.trim().toLowerCase() :
        undefined;

    /*
     * Validate donation amount.
     *
     * Keep the minimum donation at $1.00.
     */
    if (!Number.isFinite(amount)) {
      throw new HttpsError(
        "invalid-argument",
        "A valid donation amount is required.",
      );
    }

    if (amount < 1) {
      throw new HttpsError(
        "invalid-argument",
        "The minimum donation is $1.",
      );
    }

    if (amount > 10000) {
      throw new HttpsError(
        "invalid-argument",
        "The maximum donation is $10,000.",
      );
    }

    /*
     * Convert dollars to cents.
     */
    const amountInCents =
      Math.round(amount * 100);

    const stripe = new Stripe(
      process.env.STRIPE_SECRET_KEY ?? "",
    );

    /*
     * Create the Stripe Checkout session.
     */
    const session =
      await stripe.checkout.sessions.create({
        mode: "payment",

        line_items: [
          {
            price_data: {
              currency: "usd",

              product_data: {
                name: "Donation to Zebron",
                description:
                  "Support Zebron's mission to connect people with trusted resources and opportunities.",
              },

              unit_amount: amountInCents,
            },

            quantity: 1,
          },
        ],

        submit_type: "donate",

        customer_email: email,

        success_url:
          `${origin}/donate/success?session_id={CHECKOUT_SESSION_ID}`,

        cancel_url:
          `${origin}/donate/cancel`,

        metadata: {
          donationAmount: amount.toFixed(2),

          ...(request.auth?.uid ?
            {
              userId: request.auth.uid,
            } :
            {}),
        },
      });

    return {
      url: session.url,
    };
  },
);
export {
  processBusinessComplianceStatuses,
} from "./compliance-scheduler";

export {
  updateCommunityTrendingScore,
} from "./community-ranking";

export {
  refreshCommunityTrendingScores,
} from "./community-ranking-scheduler";

export {
  feedProfileOnReaction,
  feedProfileOnComment,
  feedProfileOnSave,
} from "./feed-profile";

export {
  publishScheduledBlogPosts,
} from "./blog-scheduler";

export {
  startCourseExam,
  submitCourseExam,
} from "./course-exams";

/**
 * Create a persistent audit record inside the current Firestore transaction.
 *
 * Audit records are written by trusted backend functions rather than
 * directly by the Angular client.
 */
function createAuditRecord(
  transaction: FirebaseFirestore.Transaction,
  input: {
    action: string;
    entityType: string;
    entityId: string;
    actorId: string;
    actorEmail?: string;
    metadata?: Record<string, unknown>;
    reason?: string;
  },
): void {
  const auditRef = db
    .collection("auditLogs")
    .doc();

  transaction.set(
    auditRef,
    {
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,

      actorId: input.actorId,
      actorName: null,
      actorEmail: input.actorEmail ?? null,
      actorType: "user",

      outcome: "success",
      source: "backend",

      reason:
        input.reason ??
        null,

      metadata:
        input.metadata ??
        {},

      before: null,
      after: null,

      createdAt:
        FieldValue.serverTimestamp(),
    },
  );
}

export const provisionOrganization =
  provisionOrganizationFunction;

/**
 * Update the organization profile during tenant onboarding.
 *
 * This is intentionally implemented as a trusted callable instead of
 * allowing the Angular client to write protected organization fields.
 *
 * Allowed organization profile fields:
 *   - name
 *   - companyNumber
 *   - description
 *   - website
 *   - phone
 *   - email
 *   - slug
 *   - locationId
 *
 * Protected lifecycle/security fields such as status, active, verified,
 * ownerUserId, approvedAt, activatedAt, createdAt, and updatedAt are
 * controlled by the backend.
 */
export const updateOrganizationOnboardingProfile = onCall(
  {
    region: "us-central1",
  },
  async (request) => {
    const db = getFirestore();

    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "You must be signed in to update the organization profile.",
      );
    }

    const callerUid = request.auth.uid;
    const callerEmail =
      typeof request.auth.token.email === "string" ?
        request.auth.token.email :
        null;

    const data = request.data as {
      organizationId?: unknown;
      profile?: {
        name?: unknown;
        companyNumber?: unknown;
        description?: unknown;
        website?: unknown;
        phone?: unknown;
        email?: unknown;
        slug?: unknown;
        locationId?: unknown;
      };
    } | undefined;

    const organizationId = clean(data?.organizationId);

    if (!organizationId) {
      throw new HttpsError(
        "invalid-argument",
        "organizationId is required.",
      );
    }

    if (!data?.profile || typeof data.profile !== "object") {
      throw new HttpsError(
        "invalid-argument",
        "An organization profile is required.",
      );
    }

    const profile = data.profile;

    const organizationRef = db
      .collection("organizations")
      .doc(organizationId);

    const membershipRef = db
      .collection("organizationMemberships")
      .doc(`${callerUid}_${organizationId}`);

    const onboardingRef = db
      .collection("organizationOnboarding")
      .doc(organizationId);

    const userRef = db
      .collection("users")
      .doc(callerUid);

    const result = await db.runTransaction(async (transaction) => {
      const organizationSnapshot =
        await transaction.get(organizationRef);

      const membershipSnapshot =
        await transaction.get(membershipRef);

      const onboardingSnapshot =
        await transaction.get(onboardingRef);

      const userSnapshot =
        await transaction.get(userRef);

      if (!organizationSnapshot.exists) {
        throw new HttpsError(
          "not-found",
          "The organization could not be found.",
        );
      }

      if (!onboardingSnapshot.exists) {
        throw new HttpsError(
          "failed-precondition",
          "Organization onboarding has not been initialized.",
        );
      }

      const organization =
        organizationSnapshot.data() ?? {};

      const onboarding =
        onboardingSnapshot.data() ?? {};

      const membership =
        membershipSnapshot.exists ?
          membershipSnapshot.data() ?? {} :
          {};

      const user =
        userSnapshot.exists ?
          userSnapshot.data() ?? {} :
          {};

      const isPlatformAdmin =
        user["platformRole"] === "platform-admin" ||
        (
          user["platformRole"] === undefined &&
          user["role"] === "admin"
        );

      const membershipRole =
        membership["role"];

      const isOrganizationAdmin =
        membershipSnapshot.exists &&
        membership["active"] === true &&
        (
          membershipRole === "org_owner" ||
          membershipRole === "org_admin"
        );

      if (!isPlatformAdmin && !isOrganizationAdmin) {
        throw new HttpsError(
          "permission-denied",
          "Only the organization owner, organization administrator, or platform administrator can update the organization profile.",
        );
      }

      if (organization["status"] !== "onboarding") {
        throw new HttpsError(
          "failed-precondition",
          `The organization is not currently in onboarding. Current status: ${String(organization["status"] ?? "unknown")}.`,
        );
      }

      const name = clean(profile.name);
      const companyNumber =
        clean(profile.companyNumber);
      const description =
        clean(profile.description);
      const website =
        clean(profile.website);
      const phone =
        clean(profile.phone);
      const email =
        clean(profile.email)?.toLowerCase();
      const slug =
        clean(profile.slug)?.toLowerCase();
      const locationId =
        clean(profile.locationId);

      if (
        name !== undefined &&
        (name.length < 2 || name.length > 200)
      ) {
        throw new HttpsError(
          "invalid-argument",
          "Organization name must be between 2 and 200 characters.",
        );
      }

      if (
        website !== undefined &&
        website.length > 500
      ) {
        throw new HttpsError(
          "invalid-argument",
          "Website URL is too long.",
        );
      }

      if (
        email !== undefined &&
        (
          email.length > 254 ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        )
      ) {
        throw new HttpsError(
          "invalid-argument",
          "A valid organization email address is required.",
        );
      }

      if (
        slug !== undefined &&
        (
          slug.length < 2 ||
          slug.length > 100 ||
          !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
        )
      ) {
        throw new HttpsError(
          "invalid-argument",
          "Organization slug must contain only lowercase letters, numbers, and single hyphens.",
        );
      }

      const updates: Record<string, unknown> = {
        updatedAt: FieldValue.serverTimestamp(),
      };

      if (name !== undefined) {
        updates["name"] = name;
        updates["normalizedName"] =
          name.toLowerCase();
      }

      if (companyNumber !== undefined) {
        updates["companyNumber"] =
          companyNumber;
      }

      if (description !== undefined) {
        updates["description"] =
          description;
      }

      if (website !== undefined) {
        updates["website"] =
          website;
      }

      if (phone !== undefined) {
        updates["phone"] =
          phone;
      }

      if (email !== undefined) {
        updates["email"] =
          email;
      }

      if (slug !== undefined) {
        updates["slug"] =
          slug;
      }

      if (locationId !== undefined) {
        updates["locationId"] =
          locationId;
      }

      const currentName =
        typeof organization["name"] === "string" ?
          organization["name"] :
          undefined;

      if (name === undefined && !currentName) {
        throw new HttpsError(
          "invalid-argument",
          "Organization name is required.",
        );
      }

      const currentCompletedSteps =
        Array.isArray(
          onboarding["completedSteps"],
        ) ?
          onboarding["completedSteps"].filter(
            (step): step is string =>
              typeof step === "string",
          ) :
          [];

      const completedSteps =
        Array.from(
          new Set([
            ...currentCompletedSteps,
            "organization_profile",
          ]),
        );

      const currentStep =
        typeof onboarding["currentStep"] === "string" ?
          onboarding["currentStep"] :
          "organization_profile";

      const shouldAdvance =
        currentStep === "organization_profile";

      const nextStep =
        shouldAdvance ?
          "owner_profile" :
          currentStep;

      const updatedFields =
        Object.keys(updates).filter(
          (field) => field !== "updatedAt",
        );

      const onboardingUpdates:
        Record<string, unknown> = {
          completedSteps,
          updatedAt:
            FieldValue.serverTimestamp(),
        };

      if (shouldAdvance) {
        onboardingUpdates["currentStep"] =
          "owner_profile";
      }

      transaction.update(
        organizationRef,
        updates,
      );

      transaction.update(
        onboardingRef,
        onboardingUpdates,
      );

      const auditRef =
        db.collection("auditLogs").doc();

      const actorEmail =
        typeof user["email"] === "string" ?
          user["email"] :
          callerEmail;

      transaction.set(auditRef, {
        action:
          "ORGANIZATION_PROFILE_UPDATED",
        entityType:
          "organization",
        entityId:
          organizationId,
        actorId:
          callerUid,
        actorName:
          null,
        actorEmail,
        actorType:
          "user",
        outcome:
          "success",
        source:
          "backend",
        reason:
          "Organization onboarding profile updated.",

        metadata: {
          organizationId,
          organizationStatus:
            "onboarding",
          completedStep:
            "organization_profile",
          nextStep,
          updatedFields,
        },

        before: {
          name:
            organization["name"] ?? null,
          companyNumber:
            organization["companyNumber"] ?? null,
          description:
            organization["description"] ?? null,
          website:
            organization["website"] ?? null,
          phone:
            organization["phone"] ?? null,
          email:
            organization["email"] ?? null,
          slug:
            organization["slug"] ?? null,
          locationId:
            organization["locationId"] ?? null,
        },

        after: {
          name:
            updates["name"] ??
            organization["name"] ??
            null,

          companyNumber:
            updates["companyNumber"] ??
            organization["companyNumber"] ??
            null,

          description:
            updates["description"] ??
            organization["description"] ??
            null,

          website:
            updates["website"] ??
            organization["website"] ??
            null,

          phone:
            updates["phone"] ??
            organization["phone"] ??
            null,

          email:
            updates["email"] ??
            organization["email"] ??
            null,

          slug:
            updates["slug"] ??
            organization["slug"] ??
            null,

          locationId:
            updates["locationId"] ??
            organization["locationId"] ??
            null,
        },

        createdAt:
          FieldValue.serverTimestamp(),
      });

      return {
        organizationId,
        currentStep: nextStep,
        completedSteps,
      };
    });

    logger.info(
      "Organization onboarding profile updated.",
      {
        organizationId:
          result.organizationId,
        actorId:
          callerUid,
        nextStep:
          result.currentStep,
      },
    );

    return {
      success: true,
      ...result,
    };
  },
);

/**
 * Update the organization owner's profile during onboarding.
 *
 * The owner profile is intentionally updated through a trusted
 * backend function rather than directly from the browser.
 *
 * Editable:
 * - firstName
 * - lastName
 * - preferredName
 * - phone
 *
 * Email is read from the authenticated Firebase account and is
 * therefore not accepted from the client.
 *
 * Successful completion advances:
 *
 * owner_profile -> invite_members
 */
export const updateOrganizationOnboardingOwnerProfile = onCall(
  async (request) => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "You must be signed in to update the owner profile.",
      );
    }

    const callerUid = request.auth.uid;

    const data =
      request.data as {
        organizationId?: unknown;
        profile?: {
          firstName?: unknown;
          lastName?: unknown;
          preferredName?: unknown;
          phone?: unknown;
        };
      };

    const organizationId =
      typeof data.organizationId === "string" ?
        data.organizationId.trim() :
        "";

    if (!organizationId) {
      throw new HttpsError(
        "invalid-argument",
        "Organization ID is required.",
      );
    }

    const profile = data.profile;

    if (!profile || typeof profile !== "object") {
      throw new HttpsError(
        "invalid-argument",
        "Owner profile is required.",
      );
    }

    const cleanString = (
      value: unknown,
    ): string | undefined => {
      if (typeof value !== "string") {
        return undefined;
      }

      const normalized = value.trim();

      return normalized || undefined;
    };

    const firstName =
      cleanString(profile.firstName);

    const lastName =
      cleanString(profile.lastName);

    const preferredName =
      cleanString(profile.preferredName);

    const phone =
      cleanString(profile.phone);

    if (!firstName) {
      throw new HttpsError(
        "invalid-argument",
        "First name is required.",
      );
    }

    if (!lastName) {
      throw new HttpsError(
        "invalid-argument",
        "Last name is required.",
      );
    }

    if (firstName.length > 100) {
      throw new HttpsError(
        "invalid-argument",
        "First name is too long.",
      );
    }

    if (lastName.length > 100) {
      throw new HttpsError(
        "invalid-argument",
        "Last name is too long.",
      );
    }

    if (
      preferredName &&
      preferredName.length > 100
    ) {
      throw new HttpsError(
        "invalid-argument",
        "Preferred name is too long.",
      );
    }

    if (
      phone &&
      phone.length > 50
    ) {
      throw new HttpsError(
        "invalid-argument",
        "Phone number is too long.",
      );
    }

    const userRef = db.doc(
      `users/${callerUid}`,
    );

    const organizationRef = db.doc(
      `organizations/${organizationId}`,
    );

    const onboardingRef = db.doc(
      `organizationOnboarding/${organizationId}`,
    );

    const membershipRef = db.doc(
      `organizationMemberships/${callerUid}_${organizationId}`,
    );

    const result =
      await db.runTransaction(
        async (transaction) => {
          const [
            userSnapshot,
            organizationSnapshot,
            onboardingSnapshot,
            membershipSnapshot,
          ] = await Promise.all([
            transaction.get(userRef),
            transaction.get(organizationRef),
            transaction.get(onboardingRef),
            transaction.get(membershipRef),
          ]);

          if (!userSnapshot.exists) {
            throw new HttpsError(
              "not-found",
              "Your user profile could not be found.",
            );
          }

          if (!organizationSnapshot.exists) {
            throw new HttpsError(
              "not-found",
              "The organization could not be found.",
            );
          }

          if (!onboardingSnapshot.exists) {
            throw new HttpsError(
              "not-found",
              "The organization onboarding record could not be found.",
            );
          }

          if (!membershipSnapshot.exists) {
            throw new HttpsError(
              "permission-denied",
              "You are not a member of this organization.",
            );
          }

          const user =
            userSnapshot.data() ?? {};

          const organization =
            organizationSnapshot.data() ?? {};

          const onboarding =
            onboardingSnapshot.data() ?? {};

          const membership =
            membershipSnapshot.data() ?? {};

          const isPlatformAdmin =
            user["platformRole"] ===
              "platform-admin" ||
            (
              user["platformRole"] === undefined &&
              user["role"] === "admin"
            );

          const membershipActive =
            membership["active"] === true;

          const membershipRole =
            membership["role"];

          const isOrganizationOwner =
            membershipActive &&
            membershipRole === "org_owner" &&
            onboarding["ownerUserId"] === callerUid;

          if (
            !isPlatformAdmin &&
            !isOrganizationOwner
          ) {
            throw new HttpsError(
              "permission-denied",
              "Only the organization owner can update the owner profile.",
            );
          }

          if (
            organization["status"] !==
            "onboarding"
          ) {
            throw new HttpsError(
              "failed-precondition",
              "The organization is not currently in onboarding.",
            );
          }

          if (
            onboarding["status"] !==
            "in_progress"
          ) {
            throw new HttpsError(
              "failed-precondition",
              "The organization onboarding process is not active.",
            );
          }

          if (
            onboarding["currentStep"] !==
            "owner_profile"
          ) {
            throw new HttpsError(
              "failed-precondition",
              "The owner profile is not the current onboarding step.",
            );
          }

          const completedSteps =
            Array.isArray(
              onboarding["completedSteps"],
            ) ?
              onboarding[
                "completedSteps"
              ].filter(
                (
                  step,
                ): step is string =>
                  typeof step === "string",
              ) :
              [];

          const nextCompletedSteps =
            Array.from(
              new Set([
                ...completedSteps,
                "owner_profile",
              ]),
            );

          const now =
            FieldValue.serverTimestamp();

          const existingPreferredName =
            user["preferredName"];

          const displayName =
            [
              firstName,
              lastName,
            ]
              .filter(Boolean)
              .join(" ");

          transaction.update(
            userRef,
            {
              firstName,
              lastName,
              preferredName:
                preferredName ??
                existingPreferredName ??
                null,
              phone: phone ?? null,
              displayName,
              updatedAt: now,
            },
          );

          transaction.update(
            onboardingRef,
            {
              completedSteps:
                nextCompletedSteps,
              currentStep:
                "invite_members",
              status:
                "in_progress",
              completedAt: null,
              updatedAt: now,
            },
          );

          createAuditRecord(
            transaction,
            {
              action:
                "ORGANIZATION_OWNER_PROFILE_UPDATED",
              entityType:
                "organizationOnboarding",
              entityId:
                organizationId,
              actorId:
                callerUid,
              actorEmail:
                typeof request.auth?.token?.email ===
                "string" ?
                  request.auth.token.email :
                  undefined,
              metadata: {
                organizationId,
                ownerUserId:
                  callerUid,
                organizationName:
                  organization["name"] ?? null,
                completedStep:
                  "owner_profile",
                nextStep:
                  "invite_members",
              },
            },
          );

          return {
            organizationId,
            onboardingId:
              onboarding["id"] ??
              organizationId,
            currentStep:
              "invite_members",
            completedSteps:
              nextCompletedSteps,
          };
        },
      );

    logger.info(
      "Organization owner profile updated.",
      {
        organizationId,
        actorId: callerUid,
        nextStep:
          result.currentStep,
      },
    );

    return {
      success: true,
      ...result,
    };
  },
);

export {
  createOrganizationInvitation,
  getOrganizationInvitations,
  completeOrganizationInviteMembersStep,
  completeOrganizationConfiguration,
};

export {
  acceptOrganizationInvitation,
} from "./organization-invitation-acceptance";

export {
  cancelOrganizationInvitation,
} from "./organization-invitation-cancellation";

export {
  expireOrganizationInvitations,
  expirePendingOrganizationInvitations,
} from "./organization-invitation-expiration";

export {
  resendOrganizationInvitation,
} from "./organization-invitation-resend";

export { completeOrganizationFirstQuestion };

export {
  suspendOrganization,
  reactivateOrganization,
  archiveOrganization,
  restoreOrganization,
  repairOrganizationApplicationRequestStatus,
  repairOrganizationApplicationProvisioning,
};

export {
  recordCommunityPostView,
} from "./community-post-view";

export {
  backfillCommunityPostScope,
} from "./community-scope-migration";

export {
  lookupCommunicationRecipients,
  sendOrganizationCommunication,
  getCommunicationDefaults,
} from "./organization-communications";

export { completeOrganizationFirstCourse } from "./organization-onboarding-first-course";
export { completeOrganizationFirstProgram } from "./organization-onboarding-first-program";
export { completeOrganizationFirstTopic } from "./organization-onboarding-first-topic";
export { getOrganizationInvitationPreview } from "./organization-invitation-preview";
export { processOrganizationInvitationEmails } from "./organization-email-outbox";
export { receiveInboundEmail } from "./inbound-email";
export { sendOrganizationMailboxEmail } from "./organization-mailbox";
export {
  acceptOrganizationContractTerms,
  cancelOrganizationContractTermination,
  getOrganizationContractOverview,
  listOrganizationServiceRequests,
  processContractTerminations,
  respondToOrganizationServiceRequest,
  reviewOrganizationServiceRequest,
  submitOrganizationServiceRequest,
  updateContractTerms,
  updateOrganizationBillingContact,
  getOrganizationAccessStatus,
  setOrganizationApplicationStatus,
} from "./organization-contracts";
export {
  auditAnnouncementChanges,
  auditApplicationChanges,
  auditContractChanges,
  auditInvitationChanges,
  auditLegacySettingsChanges,
  auditMembershipChanges,
  auditOnboardingChanges,
  auditOrganizationChanges,
  auditOrganizationSettingsChanges,
  auditReceivedEmailChanges,
  auditSentEmailChanges,
  auditServiceRequestChanges,
  auditQuizChanges,
  auditTestProgramChanges,
  auditQuizQuestionChanges,
  auditQuizTopicChanges,
} from "./organization-audit";
export {
  addSupportTicketMessage,
  closeResolvedSupportTickets,
  createSupportTicket,
  getSupportTicket,
  listAllSupportTickets,
  listMySupportTickets,
  listOrganizationSupportTickets,
  updateSupportTicket,
} from "./support-tickets";
export { askSupportAssistant } from "./support-assistant";
export { updateCountryProfile } from "./country-profiles";
export { pricingAction } from "./pricing";
export { subscriptionAction, subscriptionDailyCheck } from "./subscriptions";
export { registerForLiveSession } from "./live-sessions";
export {
  manageTrainingGroupCourses,
  manageTrainingGroupMembers,
  refreshTrainingGroupSummary,
  summarizeEndedTrainingGroups,
} from "./training-groups";
export {
  decideTrainingGroupRequest,
  getTrainingGroupEnrollment,
  listOpenTrainingGroups,
  submitTrainingGroupRequest,
} from "./training-group-enrollment";
export {
  manageTrainingGroupAssignment,
  reviewTrainingGroupSubmission,
  submitTrainingGroupAssignment,
} from "./training-group-assignments";
export { deleteTestCenterQuiz } from "./test-center-quiz-delete";
export { castPollVote } from "./polls";
export { refreshOrganizationStats, refreshDashboardStatsNightly } from "./dashboard-stats";
export { startQuizExam, submitQuizExam } from "./quiz-exams";
export { getTeamLearningProgress } from "./learning-progress";
export { completeCourseLesson } from "./course-progress";
export { notifyOnCourseAssignment, notifyOnCareerProjectReview, sendLearningUpdates } from "./learner-notifications";
export {
  getNotificationSettings,
  pushOnChatMessage,
  pushOnCommunityComment,
  pushOnCommunityNotification,
  pushOnContactMessage,
  registerPushDevice,
  saveNotificationSettings,
  sendTestPush,
  unregisterPushDevice,
} from "./push-notifications";
export { expireJobListings, sendJobAlerts } from "./job-board";
export { submitJobApplication } from "./job-applications";
export { jobApplicationAction } from "./job-application-review";
export { offerLetterEmail } from "./offer-letter-email";
export { employeeAction } from "./employees";
export { employeeRetentionCleanup } from "./employees-retention";
export { inventoryAction } from "./inventory/inventory-action";
export { demoSpaceAction, demoSpaceDaily } from "./demo/demo-space";
export { educoreAction } from "./educore/educore-action";
export { educorePortal } from "./educore/educore-portal";
export { refreshInventorySummaries } from "./inventory/inventory-daily";
export { reportFoundItem } from "./inventory/found-item";
export { notifyGoogleOfJobChange } from "./job-indexing";
export { aiAssist, draftTopicContent } from "./ai-engine";
export { createDocumentQuiz, gradeDocumentQuiz, cleanUpDocumentQuizzes } from "./document-quiz";
export { convertPresentation } from "./document-convert";
export { runContentChecksNow, weeklyContentChecks } from "./content-checks";
export { enrollInCertification, startCertificationExam, submitCertificationExam } from "./certifications";
export { postToFacebookPage } from "./facebook-page";
export { updateOrganizationCountryProfile } from "./organization-country";
export {
  getOrganizationMessaging,
  setOrganizationMessagingMode,
  startOrganizationConversation,
} from "./organization-messages";
export { deleteChatMessage, forwardChatMessage } from "./chat-message-actions";
export { translateChatMessage } from "./chat-translation";
export { getMemberCommunityComments } from "./member-activity";
export { getFollowCounts } from "./follow-counts";
export {connectionAction} from "./connections";
export {moderateServiceListing, reportServiceListing, serviceListingAction} from "./service-listings";
export {expireMarketItems, marketItemAction, moderateMarketItem, reportMarketItem} from "./market-items";
export {companyJobAction} from "./company-jobs";
export {recommendationAction} from "./recommendations";
export {companyFollowCount} from "./company-follows";
export {moderateReview, reviewAction} from "./reviews";
export { getMailAttachmentUrl } from "./mail-attachments";
export {
  bookAppointment,
  cancelManagedAppointment,
  getAppointmentAvailability,
  getAppointmentSetup,
  getAppointmentWhatsAppMessage,
  getAppointmentsOverview,
  getBookingPage,
  getManagedAppointment,
  listAppointments,
  rescheduleManagedAppointment,
  updateAppointmentStatus,
  saveAppointmentSetup,
  sendAppointmentReminders,
} from "./appointments/appointments";
export { remindStaffOfAppointments } from "./appointments/staff-reminders";
export {
  getOrganizationMemberDirectory,
  getOrganizationMemberProfile,
} from "./organization-member-directory";

export {
  syncClaimsOnMembershipWrite,
  syncClaimsOnUserWrite,
  syncMyClaims,
} from "./user-claims";
export { getControlCenterSummary } from "./control-center-summary";

export {
  syncUsajobsJobs,
  triggerUsajobsSync,
} from './job-aggregation/usajobs';

export {
  verifyUsajobsCredentials,
} from './job-aggregation/verify-usajobs';
export {
  refreshPlatformBackup,
  runPlatformBackup,
  scheduledPlatformBackup,
  startPlatformBackup,
} from "./platform-backups";

export {
  closeResourceReport,
  reportResourceProblem,
} from "./resource-reports";
export { getUsageOverview, measureStorageUsage, saveUsageSettings } from "./usage-meter";

export { updateApplicationAccess } from "./application-access";

export {
  syncEducoreTenantOnEntitlementWrite,
  syncInventoryTenantOnEntitlementWrite,
  syncPosTenantOnEntitlementWrite,
  syncPosTenantOnOrganizationWrite,
} from "./pos-tenants";

export {
  deleteExpiredOrganizationExports,
  exportOrganizationData,
} from "./organization-data-export";

export {posDataDeletion, runDueDataDeletions} from "./organization-data-deletion";
export {
  rebuildPeopleDirectory,
  setNetworkRestriction,
  syncPeopleDirectory,
} from "./people-directory";

// Company pages (network plan phase 2a).
export {
  companyPageOnBranding,
  companyPageOnOrganization,
  rebuildCompanyPages,
} from "./company-pages";

// Joinable communities (network plan 1d).
export {
  joinCommunity,
  leaveCommunity,
  manageCommunityMember,
  moderateCommunityGroupPost,
  saveCommunity,
  seedCommunities,
} from "./communities";

// Member-made Groups in RondConnect (communities with kind "group").
export {
  adminGroupAction,
  getGroupAllowance,
  groupInvite,
  reportGroup,
  saveGroup,
} from "./member-groups";

// Skill endorsements (network plan 1e).
export {notifyOnSkillEndorsement} from "./skill-endorsements";
export {acceptPolicies, publishPolicyVersion, setPolicyRequired} from "./policies";
export {
  deletePartnershipAgreement,
  listPartnershipAdministrators,
  listPartnershipAgreements,
  savePartnershipAgreement,
  setPartnershipAgreementFile,
} from "./partnerships";

// RondConnect rewards (Cameroon launch campaign, docs/CAMEROON-LAUNCH-REWARDS-PROPOSAL.md).
export {computeRewardPoints, rewardsAction, rewardsAdminAction} from "./rewards";
// The weekly quiz in RondConnect (ZEB-PLT-STR-002, phase 1).
export {weeklyQuizAction} from "./weekly-quiz";
export {weeklyQuizAdminAction} from "./weekly-quiz-admin";
export {weeklyQuizTick} from "./weekly-quiz-job";
// Risk It or Keep It (ZEB-PLT-STR-003, section 5).
export {ladderAction} from "./ladder";
export {ladderAdminAction} from "./ladder-admin";
// Shop orders (ZEB-PLT-ARC-012, parts A and B; staging only).
export {shopAction, shopOrdersTick} from "./shop-orders/shop-action";
export {aboutPageAction} from "./about-page";
// My work: tasks and teams (ZEB-PLT-ARC-009, phase 1).
export {tellLateWork, workAction} from "./work";
