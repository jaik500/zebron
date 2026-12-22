/* eslint-disable max-len */
import "./firebase-admin";

import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";

import {isPlatformAdministrator} from "./platform-admin-authorization";
import {COUNTRY_DEFAULTS, ZebronSettings, resolveSettings, settingDefinition, validSettingValue} from "./settings-register";

/**
 * Country profiles (ZEB-PLT-ARC-003, phase 1).
 *
 * countryProfiles/{countryCode} holds a country's changes to its defaults
 * (settings-register.ts): { settings, version, updatedAt, updatedBy }.
 * Anyone may read it (emergency numbers are public); only this function
 * writes it, for platform administrators, after checking every value
 * against the register. Each save is recorded in auditLogs with the
 * previous and new values, so it can be traced and undone.
 */

const COUNTRIES = Object.keys(COUNTRY_DEFAULTS);
const CACHE_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; settings: ZebronSettings }>();

/** The settings for a country, with its saved changes (kept 5 minutes per instance). */
export async function countrySettings(country: string | null | undefined): Promise<ZebronSettings> {
  const code = country && COUNTRIES.includes(country) ? country : "US";
  const cached = cache.get(code);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.settings;
  let changes: Record<string, unknown> | null = null;
  try {
    const snapshot = await getFirestore().collection("countryProfiles").doc(code).get();
    changes = (snapshot.data()?.settings as Record<string, unknown> | undefined) ?? null;
  } catch {
    // Defaults are always safe to use.
  }
  const settings = resolveSettings({country: code, countryChanges: changes});
  cache.set(code, {at: Date.now(), settings});
  return settings;
}

/**
 * Save a country's changes. data: { country, changes: { key: value | null } };
 * null removes the change, so the default applies again.
 */
export const updateCountryProfile = onCall({region: "us-central1"}, async (request) => {
  if (!(await isPlatformAdministrator(request))) {
    throw new HttpsError("permission-denied", "Only Zebron platform administrators can change country profiles.");
  }
  const data = (request.data ?? {}) as { country?: unknown; changes?: unknown };
  const country = typeof data.country === "string" ? data.country : "";
  if (!COUNTRIES.includes(country)) {
    throw new HttpsError("invalid-argument", "Unknown country.");
  }
  if (!data.changes || typeof data.changes !== "object" || Array.isArray(data.changes)) {
    throw new HttpsError("invalid-argument", "Nothing to save.");
  }
  const changes = data.changes as Record<string, unknown>;
  for (const [key, value] of Object.entries(changes)) {
    const definition = settingDefinition(key);
    if (!definition || !definition.changeableAt.includes("country")) {
      throw new HttpsError("invalid-argument", `${key} can't be changed for a country.`);
    }
    if (value !== null && !validSettingValue(key, value)) {
      throw new HttpsError("invalid-argument", `${definition.label}: this value isn't valid.`);
    }
  }

  const db = getFirestore();
  const ref = db.collection("countryProfiles").doc(country);
  const auditRef = db.collection("auditLogs").doc();
  const version = await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(ref);
    const before = (snapshot.data()?.settings as Record<string, unknown> | undefined) ?? {};
    const after: Record<string, unknown> = {...before};
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) delete after[key];
      else after[key] = typeof value === "string" ? value.trim() : value;
    }
    const next = ((snapshot.data()?.version as number | undefined) ?? 0) + 1;
    transaction.set(ref, {settings: after, version: next, updatedAt: FieldValue.serverTimestamp(), updatedBy: request.auth?.uid ?? null});
    transaction.set(auditRef, {
      action: "COUNTRY_PROFILE_UPDATED",
      entityType: "countryProfile",
      entityId: country,
      actorId: request.auth?.uid ?? null,
      actorName: null,
      actorEmail: (request.auth?.token.email as string | undefined) ?? null,
      actorType: "user",
      outcome: "success",
      source: "backend",
      reason: `Country profile ${country} changed (version ${next}).`,
      metadata: {country, version: next, keys: Object.keys(changes)},
      before,
      after,
      createdAt: FieldValue.serverTimestamp(),
    });
    return next;
  });
  cache.delete(country);
  return {country, version};
});
