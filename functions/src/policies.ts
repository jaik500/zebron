import "./firebase-admin";

import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";

import {requirePlatformAdministrator} from "./platform-admin-authorization";
import {
  compareVersions,
  CONFIRMS_AGE,
  isSitePath,
  isVersion,
  POLICY_IDS,
  PUBLISHED_POLICY_IDS,
} from "./policies-policy";

/**
 * Policies people accept (docs/library/00-governance/
 * ZEB-GOV-POL-001-governance-and-user-policy-framework.md, section 5).
 * The app reads policies, versions and its own acceptances; only these
 * functions write them, so acceptances carry the server's time and cannot
 * be changed (src/app/core/policies, firestore.rules).
 */

/**
 * The signed-in person accepts the current version of each listed policy.
 * Input: {policies: [{policyId, version}], context: "sign-up" or
 * "first-use", language: "en" or "fr"}. A policy they had accepted at an
 * older version is recorded as a renewal.
 */
export const acceptPolicies = onCall(async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign in first.");
  const data = (request.data ?? {}) as {
    policies?: unknown; context?: unknown; language?: unknown;
  };
  const items = Array.isArray(data.policies) ? data.policies : [];
  if (!items.length || items.length > POLICY_IDS.length) {
    throw new HttpsError("invalid-argument", "Choose the policies to accept.");
  }
  const context = data.context === "sign-up" ? "sign-up" : "first-use";
  const language = data.language === "fr" ? "fr" : "en";

  const db = getFirestore();
  const batch = db.batch();
  for (const raw of items) {
    const item = raw as {policyId?: unknown; version?: unknown};
    const policyId = String(item.policyId ?? "");
    if (!POLICY_IDS.includes(policyId) || !isVersion(item.version)) {
      throw new HttpsError("invalid-argument", "Unknown policy or version.");
    }
    const policy = (await db.doc(`policies/${policyId}`).get()).data();
    if (policy?.currentVersion !== item.version) {
      throw new HttpsError(
        "failed-precondition",
        "This policy has changed. Reload the page.",
      );
    }
    const earlier = await db.collection("policyAcceptances")
      .where("uid", "==", uid)
      .where("policyId", "==", policyId)
      .limit(1)
      .get();
    const renewal = !earlier.empty;
    const ref = db.doc(`policyAcceptances/${uid}_${policyId}_${item.version}`);
    if ((await ref.get()).exists) continue;
    batch.create(ref, {
      uid,
      policyId,
      version: item.version,
      acceptedAt: FieldValue.serverTimestamp(),
      context: renewal ? "renewal" : context,
      language,
      ...(policyId === CONFIRMS_AGE && !renewal ? {ageConfirmed: true} : {}),
    });
  }
  await batch.commit();
  return {ok: true};
});

/**
 * Platform administrators publish a version: {policyId, version, material,
 * summary, url}. A material version becomes the required one (everyone
 * accepts it again); a minor one keeps the required version. Versions are
 * never changed afterwards.
 */
export const publishPolicyVersion = onCall(async (request) => {
  await requirePlatformAdministrator(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const policyId = String(data.policyId ?? "");
  const version = data.version;
  const material = data.material === true;
  const summary = String(data.summary ?? "").trim().slice(0, 2000);
  const url = data.url;
  if (!PUBLISHED_POLICY_IDS.includes(policyId)) {
    throw new HttpsError(
      "invalid-argument", "This policy cannot be published yet.",
    );
  }
  if (!isVersion(version)) {
    throw new HttpsError(
      "invalid-argument", "A version is two numbers, for example 1.0.",
    );
  }
  if (!isSitePath(url)) {
    throw new HttpsError(
      "invalid-argument", "The page must be on Zebron, for example /terms.",
    );
  }

  const db = getFirestore();
  const policyRef = db.doc(`policies/${policyId}`);
  const versionRef = policyRef.collection("versions").doc(version);
  await db.runTransaction(async (transaction) => {
    const [policy, existing] = await Promise.all([
      transaction.get(policyRef), transaction.get(versionRef),
    ]);
    if (existing.exists) {
      throw new HttpsError(
        "already-exists", `Version ${version} exists already.`,
      );
    }
    const current = policy.data()?.currentVersion;
    const required = policy.data()?.requiredVersion;
    if (isVersion(current) && compareVersions(version, current) <= 0) {
      throw new HttpsError(
        "invalid-argument", `The new version must be later than ${current}.`,
      );
    }
    if (!material && !isVersion(current)) {
      throw new HttpsError(
        "invalid-argument", "The first version is material.",
      );
    }
    transaction.create(versionRef, {
      version,
      material,
      summary,
      url,
      publishedAt: FieldValue.serverTimestamp(),
      publishedBy: request.auth?.uid ?? "",
    });
    transaction.set(policyRef, {
      currentVersion: version,
      requiredVersion: material ? version :
        isVersion(required) ? required : null,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: request.auth?.uid ?? "",
    });
  });
  return {ok: true};
});

/**
 * Platform administrators require the current version from everyone, or
 * stop requiring the policy: {policyId, required}.
 */
export const setPolicyRequired = onCall(async (request) => {
  await requirePlatformAdministrator(request);
  const data = (request.data ?? {}) as Record<string, unknown>;
  const policyId = String(data.policyId ?? "");
  if (!POLICY_IDS.includes(policyId)) {
    throw new HttpsError("invalid-argument", "Unknown policy.");
  }
  const db = getFirestore();
  const policyRef = db.doc(`policies/${policyId}`);
  const current = (await policyRef.get()).data()?.currentVersion;
  if (!isVersion(current)) {
    throw new HttpsError("failed-precondition", "Publish a version first.");
  }
  await policyRef.update({
    requiredVersion: data.required === true ? current : null,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: request.auth?.uid ?? "",
  });
  return {ok: true};
});
