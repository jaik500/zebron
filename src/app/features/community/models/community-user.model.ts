import { Timestamp } from 'firebase/firestore';

import { ProfessionalProfile } from './professional-profile';
import { PeopleDirectoryEntry } from './people-directory';

export interface CommunityUser {
  id: string;

  // =========================================================
  // Identity
  // =========================================================

  displayName: string;

  firstName?: string;

  lastName?: string;

  preferredName?: string;

  photoUrl?: string;

  // =========================================================
  // Profile
  // =========================================================

  bio?: string;

  website?: string;

  // =========================================================
  // Location
  // =========================================================

  countryOfOrigin?: string;

  currentCountry?: string;

  city?: string;

  state?: string;

  // =========================================================
  // Account
  // =========================================================

  role?: 'user' | 'admin';

  // =========================================================
  // Timestamps
  // =========================================================

  createdAt?: Timestamp | null;

  updatedAt?: Timestamp | null;

  /**
   * Headline, experience, education, skills, languages, portfolio,
   * interests, open to and certificates shown (professional-profile.ts).
   * Always present when read through CommunityUserService (empty when the
   * member hasn't filled it in).
   */
  professional?: ProfessionalProfile;

  /** The people directory entry, written by Zebron's server (null until then). */
  directory?: PeopleDirectoryEntry | null;
}

