import { Injectable, inject } from '@angular/core';
import { DocumentData, QueryConstraint, QueryDocumentSnapshot, collection, doc, getDoc, getDocs, limit, orderBy, query, startAfter, where } from 'firebase/firestore';

import { InventoryService } from '../inventory.service';
import { millis } from '../stock/stock-records';
import type { Page } from '../stock/stock.service';
import { ChangeStatus, DeskSettings, PlannedChange, Problem, ProblemStatus, ServiceOffer, TicketTime, deskOf } from './service-desk-model';

const PAGE = 20;
const DAY = 86_400_000;
/** The page works its figures out from at most this many tickets. */
export const MAX_TIMES = 300;

const toProblem = (id: string, data: DocumentData): Problem => ({ ...(data as Problem), id, createdAt: millis(data['createdAt']) });
const toChange = (id: string, data: DocumentData): PlannedChange => ({ ...(data as PlannedChange), id, createdAt: millis(data['createdAt']) });
const toTime = (id: string, data: DocumentData): TicketTime => ({ ...(data as TicketTime), id });

/** Reads of the help desk, from the organization's data home, a page at a time. Every change goes through inventoryAction. */
@Injectable({ providedIn: 'root' })
export class ServiceDeskService {
  private readonly inventory = inject(InventoryService);

  private collection(name: string) {
    return collection(this.inventory.database(), 'tenants', this.inventory.organizationId(), name);
  }
  private async page<T>(name: string, map: (id: string, data: DocumentData) => T, after: QueryDocumentSnapshot | null, ...filters: QueryConstraint[]): Promise<Page<T>> {
    const snapshot = await getDocs(query(this.collection(name), ...filters, orderBy('createdAt', 'desc'), ...(after ? [startAfter(after)] : []), limit(PAGE)));
    return { items: snapshot.docs.map((item) => map(item.id, item.data())), last: snapshot.size === PAGE ? (snapshot.docs.at(-1) ?? null) : null };
  }
  private async one<T>(name: string, id: string, map: (id: string, data: DocumentData) => T): Promise<T | null> {
    const snapshot = await getDoc(doc(this.collection(name), id));
    return snapshot.exists() ? map(snapshot.id, snapshot.data()) : null;
  }

  // ---------------------------------------------------------- response times

  async settings(): Promise<DeskSettings> {
    return deskOf((await getDoc(doc(this.collection('settings'), 'serviceDesk'))).data() as Partial<DeskSettings> | undefined);
  }
  /** Requests received in the last days, newest first. */
  async times(days: number): Promise<TicketTime[]> {
    const snapshot = await getDocs(query(this.collection('ticketTimes'), where('createdAt', '>=', Date.now() - days * DAY), orderBy('createdAt', 'desc'), limit(MAX_TIMES)));
    return snapshot.docs.map((item) => toTime(item.id, item.data()));
  }
  /** What is late now, the longest first, however old it is. */
  async late(): Promise<TicketTime[]> {
    const snapshot = await getDocs(query(this.collection('ticketTimes'), where('nextDue', '<=', Date.now()), orderBy('nextDue'), limit(100)));
    return snapshot.docs.map((item) => toTime(item.id, item.data()));
  }

  // ---------------------------------------------------------- problems

  problems(status: ProblemStatus | '', after: QueryDocumentSnapshot | null): Promise<Page<Problem>> {
    return this.page('problems', toProblem, after, ...(status ? [where('status', '==', status)] : []));
  }
  problem(id: string): Promise<Problem | null> {
    return this.one('problems', id, toProblem);
  }
  async problemsOfTicket(ticketId: string): Promise<Problem[]> {
    const snapshot = await getDocs(query(this.collection('problems'), where('ticketIds', 'array-contains', ticketId), limit(5)));
    return snapshot.docs.map((item) => toProblem(item.id, item.data()));
  }
  /** Problems a request can still be added to. */
  async openProblems(): Promise<Problem[]> {
    const snapshot = await getDocs(query(this.collection('problems'), where('status', 'in', ['open', 'known']), orderBy('createdAt', 'desc'), limit(50)));
    return snapshot.docs.map((item) => toProblem(item.id, item.data()));
  }

  // ---------------------------------------------------------- planned changes

  changes(status: ChangeStatus | '', after: QueryDocumentSnapshot | null): Promise<Page<PlannedChange>> {
    return this.page('changes', toChange, after, ...(status ? [where('status', '==', status)] : []));
  }
  change(id: string): Promise<PlannedChange | null> {
    return this.one('changes', id, toChange);
  }

  // ---------------------------------------------------------- services

  /** Everyone sees what is on offer; managers also what is switched off. */
  async offers(all = false): Promise<ServiceOffer[]> {
    const snapshot = await getDocs(query(this.collection('serviceOffers'), ...(all ? [] : [where('active', '==', true)]), limit(100)));
    return snapshot.docs.map((item) => ({ ...(item.data() as ServiceOffer), id: item.id })).sort((a, b) => a.name.localeCompare(b.name));
  }
}
