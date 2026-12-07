import { Injectable, inject } from '@angular/core';
import { collection, doc, getDoc, getDocs, orderBy, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { AuthService } from '../services/auth.service';
import { firebaseFunctions, firestore } from '../services/firebase-config';
import {
  isVersion,
  missingPolicies,
  MissingPolicy,
  POLICY_DEFINITIONS,
  PolicyAcceptance,
  PolicyId,
  PolicyScope,
  PolicyState,
} from './policies';

/** How an acceptance was given (the rules accept only these). */
export type AcceptanceContext = 'sign-up' | 'first-use' | 'renewal';

export interface PolicyVersion {
  version: string;
  material: boolean;
  summary: string;
  url: string;
  publishedAt: Date | null;
  publishedBy: string;
}

/**
 * Reads which policies are required and records acceptances
 * (ZEB-GOV-POL-001 section 5). The policies are read once per visit; a
 * person's acceptances once per sign-in. If Firestore cannot be read, no
 * policy is asked for: the site keeps working.
 */
@Injectable({ providedIn: 'root' })
export class PolicyService {
  private readonly auth = inject(AuthService);

  private statesPromise: Promise<PolicyState[]> | null = null;
  private accepted: { uid: string; promise: Promise<PolicyAcceptance[]> } | null = null;

  /** Every policy's current and required version. */
  states(): Promise<PolicyState[]> {
    this.statesPromise ??= getDocs(collection(firestore, 'policies'))
      .then((snapshot) =>
        POLICY_DEFINITIONS.map((policy) => {
          const data = snapshot.docs.find((d) => d.id === policy.id)?.data() ?? {};
          return {
            id: policy.id,
            currentVersion: isVersion(data['currentVersion']) ? data['currentVersion'] : null,
            requiredVersion: isVersion(data['requiredVersion']) ? data['requiredVersion'] : null,
          };
        }),
      )
      .catch((error) => {
        console.warn('Policies could not be read; none is asked for.', error);
        this.statesPromise = null;
        return [];
      });
    return this.statesPromise;
  }

  /** The signed-in person's acceptances. */
  private acceptances(uid: string): Promise<PolicyAcceptance[]> {
    if (this.accepted?.uid !== uid) {
      const promise = getDocs(query(collection(firestore, 'policyAcceptances'), where('uid', '==', uid)))
        .then((snapshot) =>
          snapshot.docs.map((d) => ({ policyId: String(d.data()['policyId'] ?? ''), version: String(d.data()['version'] ?? '') })),
        )
        .catch((error) => {
          console.warn('Your policy acceptances could not be read.', error);
          if (this.accepted?.promise === promise) this.accepted = null;
          throw error;
        });
      this.accepted = { uid, promise };
    }
    return this.accepted.promise;
  }

  /** What the signed-in person must accept before using a scope (empty if signed out or unreadable). */
  async missing(scope: PolicyScope): Promise<MissingPolicy[]> {
    const uid = this.auth.firebaseUser()?.uid;
    if (!uid) return [];
    try {
      const [states, acceptances] = await Promise.all([this.states(), this.acceptances(uid)]);
      return missingPolicies(scope, states, acceptances);
    } catch {
      return [];
    }
  }

  /**
   * Records the signed-in person's acceptance of these policies' current
   * versions (on the server: acceptPolicies records the time, and a policy
   * accepted before at an older version as a renewal).
   */
  async accept(
    policies: readonly { policy: { id: PolicyId }; version: string }[],
    context: AcceptanceContext,
    language: string,
  ): Promise<void> {
    const uid = this.auth.firebaseUser()?.uid;
    if (!uid) throw new Error('Sign in first.');
    if (!policies.length) return;
    await httpsCallable(firebaseFunctions, 'acceptPolicies')({
      policies: policies.map(({ policy, version }) => ({ policyId: policy.id, version })),
      context: context === 'sign-up' ? 'sign-up' : 'first-use',
      language: language === 'fr' ? 'fr' : 'en',
    });
    const recorded = policies.map(({ policy, version }) => ({ policyId: policy.id, version }));
    const previous = this.accepted?.uid === uid ? this.accepted.promise.catch(() => []) : Promise.resolve([]);
    this.accepted = { uid, promise: previous.then((list) => [...list, ...recorded]) };
  }

  /**
   * At sign-up: the person ticked the box for the platform policies, so
   * record every platform policy that has a published version.
   */
  async acceptAtSignUp(language: string): Promise<void> {
    this.statesPromise = null;
    const states = await this.states();
    const toAccept = POLICY_DEFINITIONS.filter((policy) => policy.scope === 'platform').flatMap((policy) => {
      const version = states.find((state) => state.id === policy.id)?.currentVersion;
      return version ? [{ policy, version }] : [];
    });
    await this.accept(toAccept, 'sign-up', language);
  }

  /** One version's change summary and link (empty if unreadable). */
  async versionNote(policyId: PolicyId, version: string): Promise<{ summary: string; url: string }> {
    try {
      const data = (await getDoc(doc(firestore, 'policies', policyId, 'versions', version))).data() ?? {};
      return { summary: String(data['summary'] ?? ''), url: String(data['url'] ?? '') };
    } catch {
      return { summary: '', url: '' };
    }
  }

  /** Forget what was read, after an administrator publishes. */
  refresh(): void {
    this.statesPromise = null;
    this.accepted = null;
  }

  // ---------------------------------------------------------------
  // Administration (platform administrators; the rules check it)
  // ---------------------------------------------------------------

  async versions(policyId: PolicyId): Promise<PolicyVersion[]> {
    const snapshot = await getDocs(query(collection(firestore, 'policies', policyId, 'versions'), orderBy('publishedAt', 'desc')));
    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        version: d.id,
        material: data['material'] === true,
        summary: String(data['summary'] ?? ''),
        url: String(data['url'] ?? ''),
        publishedAt: typeof data['publishedAt']?.toDate === 'function' ? data['publishedAt'].toDate() : null,
        publishedBy: String(data['publishedBy'] ?? ''),
      };
    });
  }

  /**
   * Publishes a version (publishPolicyVersion). A material version becomes
   * the required one, so everyone is asked to accept it; a minor one keeps
   * the required version.
   */
  async publish(policyId: PolicyId, input: { version: string; material: boolean; summary: string; url: string }): Promise<void> {
    await httpsCallable(firebaseFunctions, 'publishPolicyVersion')({ policyId, ...input });
    this.refresh();
  }

  /** Require the current version from everyone, or stop requiring the policy (setPolicyRequired). */
  async setRequired(policyId: PolicyId, required: boolean): Promise<void> {
    await httpsCallable(firebaseFunctions, 'setPolicyRequired')({ policyId, required });
    this.refresh();
  }
}
