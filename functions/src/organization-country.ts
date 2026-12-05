/* eslint-disable max-len */
import "./firebase-admin";

import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";

import {isPlatformAdministrator} from "./platform-admin-authorization";

/**
 * An organization's country profile: country, currency, time zone, default
 * language, business type and tax numbers. Mirrors the website's
 * src/app/core/country/country.ts (keep the two tables in step).
 *
 * Set from the application when Zebron approves it
 * (organization-provisioning.ts, organizationCountryFields) and changed later
 * by the organization's owner or administrators, or a platform administrator,
 * with updateOrganizationCountryProfile (organization documents are
 * server-written).
 */

export const ORGANIZATION_COUNTRIES: Record<string, { currency: string; timeZone: string; defaultLanguage: "en" | "fr" }> = {
  US: {currency: "USD", timeZone: "America/New_York", defaultLanguage: "en"},
  CM: {currency: "XAF", timeZone: "Africa/Douala", defaultLanguage: "fr"},
};

export const BUSINESS_TYPES = [
  "shop", "supermarket", "pharmacy", "restaurant", "bar", "salon", "barber",
  "garage", "school", "training", "health", "services", "nonprofit", "other",
];

const ADMIN_RANK: Record<string, number> = {org_admin: 4, org_owner: 5};

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/** The country code for what an application says ("CM", "Cameroon", "Cameroun"…), or null. */
export function countryCodeFromText(value: unknown): string | null {
  const key = text(value, 60).toLowerCase().replace(/\.$/, "");
  if (["cm", "cmr", "cameroon", "cameroun", "republic of cameroon", "république du cameroun", "republique du cameroun"].includes(key)) return "CM";
  if (["us", "usa", "united states", "united states of america", "états-unis", "etats-unis"].includes(key)) return "US";
  return null;
}

/**
 * The fields to store on organizations/{id}. Unknown countries keep no
 * country profile (null), so nothing pretends to know their currency.
 */
export function organizationCountryFields(input: {
  country?: unknown;
  businessType?: unknown;
  defaultLanguage?: unknown;
  niu?: unknown;
  rccm?: unknown;
}): Record<string, unknown> {
  const country = countryCodeFromText(input.country);
  const profile = country ? ORGANIZATION_COUNTRIES[country] : null;
  const businessType = text(input.businessType, 40);
  const language = text(input.defaultLanguage, 5);
  const niu = text(input.niu, 40).toUpperCase();
  const rccm = text(input.rccm, 60).toUpperCase();
  return {
    country,
    currency: profile?.currency ?? null,
    timeZone: profile?.timeZone ?? null,
    defaultLanguage: language === "en" || language === "fr" ? language : profile?.defaultLanguage ?? null,
    businessType: BUSINESS_TYPES.includes(businessType) ? businessType : null,
    taxIds: country === "CM" && (niu || rccm) ? {niu: niu || null, rccm: rccm || null} : null,
  };
}

export const updateOrganizationCountryProfile = onCall({region: "us-central1"}, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign in to change your organization's settings.");

  const data = (request.data ?? {}) as Record<string, unknown>;
  const organizationId = text(data.organizationId, 128);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(organizationId)) throw new HttpsError("invalid-argument", "An organization is required.");

  const db = getFirestore();
  const [membership, isAdmin, organization] = await Promise.all([
    db.doc(`organizationMemberships/${uid}_${organizationId}`).get(),
    isPlatformAdministrator(request),
    db.doc(`organizations/${organizationId}`).get(),
  ]);
  if (!organization.exists) throw new HttpsError("not-found", "This organization no longer exists.");
  const rank = membership.get("active") === true ? ADMIN_RANK[text(membership.get("role"), 20)] ?? 0 : 0;
  if (!isAdmin && rank === 0) {
    throw new HttpsError("permission-denied", "Only the organization's owner and administrators can change its country and business details.");
  }

  const fields = organizationCountryFields(data);
  if (!fields.country) throw new HttpsError("invalid-argument", "Choose the country your organization works in.");

  await organization.ref.update({...fields, updatedAt: FieldValue.serverTimestamp()});
  return fields;
});
