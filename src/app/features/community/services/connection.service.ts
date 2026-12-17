import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

import { AuthService } from '../../../core/services/auth.service';
import { firebaseFunctions, firestore } from '../../../core/services/firebase-config';
import { NetworkBadgesService } from '../../../core/services/network-badges.service';
import { Connection, ConnectionAction, ConnectionState, connectionState, readConnection } from '../models/connections';
import { CommunityUserService } from './community-user.service';

/** Most connections loaded on My network at once. */
const CONNECTIONS_SHOWN = 300;

/**
 * The signed-in member's connections and invitations (models/connections.ts).
 * Reads only the member's own connection documents (rules: participants),
 * pending ones when a network page first opens (for the Network badge),
 * accepted ones when My network opens; changes go through connectionAction.
 */
@Injectable({ providedIn: 'root' })
export class ConnectionService {
  private readonly auth = inject(AuthService);
  private readonly badges = inject(NetworkBadgesService);
  private readonly users = inject(CommunityUserService);

  readonly pending = signal<Connection[]>([]);
  readonly connections = signal<Connection[]>([]);
  readonly pendingLoaded = signal(false);
  readonly connectionsLoaded = signal(false);

  private readonly uid = computed(() => this.auth.firebaseUser()?.uid ?? '');
  readonly received = computed(() => this.pending().filter((c) => c.recipientId === this.uid()));
  readonly sent = computed(() => this.pending().filter((c) => c.requesterId === this.uid()));

  private pendingRequest: Promise<void> | null = null;

  constructor() {
    // Another member signs in: forget the lists.
    effect(() => {
      this.uid();
      this.pending.set([]);
      this.connections.set([]);
      this.pendingLoaded.set(false);
      this.connectionsLoaded.set(false);
      this.pendingRequest = null;
    });
    effect(() => this.badges.pendingInvitations.set(this.received().length));
  }

  /** Pending invitations, sent and received (once per visit unless forced). */
  loadPending(force = false): Promise<void> {
    if (!force && this.pendingRequest) return this.pendingRequest;
    this.pendingRequest = this.fetch('pending', 120).then((list) => {
      this.pending.set(list);
      this.pendingLoaded.set(true);
    }).catch((error) => {
      this.pendingRequest = null;
      throw error;
    });
    return this.pendingRequest;
  }

  /** Accepted connections, newest first. */
  async loadConnections(): Promise<void> {
    this.connections.set(await this.fetch('accepted', CONNECTIONS_SHOWN));
    this.connectionsLoaded.set(true);
  }

  /** The viewer's state with a member, from the lists loaded. */
  stateWith(userId: string): ConnectionState {
    const viewerId = this.uid();
    const found = this.pending().find((c) => c.other.id === userId) ?? this.connections().find((c) => c.other.id === userId);
    return connectionState(viewerId, found);
  }

  /**
   * Invite, accept, ignore, withdraw or remove. Throws the server's message
   * (translated by the caller) when refused. Returns the new state.
   */
  async act(action: ConnectionAction, userId: string): Promise<ConnectionState> {
    const call = httpsCallable<{ action: ConnectionAction; userId: string }, { status: string }>(firebaseFunctions, 'connectionAction');
    const { status } = (await call({ action, userId })).data;
    // Keep the lists in step without reading again where possible.
    const existing = this.pending().find((c) => c.other.id === userId);
    this.pending.update((list) => list.filter((c) => c.other.id !== userId));
    if (status === 'accepted') {
      if (existing) this.connections.update((list) => [{ ...existing, status: 'accepted', updatedAt: new Date() }, ...list]);
      return 'connected';
    }
    if (action === 'remove') this.connections.update((list) => list.filter((c) => c.other.id !== userId));
    if (status === 'pending') {
      void this.loadPending(true);
      return 'sent';
    }
    return 'none';
  }

  private async fetch(status: 'pending' | 'accepted', max: number): Promise<Connection[]> {
    const uid = this.uid();
    if (!uid) return [];
    const snapshot = await getDocs(query(
      collection(firestore, 'connections'),
      where('userIds', 'array-contains', uid),
      where('status', '==', status),
      orderBy('updatedAt', 'desc'),
      limit(max),
    ));
    const list = snapshot.docs
      .map((d) => readConnection(d.id, d.data(), uid))
      .filter((c): c is Connection => c !== null);
    // Separated members: kept, but not shown while both are separated.
    const unreachable = await this.users.unreachableIds(list.map((c) => c.other.id));
    return list.filter((c) => !unreachable.has(c.other.id));
  }
}

/** The error text of a refused action (the server's message, or a general one). */
export function connectionErrorMessage(error: unknown): string {
  const message = (error as { message?: unknown } | null)?.message;
  const code = String((error as { code?: unknown } | null)?.code ?? '');
  if (typeof message === 'string' && message && !code.endsWith('internal') && !code.endsWith('unavailable')) return message;
  return 'Something went wrong. Please try again.';
}
