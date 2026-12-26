import { Timestamp } from 'firebase/firestore';

import { PackageWish } from '../pricing/package-wish';

/**
 * Lifecycle of a request to create a new
 * Zebron organization.
 *
 * This is NOT the same thing as OrganizationApplication.
 *
 * OrganizationApplication:
 *   tenant application entitlement
 *
 * OrganizationApplicationRequest:
 *   request to create/provision a tenant
 */
export type OrganizationApplicationRequestStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'provisioning'
  | 'onboarding'
  | 'active'
  | 'cancelled';

export interface OrganizationApplicationRequest {
  /**
   * Firestore document ID.
   */
  id: string;

  /**
   * Zebron user submitting the request.
   */
  applicantUserId: string;

  // ============================================================
  // ORGANIZATION INFORMATION
  // ============================================================

  organizationName: string;

  organizationSlug?: string;

  organizationType?: string;

  companyNumber?: string;

  website?: string;

  description?: string;

  // ============================================================
  // PRIMARY CONTACT
  // ============================================================

  contactName: string;

  contactEmail: string;

  contactPhone?: string;

  // ============================================================
  // LOCATION
  // ============================================================

  country?: string;

  /** Country code chosen in the form (CM, US), when it is one Zebron serves (core/country). */
  countryCode?: string;

  /** shop, pharmacy, salon… (BUSINESS_TYPES in core/country/business-types.ts). */
  businessType?: string;

  /** Cameroon: Numéro d'Identifiant Unique and trade register (RCCM) numbers. */
  niu?: string;
  rccm?: string;

  state?: string;

  city?: string;

  // ============================================================
  // REQUESTED PLATFORM APPLICATIONS
  // ============================================================

  /**
   * Application keys selected by the applicant.
   *
   * These are requests only.
   *
   * They do not directly activate applications.
   * Approving the request creates and switches them on for the organization.
   */
  requestedApplications: string[];

  /**
   * The published package (/pricing) the applicant wants, for the reviewer.
   * Nothing switches it on: see core/pricing/package-wish.ts.
   */
  wantedPackage?: PackageWish | null;

  /** Zebron POS and Assets & Inventory wanted without a package. For the reviewer; nothing switches them on. */
  wantedApplications?: string[];

  // ============================================================
  // LIFECYCLE
  // ============================================================

  status: OrganizationApplicationRequestStatus;

  submittedAt?: Timestamp;

  reviewedAt?: Timestamp;

  reviewedBy?: string;

  rejectionReason?: string;

  approvedAt?: Timestamp;

  /**
   * Populated after trusted provisioning creates
   * the organization.
   */
  organizationId?: string;

  // ============================================================
  // AUDIT / TIMESTAMPS
  // ============================================================

  createdAt: Timestamp;

  updatedAt: Timestamp;
}