import { Injectable } from '@angular/core';

import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  QueryConstraint,
  QueryDocumentSnapshot,
  serverTimestamp,
  startAfter,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';

import { firebaseAuth, firebaseFunctions, firestore } from '../../../core/services/firebase-config';
import { httpsCallable } from 'firebase/functions';

import { CommunityUser } from '../models/community-user.model';
import { ProfessionalProfile, cleanProfessionalProfile } from '../models/professional-profile';
import { PeopleFilters, hiddenFromViewer, matchesWords, normaliseText, readDirectoryEntry, searchPlan, suggestionSkills } from '../models/people-directory';

/** A page of the people directory. */
export interface PeoplePage {
  people: CommunityUser[];
  /** Pass back to load the next page; null when there is none. */
  next: QueryDocumentSnapshot | null;
}

@Injectable({
  providedIn: 'root',
})
export class CommunityUserService {

  /**
   * Public Community profiles are stored separately from private
   * account documents.
   *
   * Document IDs must match the corresponding Firebase Auth UIDs.
   */
  private readonly profilesCollection = 'communityProfiles';

  // =============================================================
  // GET USER BY ID
  // =============================================================

  /**
   * Retrieve a member's public Community profile.
   *
   * This method deliberately does not read from the private
   * /users collection.
   */
  async getUserById(
    userId: string,
  ): Promise<CommunityUser | null> {

    const id = userId.trim();

    if (!id) {
      return null;
    }

    const profileRef = doc(
      firestore,
      this.profilesCollection,
      id,
    );

    let snapshot;
    try {
      snapshot = await getDoc(profileRef);
    } catch (error) {
      // Separated members: another separated member's profile is refused.
      if ((error as { code?: string })?.code === 'permission-denied') return null;
      throw error;
    }

    if (!snapshot.exists()) {
      return null;
    }

    return this.mapUser(
      snapshot.id,
      snapshot.data(),
    );
  }


  // =============================================================
  // UPDATE PROFESSIONAL PROFILE
  // =============================================================

  /**
   * Save the signed-in member's professional profile (headline,
   * experience, education, skills, languages, portfolio, interests, open
   * to, certificates shown) on their communityProfiles document. Only
   * these fields and updatedAt change; the rules allow it for the owner
   * only. Returns what was saved (cleaned).
   */
  async updateProfessionalProfile(
    userId: string,
    profile: ProfessionalProfile,
  ): Promise<ProfessionalProfile> {
    const cleaned = cleanProfessionalProfile(profile);
    await updateDoc(doc(firestore, this.profilesCollection, userId), {
      ...cleaned,
      updatedAt: serverTimestamp(),
    });
    return cleaned;
  }


  // =============================================================
  // GET MULTIPLE USERS BY ID
  // =============================================================

  /**
   * Retrieve multiple public Community profiles.
   *
   * Duplicate IDs are removed before requests are issued.
   * Requests execute concurrently.
   */
  async getUsersByIds(
    userIds: string[],
  ): Promise<CommunityUser[]> {

    const uniqueIds = [
      ...new Set(
        userIds
          .filter(
            (userId): userId is string =>
              typeof userId === 'string',
          )
          .map(
            (userId) => userId.trim(),
          )
          .filter(Boolean),
      ),
    ];

    if (uniqueIds.length === 0) {
      return [];
    }

    const profiles = await Promise.all(
      uniqueIds.map(
        (userId) => this.getUserById(userId),
      ),
    );

    return profiles.filter(
      (profile): profile is CommunityUser =>
        profile !== null,
    );
  }


  // =============================================================
  // GET COMMUNITY USERS
  // =============================================================

  /**
   * Retrieve public profiles for Community member discovery.
   *
   * This method returns only documents from the dedicated public
   * profile collection.
   *
   * Note:
   * Firestore does not guarantee a particular order without an
   * explicit ordering clause. This initial implementation uses
   * a bounded query and does not implement pagination.
   */
  async getCommunityUsers(
    maxUsers: number = 50,
  ): Promise<CommunityUser[]> {

    const normalizedLimit = Math.max(
      1,
      Math.min(
        Math.floor(maxUsers),
        100,
      ),
    );

    const profilesRef = collection(
      firestore,
      this.profilesCollection,
    );

    const profilesQuery = query(
      profilesRef,
      limit(normalizedLimit),
    );

    const snapshot = await getDocs(
      profilesQuery,
    );

    return snapshot.docs.map(
      (profileDoc) =>
        this.mapUser(
          profileDoc.id,
          profileDoc.data(),
        ),
    );
  }


  // =============================================================
  // MAP PUBLIC COMMUNITY PROFILE
  // =============================================================

  /**
   * Convert a public Community profile document into the
   * CommunityUser model.
   *
   * Only explicitly approved public profile fields are mapped.
   *
   * In particular, this method never reads or exposes a user's
   * platform authorization role.
   */
  private mapUser(
    id: string,
    data: Record<string, unknown>,
  ): CommunityUser {

    return {
      id,

      displayName:
        this.readString(data, 'displayName') ||
        'Zebron User',

      firstName:
        this.readOptionalString(data, 'firstName'),

      lastName:
        this.readOptionalString(data, 'lastName'),

      preferredName:
        this.readOptionalString(data, 'preferredName'),

      photoUrl:
        this.readOptionalString(data, 'photoUrl'),

      bio:
        this.readOptionalString(data, 'bio'),

      website:
        this.readOptionalString(data, 'website'),

      countryOfOrigin:
        this.readOptionalString(data, 'countryOfOrigin'),

      currentCountry:
        this.readOptionalString(data, 'currentCountry'),

      city:
        this.readOptionalString(data, 'city'),

      state:
        this.readOptionalString(data, 'state'),

      createdAt:
        this.readTimestamp(data, 'createdAt'),

      updatedAt:
        this.readTimestamp(data, 'updatedAt'),

      professional:
        cleanProfessionalProfile(data),

      directory:
        readDirectoryEntry(data['directory']),
    };
  }

  // =============================================================
  // PEOPLE DIRECTORY (/community/people)
  // =============================================================

  /**
   * Members listed in the people directory that match the filters
   * (models/people-directory.ts). Firestore matches the longest search word
   * and the filters; the other words are checked here, so a page can hold
   * fewer than pageSize people while more pages remain.
   */
  /**
   * How many listed members each country has (directoryMeta/countries,
   * kept by Zebron's server), for the People page's country menu.
   */
  async directoryCountries(): Promise<Record<string, number>> {
    try {
      const snapshot = await getDoc(doc(firestore, 'directoryMeta', 'countries'));
      const counts = snapshot.data()?.['counts'];
      if (!counts || typeof counts !== 'object') return {};
      return Object.fromEntries(
        Object.entries(counts as Record<string, unknown>).filter(
          (entry): entry is [string, number] => /^[A-Z]{2}$/.test(entry[0]) && typeof entry[1] === 'number' && entry[1] > 0,
        ),
      );
    } catch {
      return {};
    }
  }

  async searchPeople(
    filters: PeopleFilters,
    after: QueryDocumentSnapshot | null = null,
    pageSize = 24,
  ): Promise<PeoplePage> {
    const plan = searchPlan(filters.text);
    const constraints: QueryConstraint[] = [where('directory.listed', '==', true), ...(await this.restrictionFilter())];
    if (filters.country) constraints.push(where('directory.country', '==', filters.country));
    if (filters.freelance) constraints.push(where('directory.freelance', '==', true));
    if (filters.jobs) constraints.push(where('directory.jobs', '==', true));
    if (plan.queryWord) constraints.push(where('directory.words', 'array-contains', plan.queryWord));
    if (after) constraints.push(startAfter(after));
    constraints.push(limit(pageSize));

    const snapshot = await getDocs(query(collection(firestore, this.profilesCollection), ...constraints));
    const viewer = await this.viewerRestriction();
    const people = snapshot.docs
      .map((profileDoc) => this.mapUser(profileDoc.id, profileDoc.data()))
      .filter((person) => matchesWords(person.directory, plan.words))
      .filter((person) => !hiddenFromViewer(viewer.restricted, viewer.id, person));
    return {
      people,
      next: snapshot.size === pageSize ? snapshot.docs[snapshot.docs.length - 1] : null,
    };
  }

  /** Listed members in a city (normalised as the directory stores it). */
  async peopleInCity(city: string, max = 12): Promise<CommunityUser[]> {
    const place = normaliseText(city);
    if (!place) return [];
    return this.listPeople([where('directory.city', '==', place)], max);
  }

  /** Listed members who share at least one of these skills. */
  async peopleWithSkills(skills: readonly string[], max = 12): Promise<CommunityUser[]> {
    const wanted = suggestionSkills(skills);
    if (!wanted.length) return [];
    return this.listPeople([where('directory.skills', 'array-contains-any', wanted)], max);
  }

  private async listPeople(filters: QueryConstraint[], max: number): Promise<CommunityUser[]> {
    const snapshot = await getDocs(
      query(
        collection(firestore, this.profilesCollection),
        where('directory.listed', '==', true),
        ...(await this.restrictionFilter()),
        ...filters,
        limit(max),
      ),
    );
    const viewer = await this.viewerRestriction();
    return snapshot.docs
      .map((profileDoc) => this.mapUser(profileDoc.id, profileDoc.data()))
      .filter((person) => !hiddenFromViewer(viewer.restricted, viewer.id, person));
  }

  // =============================================================
  // SEPARATED MEMBERS (networkRestricted)
  // =============================================================

  /**
   * Whether the signed-in member is a separated member: the token
   * claim networkRestricted, which the security rules read too (the app
   * refreshes the token when an administrator changes it, userClaims).
   */
  async viewerRestriction(): Promise<{ id: string; restricted: boolean }> {
    const user = firebaseAuth.currentUser;
    if (!user) return { id: '', restricted: false };
    try {
      const token = await user.getIdTokenResult();
      return { id: user.uid, restricted: token.claims['networkRestricted'] === true };
    } catch {
      return { id: user.uid, restricted: false };
    }
  }

  /** The filter a restricted member's profile queries need (the rules require it). */
  async restrictionFilter(): Promise<QueryConstraint[]> {
    const viewer = await this.viewerRestriction();
    return viewer.restricted ? [where('directory.restricted', '==', false)] : [];
  }

  /** Checked members (id to out of reach), kept five minutes so feeds don't read profiles again and again. */
  private readonly reachCache = new Map<string, { hidden: boolean; until: number }>();

  /**
   * Of these member ids, the ones the signed-in member must not reach:
   * other separated members, when the signed-in member is one too (empty
   * otherwise).
   */
  async unreachableIds(userIds: readonly string[]): Promise<Set<string>> {
    const viewer = await this.viewerRestriction();
    const others = [...new Set(userIds)].filter((id) => id && id !== viewer.id);
    if (!viewer.restricted || !others.length) return new Set();
    // The rules refuse another restricted member's profile to a restricted
    // viewer, so a refusal means unreachable; a readable profile is checked too.
    const unreachable = new Set<string>();
    await Promise.all(others.map(async (id) => {
      const key = viewer.id + '|' + id;
      const known = this.reachCache.get(key);
      let hidden = known?.hidden ?? false;
      if (!known || known.until < Date.now()) {
        try {
          const snapshot = await getDoc(doc(firestore, this.profilesCollection, id));
          hidden = snapshot.exists() && snapshot.get('directory.restricted') === true;
        } catch (error) {
          // Not known (offline, say): keep the last answer and ask again next time.
          if ((error as { code?: string })?.code !== 'permission-denied') {
            if (hidden) unreachable.add(id);
            return;
          }
          hidden = true;
        }
        this.reachCache.set(key, { hidden, until: Date.now() + 5 * 60_000 });
      }
      if (hidden) unreachable.add(id);
    }));
    return unreachable;
  }

  /** Platform administrators: add a member to the separated members or take them out. */
  async setNetworkRestriction(userId: string, restricted: boolean): Promise<void> {
    await httpsCallable(firebaseFunctions, 'setNetworkRestriction')({ userId, restricted });
  }


  // =============================================================
  // READ STRING
  // =============================================================

  /**
   * Read a string field with a safe fallback.
   */
  private readString(
    data: Record<string, unknown>,
    field: string,
  ): string {

    const value = data[field];

    return typeof value === 'string'
      ? value.trim()
      : '';
  }


  // =============================================================
  // READ OPTIONAL STRING
  // =============================================================

  /**
   * Read an optional string field.
   */
  private readOptionalString(
    data: Record<string, unknown>,
    field: string,
  ): string | undefined {

    const value = data[field];

    if (typeof value !== 'string') {
      return undefined;
    }

    const normalized = value.trim();

    return normalized || undefined;
  }


  // =============================================================
  // READ TIMESTAMP
  // =============================================================

  /**
   * Read a Firestore timestamp without assuming the field exists.
   */
  private readTimestamp(
    data: Record<string, unknown>,
    field: string,
  ): Timestamp | null {

    const value = data[field];

    return value instanceof Timestamp
      ? value
      : null;
  }

}