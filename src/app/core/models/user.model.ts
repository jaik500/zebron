import { PlatformRole } from './role.model';

export interface User {
  id: string;
  email: string;
  displayName: string;

  /**
   * Canonical platform authorization role.
   *
   * Organization-specific roles are NOT stored here.
   * They are represented by OrganizationMembership.
   */
  platformRole?: PlatformRole;

  /**
   * Legacy platform role.
   *
   * Retained temporarily while existing users are migrated.
   */
  role?: 'user' | 'admin';

  // Optional personal information.
  firstName?: string;
  lastName?: string;
  preferredName?: string;
  phone?: string;

  // Optional location information.
  countryOfOrigin?: string;
  currentCountry?: string;
  city?: string;
  state?: string;
  postalCode?: string;

  // Optional preferences.
  preferredLanguage?: string;

  /**
   * Zebron country (US or CM): which jobs and blog posts they see. Set at
   * sign-up from the detected country; changed in the header menu.
   */
  country?: 'US' | 'CM';

  /** Light or dark mode and color (AppearanceService). Absent: light and teal. */
  appearance?: { mode: 'light' | 'dark' | 'system'; accent: string };

  /**
   * RondConnect's "Posts from" choice, kept across visits and devices: a
   * two-letter country code, or '' for every country. Absent: the feed
   * shows their Zebron country.
   */
  feedCountry?: string;

  /**
   * RondConnect Home: people whose posts the member hid ("Hide posts
   * from …") and topics they are not interested in (For you only).
   * `{ id, name }` entries, newest first, at most 100 (feed-hidden.ts).
   */
  feedHiddenPeople?: { id: string; name: string }[];
  feedHiddenTopics?: { id: string; name: string }[];

  // Optional profile information.
  bio?: string;
  website?: string;
  photoUrl?: string;

  createdAt?: unknown;
  updatedAt?: unknown;
}