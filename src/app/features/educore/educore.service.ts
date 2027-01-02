import { Injectable, computed, inject, signal } from '@angular/core';
import {
  DocumentData, Firestore, QueryDocumentSnapshot, collection, doc, getCountFromServer, getDoc, getDocs, getFirestore, limit, orderBy, query, startAfter, where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { getBlob, ref } from 'firebase/storage';

import { I18nService } from '../../core/i18n/i18n.service';
import { firebaseApp, firebaseAuth, firebaseFunctions } from '../../core/services/firebase-config';
import { firebaseStorage } from '../../core/services/firebase-storage';
import { CardState, ClosedResults, FeeLine, MAY, OFFICE, Payment, Pupil, PupilAccount, PupilDetails, ROLES, ReportCard, Right, Role, STARTING_PARTS, School, SchoolClass, StaffPerson, Subject, Teaching, TwoNames, Year, byName, inSchoolOrder, matches, searchTerm, startingYear } from './educore-model';
import { PupilMarks } from './educore-results';
import { Announcement, Book, Club, SchoolCalendar } from './life/life-model';
import { PortalSettings, portalSettings } from './portal/portal-model';
import type { ClassSummary, FeesSummary, HomeLayout } from './home/home-model';

type Data = Record<string, unknown>;
/** The shared database of business data; an organization can have its own (tenants/{org}.dataHome). */
const SHARED_DATABASE = 'zebron-pos';
const LAST_SCHOOL = 'zb-educore-school';
export const PAGE_SIZE = 50;

/** new: the organization's owner opens the first school; no-role: nobody gave this person a role. */
export type EducoreState = 'loading' | 'off' | 'new' | 'no-role' | 'ready' | 'error';

/** A refusal in the person's language, ending in its error ID (ZEB-EDU-ERR-001). */
export class EducoreFailure extends Error {}

const toCards = (data: DocumentData | undefined): CardState => {
  const cards = (data?.['cards'] ?? {}) as Data;
  return { closed: data?.['closed'] === true, pending: data?.['cardsPending'] === true || !number(cards['version']), version: number(cards['version']), shown: number(data?.['shownToParents']), on: text(cards['on']), byName: text(cards['byName']) };
};
const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const number = (value: unknown): number => (typeof value === 'number' ? value : 0);
const list = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);
export const requestId = (): string => crypto.randomUUID().replace(/-/g, '').slice(0, 20);

const toSchool = (id: string, data: DocumentData): School => ({
  id, name: text(data['name']), town: text(data['town']), language: text(data['language']) || 'fr', numberPrefix: text(data['numberPrefix']),
  currentYearId: text(data['currentYearId']), pupilCount: number(data['pupilCount']), scale: data['scale'],
  markParts: list(data['markParts']).length ? list(data['markParts']) : [...STARTING_PARTS],
  teacherCount: typeof data['teacherCount'] === 'number' ? data['teacherCount'] : null,
  home: list((data['home'] as Data | undefined)?.['widgets']).length ? (data['home'] as HomeLayout) : null,
  image: text(data['image']),
  portals: portalSettings(data['portals']),
  about: { motto: { en: text(data['about']?.motto?.en), fr: text(data['about']?.motto?.fr) }, photo: text(data['about']?.photo), rules: { en: text(data['about']?.rules?.en), fr: text(data['about']?.rules?.fr) }, rulesSection: text(data['about']?.rulesSection) },
});
const toClass = (id: string, data: DocumentData): SchoolClass => ({
  id, yearId: text(data['yearId']), name: text(data['name']), sortName: text(data['sortName']), subjects: list(data['subjects']), pupilCount: number(data['pupilCount']),
});
const toPupil = (id: string, data: DocumentData): Pupil => ({
  id, number: text(data['number']), lastName: text(data['lastName']), firstName: text(data['firstName']), status: data['status'] === 'left' ? 'left' : 'active',
  classId: text(data['classId']), enrolments: list(data['enrolments']), leftOn: text(data['leftOn']), leftReason: text(data['leftReason']),
});
const toAccount = (data: DocumentData): PupilAccount => ({
  pupilId: text(data['pupilId']), yearId: text(data['yearId']), paid: number(data['paid']), discount: number(data['discount']), discountReason: text(data['discountReason']),
});
const toPayment = (id: string, data: DocumentData): Payment => ({
  id, receipt: text(data['receipt']), pupilId: text(data['pupilId']), pupilNumber: text(data['pupilNumber']), pupilName: text(data['pupilName']), yearId: text(data['yearId']), className: text(data['className']),
  amount: number(data['amount']), method: data['method'], reference: text(data['reference']), left: number(data['left']), day: text(data['day']), byName: text(data['byName']),
  cancelledOn: text(data['cancelledOn']), cancelReason: text(data['cancelReason']), cancelledByName: text(data['cancelledByName']),
});
const newestFirst = (payments: Payment[]): Payment[] => payments.sort((a, b) => b.receipt.localeCompare(a.receipt, 'fr', { numeric: true }));
const rolesOf = (value: unknown): Role[] => ROLES.filter((role) => list<string>(value).includes(role));

/**
 * Data of the school application (ZEB-EDU-ARC-001). The browser reads the
 * organization's records from the zebron-pos database, whose firestore.rules
 * decide who sees what; every change goes through the callable educoreAction.
 * Lists are read when a page opens, never listened to. Nothing about pupils is
 * kept on the device.
 */
@Injectable({ providedIn: 'root' })
export class EducoreService {
  private readonly i18n = inject(I18nService);

  readonly organizationId = signal('');
  readonly state = signal<EducoreState>('loading');
  readonly schools = signal<School[]>([]);
  readonly schoolId = signal('');
  readonly roles = signal<Role[]>([]);
  readonly teaching = signal<Teaching[]>([]);
  readonly years = signal<Year[]>([]);
  readonly subjects = signal<Subject[]>([]);
  /** The classes this person sees in the current school year. */
  readonly classes = signal<SchoolClass[]>([]);
  /** The organization's owner: has every right in every school, and opens new ones. */
  readonly organizationOwner = signal(false);

  readonly school = computed(() => this.schools().find((school) => school.id === this.schoolId()) ?? null);
  readonly year = computed(() => this.years().find((year) => year.id === this.school()?.currentYearId) ?? null);
  readonly office = computed(() => this.roles().some((role) => OFFICE.includes(role)));
  readonly base = computed(() => `/partner/org/${this.organizationId()}/educore`);

  private db: Firestore = getFirestore(firebaseApp, SHARED_DATABASE);
  private uid = '';
  private turn = 0;
  private subjectsLoaded: Promise<void> | null = null;

  may(right: Right): boolean {
    return this.roles().some((role) => (MAY[right] as readonly Role[]).includes(role));
  }
  /** A name in the person's language. */
  name(item: TwoNames | null | undefined): string {
    return item ? (this.i18n.language() === 'fr' ? item.fr : item.en) : '';
  }
  className(pupil: Pupil): string {
    return this.classes().find((item) => item.id === pupil.classId)?.name ?? (pupil.classId ? (pupil.enrolments.at(-1)?.className ?? '') : '');
  }

  // ---------------------------------------------------------- opening

  async open(organizationId: string, again = false): Promise<void> {
    const uid = firebaseAuth.currentUser?.uid ?? '';
    if (!again && organizationId === this.organizationId() && uid === this.uid && this.state() === 'ready') return;
    const turn = ++this.turn;
    this.uid = uid;
    this.organizationId.set(organizationId);
    this.state.set('loading');
    this.clearSchool();
    this.schools.set([]);
    let state: EducoreState;
    try {
      state = await this.load(organizationId);
    } catch (error) {
      console.error('[EduCore] Could not be opened.', error);
      state = 'error';
    }
    if (turn === this.turn) this.state.set(state);
  }

  private async load(organizationId: string): Promise<EducoreState> {
    const token = await firebaseAuth.currentUser?.getIdTokenResult();
    const role = ((token?.claims['zorg'] ?? {}) as Record<string, string>)[organizationId];
    this.organizationOwner.set(role === 'org_owner');
    if (!role) return 'no-role';
    this.db = getFirestore(firebaseApp, SHARED_DATABASE);
    const tenant = await getDoc(doc(this.db, 'tenants', organizationId));
    if (tenant.get('educore') !== true) return 'off';
    const home = text(tenant.get('dataHome')) || SHARED_DATABASE;
    if (home !== SHARED_DATABASE) this.db = getFirestore(firebaseApp, home);
    await this.loadSchools();
    if (!this.schools().length) return this.organizationOwner() ? 'new' : 'no-role';
    let last = '';
    try {
      last = localStorage.getItem(LAST_SCHOOL) ?? '';
    } catch {
      // No storage: the first school opens.
    }
    return this.loadSchool(this.schools().find((school) => school.id === last)?.id ?? this.schools()[0].id);
  }

  private async loadSchools(): Promise<void> {
    const schools = collection(this.db, 'tenants', this.organizationId(), 'schools');
    const found = await getDocs(this.organizationOwner() ? schools : query(schools, where('memberUids', 'array-contains', this.uid)));
    this.schools.set(byName(found.docs.map((item) => toSchool(item.id, item.data()))));
  }

  private clearSchool(): void {
    this.roles.set([]);
    this.teaching.set([]);
    this.years.set([]);
    this.subjects.set([]);
    this.classes.set([]);
    this.subjectsLoaded = null;
    this.forgetLife();
  }

  private async loadSchool(schoolId: string): Promise<EducoreState> {
    this.schoolId.set(schoolId);
    this.clearSchool();
    if (this.organizationOwner()) this.roles.set(['owner']);
    else {
      const me = await getDoc(this.document('staff', this.uid));
      this.roles.set(rolesOf(me.get('roles')));
      this.teaching.set(list(me.get('teaching')));
    }
    if (!this.roles().length) return 'no-role';
    await this.loadYears();
    await this.loadClasses();
    return 'ready';
  }

  async chooseSchool(schoolId: string): Promise<void> {
    try {
      localStorage.setItem(LAST_SCHOOL, schoolId);
    } catch {
      // As above.
    }
    this.state.set('loading');
    this.state.set(await this.loadSchool(schoolId).catch(() => 'error' as const));
  }

  private collection(name: string) {
    return collection(this.db, 'tenants', this.organizationId(), 'schools', this.schoolId(), name);
  }
  private document(name: string, id: string) {
    return doc(this.db, 'tenants', this.organizationId(), 'schools', this.schoolId(), name, id);
  }

  // ---------------------------------------------------------- small lists

  async loadYears(): Promise<void> {
    const found = await getDocs(this.collection('years'));
    this.years.set(found.docs.map((item) => ({ id: item.id, ...item.data() }) as Year).sort((a, b) => b.startsOn.localeCompare(a.startsOn)));
  }

  loadSubjects(again = false): Promise<void> {
    if (again) this.subjectsLoaded = null;
    return (this.subjectsLoaded ??= getDocs(this.collection('subjects'))
      .then((found) => this.subjects.set(found.docs.map((item) => ({ id: item.id, ...item.data() }) as Subject).sort((a, b) => this.name(a).localeCompare(this.name(b)))))
      .catch((error) => {
        this.subjectsLoaded = null;
        throw error;
      }));
  }

  async loadClasses(): Promise<void> {
    this.classes.set(await this.classesOf(this.school()?.currentYearId ?? ''));
  }

  /** A year's classes. A teacher reads theirs one by one: the rules refuse the whole list. */
  async classesOf(yearId: string): Promise<SchoolClass[]> {
    if (!yearId) return [];
    if (!this.office()) {
      const own = await Promise.all(this.teaching().map((item) => getDoc(this.document('classes', item.classId))));
      return inSchoolOrder(own.flatMap((item) => (item.exists() ? [toClass(item.id, item.data())] : [])).filter((item) => item.yearId === yearId));
    }
    const found = await getDocs(query(this.collection('classes'), where('yearId', '==', yearId)));
    return inSchoolOrder(found.docs.map((item) => toClass(item.id, item.data())));
  }

  async classById(id: string): Promise<SchoolClass | null> {
    const found = await getDoc(this.document('classes', id));
    return found.exists() ? toClass(found.id, found.data()) : null;
  }

  async staff(): Promise<StaffPerson[]> {
    const found = await getDocs(this.collection('staff'));
    return byName(found.docs.map((item) => ({ uid: item.id, name: text(item.get('name')), roles: rolesOf(item.get('roles')), teaching: list<Teaching>(item.get('teaching')) })));
  }

  // ---------------------------------------------------------- pupils

  /** One class whole (200 at most). */
  async pupilsOf(classId: string): Promise<Pupil[]> {
    const found = await getDocs(query(this.collection('pupils'), where('classId', '==', classId), orderBy('sortName'), limit(200)));
    return found.docs.map((item) => toPupil(item.id, item.data()));
  }

  /** The whole school, or those who left, 50 at a time (not for teachers). */
  async allPupils(status: 'active' | 'left', search: string, after: QueryDocumentSnapshot | null = null): Promise<{ pupils: Pupil[]; last: QueryDocumentSnapshot | null }> {
    const term = searchTerm(search);
    const found = await getDocs(query(
      this.collection('pupils'), where('status', '==', status), ...(term ? [where('search', 'array-contains', term)] : []), orderBy('sortName'), ...(after ? [startAfter(after)] : []), limit(PAGE_SIZE),
    ));
    return {
      pupils: found.docs.map((item) => toPupil(item.id, item.data())).filter((pupil) => !term || matches(pupil, search)),
      last: found.size === PAGE_SIZE ? (found.docs.at(-1) ?? null) : null,
    };
  }

  async pupil(id: string): Promise<Pupil | null> {
    const found = await getDoc(this.document('pupils', id));
    return found.exists() ? toPupil(found.id, found.data()) : null;
  }

  async details(id: string): Promise<PupilDetails> {
    const found = await getDoc(this.document('pupilDetails', id));
    return { birthDate: text(found.get('birthDate')), sex: found.get('sex') ?? '', guardianName: text(found.get('guardianName')), guardianPhone: text(found.get('guardianPhone')) };
  }

  // ---------------------------------------------------------- fees (owner, head, bursar)

  /** The fee list of each class of a year. */
  async feesOf(yearId: string): Promise<Map<string, FeeLine[]>> {
    const found = await getDocs(query(this.collection('classFees'), where('yearId', '==', yearId)));
    return new Map(found.docs.map((item) => [item.id, list<FeeLine>(item.get('lines'))]));
  }
  async feesOfClass(classId: string): Promise<FeeLine[]> {
    return list<FeeLine>((await getDoc(this.document('classFees', classId))).get('lines'));
  }
  async accountsOf(classId: string): Promise<PupilAccount[]> {
    const found = await getDocs(query(this.collection('pupilAccounts'), where('classId', '==', classId)));
    return found.docs.map((item) => toAccount(item.data()));
  }
  async account(pupilId: string, yearId: string): Promise<PupilAccount | null> {
    const found = await getDoc(this.document('pupilAccounts', `${pupilId}_${yearId}`));
    return found.exists() ? toAccount(found.data()) : null;
  }
  async paymentsOf(pupilId: string): Promise<Payment[]> {
    const found = await getDocs(query(this.collection('payments'), where('pupilId', '==', pupilId)));
    return newestFirst(found.docs.map((item) => toPayment(item.id, item.data())));
  }
  /** Received or cancelled on a day. */
  async paymentsOn(day: string): Promise<Payment[]> {
    const parts = await Promise.all(['day', 'cancelledOn'].map((field) => getDocs(query(this.collection('payments'), where(field, '==', day)))));
    return newestFirst([...new Map(parts.flatMap((part) => part.docs).map((item) => [item.id, toPayment(item.id, item.data())])).values()]);
  }
  async payment(id: string): Promise<Payment | null> {
    const found = await getDoc(this.document('payments', id));
    return found.exists() ? toPayment(found.id, found.data()) : null;
  }

  // ---------------------------------------------------------- marks (owner, head; a teacher in their own subjects)

  /** One subject of a class in a term: marks and remarks by pupil. Asked by its key, as the rules check it. */
  async marksOf(classId: string, termId: string, subjectId: string): Promise<{ marks: Record<string, PupilMarks>; remarks: Record<string, string> }> {
    const found = await getDocs(query(this.collection('marks'), where('key', '==', `${classId}_${subjectId}`), where('termId', '==', termId)));
    return { marks: found.docs[0]?.get('marks') ?? {}, remarks: found.docs[0]?.get('remarks') ?? {} };
  }
  /** Every subject of a class in a term (owner and head). */
  async marksOfTerm(classId: string, termId: string): Promise<Record<string, Record<string, PupilMarks>>> {
    const found = await getDocs(query(this.collection('marks'), where('classId', '==', classId), where('termId', '==', termId)));
    return Object.fromEntries(found.docs.map((item) => [text(item.get('subjectId')), (item.get('marks') ?? {}) as Record<string, PupilMarks>]));
  }
  /** The terms closed for a class. */
  async closedTerms(classId: string): Promise<Set<string>> {
    const found = await getDocs(query(this.collection('classTerms'), where('classId', '==', classId)));
    return new Set(found.docs.filter((item) => item.get('closed') === true).map((item) => text(item.get('termId'))));
  }
  async closedResults(classId: string, termId: string): Promise<ClosedResults | null> {
    const found = await getDoc(this.document('classResults', `${classId}_${termId}`));
    return found.exists() ? (found.data() as ClosedResults) : null;
  }

  // ---------------------------------------------------------- report cards (owner, head)

  async cardState(classId: string, termId: string): Promise<CardState> {
    return toCards((await getDoc(this.document('classTerms', `${classId}_${termId}`))).data());
  }
  async comments(classId: string, termId: string): Promise<Record<string, string>> {
    return ((await getDoc(this.document('cardNotes', `${classId}_${termId}`))).get('comments') ?? {}) as Record<string, string>;
  }
  async cardsOfClass(classId: string, termId: string, version: number): Promise<ReportCard[]> {
    const found = await getDocs(query(this.collection('reportCards'), where('key', '==', `${classId}_${termId}_${version}`)));
    return found.docs.map((item) => item.data() as ReportCard);
  }
  /** Every card a pupil ever had, the newest first. */
  async cardsOfPupil(pupilId: string): Promise<{ id: string; card: ReportCard }[]> {
    const found = await getDocs(query(this.collection('reportCards'), where('pupilId', '==', pupilId)));
    return found.docs.map((item) => ({ id: item.id, card: item.data() as ReportCard })).sort((a, b) => b.card.publishedOn.localeCompare(a.card.publishedOn) || b.card.version - a.card.version);
  }
  async card(id: string): Promise<ReportCard | null> {
    const found = await getDoc(this.document('reportCards', id));
    return found.exists() ? (found.data() as ReportCard) : null;
  }

  // ---------------------------------------------------------- the school home

  /** Each class that was closed in a term, by class. */
  async cardStates(termId: string): Promise<Map<string, CardState>> {
    const found = await getDocs(query(this.collection('classTerms'), where('termId', '==', termId)));
    return new Map(found.docs.map((item) => [text(item.get('classId')), toCards(item.data())]));
  }
  /** The closed classes of a term of this year. A term closed before summaries existed gets its own first. */
  async resultsSummary(termId: string): Promise<Record<string, ClassSummary>> {
    const yearId = this.year()?.id ?? '';
    const read = () => getDoc(this.document('summaries', `results_${yearId}_${termId}`));
    let found = await read();
    if (!found.exists()) {
      await this.call('sumResults', { yearId, termId });
      found = await read();
    }
    return found.get('classes') ?? {};
  }
  async feesSummary(): Promise<FeesSummary | null> {
    const found = await getDoc(this.document('summaries', `fees_${this.year()?.id ?? ''}`));
    return found.exists() ? ({ ...found.data(), at: found.get('at').toDate() } as FeesSummary) : null;
  }

  /** The image the school uploaded, as an address for the page; '' without one. The browser keeps the file: its name never changes. */
  async schoolImage(): Promise<string> {
    const file = this.school()?.image;
    if (!file) return '';
    let url = this.images.get(file);
    if (!url) {
      url = URL.createObjectURL(await getBlob(ref(firebaseStorage, `organizations/${this.organizationId()}/schools/${file}`)));
      this.images.set(file, url);
    }
    return url;
  }
  private readonly images = new Map<string, string>();

  // ---------------------------------------------------------- calendar, announcements, clubs and library

  /** Read once, then again after a change here: several blocks of the home use the same record. */
  private readonly kept = new Map<string, Promise<unknown>>();
  forgetLife(): void {
    this.kept.clear();
  }
  private once<T>(key: string, read: () => Promise<T>): Promise<T> {
    let found = this.kept.get(key) as Promise<T> | undefined;
    if (!found) {
      found = read();
      this.kept.set(key, found);
      found.catch(() => this.kept.delete(key));
    }
    return found;
  }
  calendar(yearId = this.year()?.id ?? ''): Promise<SchoolCalendar> {
    return this.once(`calendar ${yearId}`, async () => {
      const found = yearId ? (await getDoc(this.document('calendar', yearId))).data() : undefined;
      return { week: list(found?.['week']).length === 7 ? found?.['week'] : null, daysOff: list(found?.['daysOff']), events: list(found?.['events']) };
    });
  }
  /** Those this person may read. The office reads all of them; a teacher those of their role and their classes. */
  announcements(): Promise<Announcement[]> {
    return this.once('announcements', async () => {
      const from = this.collection('announcements');
      const keys = [...this.roles(), ...this.teaching().map((item) => item.classId)];
      const parts = Array.from({ length: Math.ceil(keys.length / 30) }, (_, index) => keys.slice(index * 30, index * 30 + 30));
      const found = await Promise.all(this.may('news') ? [getDocs(from)] : parts.map((part) => getDocs(query(from, where('audience', 'array-contains-any', part)))));
      const items = new Map(found.flatMap((part) => part.docs).map((item) => [item.id, { id: item.id, ...item.data() } as Announcement]));
      return [...items.values()].sort((a, b) => b.from.localeCompare(a.from) || Number(b.important) - Number(a.important));
    });
  }
  clubs(): Promise<Club[]> {
    return this.once('clubs', async () => byName((await getDocs(this.collection('clubs'))).docs.map((item) => ({ id: item.id, name: this.name(item.data() as TwoNames), ...item.data() }) as unknown as Club & { name: string })));
  }
  clubCount(): Promise<number> {
    return this.once('clubCount', async () => (await getCountFromServer(query(this.collection('clubs'), where('active', '==', true)))).data().count);
  }
  library(): Promise<Book[]> {
    return this.once('library', async () => byName((await getDocs(this.collection('library'))).docs.map((item) => ({ id: item.id, name: this.name(item.data() as TwoNames), ...item.data() }) as unknown as Book & { name: string })));
  }
  libraryCounts(shelves: readonly string[]): Promise<number[]> {
    return this.once('libraryCounts', () => Promise.all(shelves.map(async (shelf) => (await getCountFromServer(query(this.collection('library'), where('shelf', '==', shelf)))).data().count)));
  }
  /** A PDF of the library, as an address to open. */
  async libraryFile(file: string): Promise<string> {
    return URL.createObjectURL(await getBlob(ref(firebaseStorage, `organizations/${this.organizationId()}/schools/${file}`)));
  }
  portals(): PortalSettings {
    return this.school()?.portals ?? portalSettings(null);
  }

  /** 12.5 as the person writes it; an average always with two decimals. */
  mark(value: number, language?: string): string {
    return value.toLocaleString(this.locale(language), { maximumFractionDigits: 2, useGrouping: false });
  }
  average(value: number, language?: string): string {
    return value.toLocaleString(this.locale(language), { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });
  }

  money(amount: number): string {
    return `${amount.toLocaleString(this.locale())}\u00a0FCFA`;
  }
  day(date: string, language?: string): string {
    return date ? new Date(`${date}T12:00:00`).toLocaleDateString(this.locale(language)) : '';
  }
  private locale(language: string = this.i18n.language()): string {
    return language === 'fr' ? 'fr-FR' : 'en-GB';
  }

  // ---------------------------------------------------------- changes

  call<T = Data>(op: string, data: Data = {}): Promise<T> {
    return this.asked(() => httpsCallable<Data, T>(firebaseFunctions, 'educoreAction')({ organizationId: this.organizationId(), schoolId: this.schoolId(), op, ...data }));
  }
  /** A call of a function of the school, with its refusals in the person's language. */
  async asked<T>(run: () => Promise<{ data: T }>): Promise<T> {
    try {
      return (await run()).data;
    } catch (error) {
      const { code, details } = (error ?? {}) as { code?: string; details?: { id?: string; template?: string; params?: Record<string, string | number> } };
      if (details?.id && details.template) throw new EducoreFailure(this.message(details.id, details.template, details.params));
      if (code === 'functions/unavailable' || code === 'functions/internal' || code === 'functions/deadline-exceeded' || !navigator.onLine) {
        throw new EducoreFailure(this.i18n.t('Zebron could not be reached. Check your connection and try again.'));
      }
      throw error;
    }
  }

  async createSchool(school: Data, id: string): Promise<void> {
    const { schoolId } = await this.call<{ schoolId: string }>('createSchool', { requestId: id, school, year: startingYear(new Date()) });
    await this.loadSchools();
    await this.chooseSchool(schoolId);
  }

  /** After a change of the school itself, its years or its classes. */
  async refresh(): Promise<void> {
    await Promise.all([this.loadSchools(), this.loadYears()]);
    await this.loadClasses();
  }

  message(id: string, template: string, params: Record<string, string | number> = {}): string {
    const shown = Object.fromEntries(Object.entries(params).map(([key, value]) => [key, typeof value === 'number' ? value.toLocaleString(this.locale()) : value]));
    return `${this.i18n.t(template, shown)} (${id})`;
  }

  /** Any error as a sentence to show. */
  explain(error: unknown): string {
    if (error instanceof EducoreFailure) return error.message;
    if ((error as { code?: string })?.code === 'permission-denied') return this.message('ZEDU-ACC-002', 'Your role in this school does not allow this.');
    if (!navigator.onLine) return this.i18n.t('You are offline. This page needs a connection.');
    return this.i18n.t('That did not work. Try again.');
  }
}
