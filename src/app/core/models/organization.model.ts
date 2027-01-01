import { Timestamp } from 'firebase/firestore';

/**
 * Organization lifecycle.
 *
 * pending:
 *   Organization record exists but has not entered provisioning.
 *
 * provisioning:
 *   Trusted backend is creating the tenant's required records.
 *
 * onboarding:
 *   Tenant has been provisioned and the owner is completing setup.
 *
 * active:
 *   Tenant has completed onboarding and can operate normally.
 *
 * suspended:
 *   Tenant exists but normal tenant operations are temporarily disabled.
 *
 * archived:
 *   Tenant is permanently inactive but its data is retained.
 */
export type OrganizationStatus =
  | 'pending'
  | 'provisioning'
  | 'onboarding'
  | 'active'
  | 'suspended'
  | 'archived';

export interface Organization {
  id: string;
  name: string;

  /** The demo space of `demoOf` (functions/src/demo): only functions write it. */
  demo?: boolean;
  demoOf?: string;

  /**
   * Official business or registration number.
   */
  companyNumber?: string;

  /**
   * Normalized organization name used for
   * case-insensitive matching.
   */
  normalizedName?: string;

  slug: string;

  description?: string;
  website?: string;
  phone?: string;
  email?: string;
  logoUrl?: string;
  locationId?: string;

  /**
   * Country profile (functions/src/organization-country.ts): set when Zebron
   * approves the application, changed by owners and administrators in
   * Settings → Organization. country is a code Zebron serves (core/country);
   * null for other countries.
   */
  country?: string | null;
  currency?: string | null;
  timeZone?: string | null;
  defaultLanguage?: 'en' | 'fr' | null;
  businessType?: string | null;
  /** Cameroon: NIU and RCCM numbers. */
  taxIds?: { niu: string | null; rccm: string | null } | null;

  /** The page About us / About our school: missing until somebody starts it (functions/src/about-page.ts). */
  aboutPage?: 'on' | 'off';
  /** The kind chosen when the page was started; it decides the page's name. */
  aboutPageKind?: 'school' | 'organization';

  /**
   * New organization lifecycle state.
   */
  status?: OrganizationStatus;

  /**
   * Initial organization owner.
   *
   * This is intentionally separate from the
   * platform administrator role.
   */
  ownerUserId?: string;

  /**
   * Platform approval timestamp.
   */
  approvedAt?: Timestamp;

  /**
   * Timestamp when the organization became active.
   */
  activatedAt?: Timestamp;

  /**
   * Existing fields retained for backward compatibility.
   *
   * New onboarding logic should use `status`.
   */
  verified: boolean;
  active: boolean;

  createdAt: Timestamp;
  updatedAt: Timestamp;
}