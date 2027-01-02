/* eslint-disable max-len */
/**
 * The example sets of Employees and of My work (ZEB-PLT-ARC-011 section 16):
 * the people of the invented shop, and what they have to do. Every
 * organization has both pages, so neither set switches an application on.
 *
 * The records are made with the applications' own checks and shapes
 * (employees-core.ts, work-core.ts); tests/integration/demo-space.test.ts
 * compares them with what employeeAction and workAction write.
 *
 * The people have no account, no email, no phone, no pay and no documents.
 * My work gives tasks to members only, so their names are kept in `demoPeople`
 * on the demo's organization document, where work.ts reads them.
 */
import {FieldValue, Timestamp, getFirestore} from "firebase-admin/firestore";
import {ChecklistItem, DEFAULT_ONBOARDING_STEPS, EmployeeType, checkEmployeeInput, checklistFromTemplate, tickChecklist} from "../employees-core";
import {Home} from "../inventory/inventory-store";
import {staffOf} from "../work";
import {Person, Task, TaskInput, addComment, addDays, dayIn, moveTask, newTask} from "../work-core";
import {DemoLanguage} from "./demo-inventory";

/** Bump when the examples change: a demo says which one filled it. */
export const EMPLOYEES_SET_VERSION = 1;
export const WORK_SET_VERSION = 1;

/** Tasks of their own for at most so many people: a demo stays small. */
export const MOST_PEOPLE = 20;
const DAY = 86_400_000;
const KEEP_CLOSED_DAYS = 365;

/** `starts`: days from today. `managed`: Estelle is their manager. `steps`: what is done of the onboarding. */
interface Worker {id: string; name: string; fr: string; en: string; type: EmployeeType; starts: number; managed: boolean; steps: string[]}

const EVERYTHING = ["contract", "id", "policies", "training", "checkin"];
/** The first three are the people of the stock and the till examples. */
export const WORKERS: readonly Worker[] = [
  {id: "demo-manager", name: "Estelle Exemple", fr: "Gérante du magasin", en: "Shop manager", type: "employee", starts: -900, managed: false, steps: EVERYTHING},
  {id: "demo-staff", name: "Bruno Exemple", fr: "Magasinier et caissier", en: "Storekeeper and cashier", type: "employee", starts: -420, managed: true, steps: EVERYTHING},
  {id: "demo-cashier", name: "Awa Exemple", fr: "Caissière", en: "Cashier", type: "employee", starts: -200, managed: true, steps: EVERYTHING},
  {id: "demo-driver", name: "Issa Exemple", fr: "Chauffeur-livreur", en: "Delivery driver", type: "contractor", starts: -90, managed: true, steps: EVERYTHING},
  {id: "demo-intern", name: "Mireille Exemple", fr: "Stagiaire en comptabilité", en: "Accounting intern", type: "intern", starts: -5, managed: true, steps: ["contract", "id"]},
  {id: "demo-new", name: "Paul Exemple", fr: "Caissier", en: "Cashier", type: "employee", starts: 10, managed: true, steps: ["contract"]},
];
const person = (id: string): Person => ({uid: id, name: WORKERS.find((worker) => worker.id === id)?.name ?? ""});
const ESTELLE = person("demo-manager");

/** The six employee records, in the form employeeAction writes. Pure. */
export function exampleEmployees(organizationId: string, language: DemoLanguage, now: number): Map<string, Record<string, unknown>> {
  return new Map(WORKERS.map((worker): [string, Record<string, unknown>] => {
    const startDate = now + worker.starts * DAY;
    const check = checkEmployeeInput({
      name: worker.name, jobTitle: worker[language], type: worker.type, startDate, city: language === "fr" ? "Ville-Exemple" : "Example Town", manager: worker.managed ? ESTELLE.name : "",
    }, true, now);
    if (!check.ok) throw new Error(`Example, employee ${worker.id}: ${check.error}`);
    let checklist: ChecklistItem[] = checklistFromTemplate(DEFAULT_ONBOARDING_STEPS);
    for (const step of worker.steps) {
      const ticked = tickChecklist(checklist, step, true, {...ESTELLE, isEmployee: false}, Math.min(now - DAY, startDate + DAY));
      if (!ticked.ok) throw new Error(`Example, step ${step}: ${ticked.error}`);
      checklist = ticked.value;
    }
    return [worker.id, {
      ...check.value, organizationId, startDate: Timestamp.fromMillis(startDate), endDate: null, endReason: "", deleteAfter: null, pay: null,
      applicationId: null, jobId: null, jobTitleApplied: "", userId: null, checklist, createdBy: ESTELLE.uid,
      createdAt: Timestamp.fromMillis(Math.min(now, startDate)), updatedAt: Timestamp.fromMillis(now),
    }];
  }));
}

type Words = Record<DemoLanguage, string>;
/** One task. `due`: days from today; `ago`: done so many days ago. */
interface Example extends Words {
  id: string;
  note?: Words;
  due: number;
  high?: true;
  repeat?: "day" | "week";
  state?: {is: "doing" | "blocked" | "done"; why?: Words; ago?: number};
  comment?: Words;
}

/** What everybody who may enter the demo finds in their own list. */
const YOURS: Example[] = [
  {id: "call", fr: "Appeler Boissons Exemple pour la livraison", en: "Call Example Drinks about the delivery", due: -2, high: true, note: {fr: "Demander quel jour les boissons arrivent.", en: "Ask which day the drinks arrive."}},
  {id: "report", fr: "Lire le rapport de caisse d’hier", en: "Read yesterday’s till report", due: 0, repeat: "day"},
  {id: "meeting", fr: "Préparer la réunion de l’équipe", en: "Prepare the team meeting", due: 3, state: {is: "doing"}, comment: {fr: "Pensez à parler des horaires de la semaine prochaine.", en: "Please also talk about next week’s working hours."}},
  {id: "insurance", fr: "Renouveler l’assurance de la camionnette", en: "Renew the insurance of the van", due: 20},
  {id: "rolls", fr: "Commander des rouleaux pour les tickets", en: "Order paper rolls for the receipts", due: -1, state: {is: "done", ago: 2}},
];

/** What the invented people have to do. */
const THEIRS: Record<string, Example[]> = {
  "demo-staff": [
    {id: "fresh", fr: "Compter les produits frais", en: "Count the fresh food", due: 0, high: true},
    {id: "shelves", fr: "Ranger la livraison dans la réserve", en: "Put the delivery away in the stock room", due: 1, state: {is: "doing"}},
  ],
  "demo-cashier": [
    {id: "count", fr: "Compter la caisse à la fermeture", en: "Count the till at closing", due: 0, repeat: "day"},
    {id: "labels", fr: "Changer les étiquettes de prix des boissons", en: "Change the price labels of the drinks", due: -3},
  ],
  "demo-driver": [
    {id: "garage", fr: "Amener la camionnette au garage", en: "Take the van to the garage", due: 2, state: {is: "blocked", why: {fr: "Le garage n’a pas de place cette semaine.", en: "The garage has no place this week."}}},
    {id: "deliver", fr: "Livrer la commande du Restaurant Exemple", en: "Deliver the order of the Example Restaurant", due: 0},
  ],
  "demo-intern": [
    {id: "invoices", fr: "Classer les factures des fournisseurs", en: "Sort the invoices of the suppliers", due: 4, repeat: "week"},
  ],
};

type SavedTask = Task & {expireAt: Timestamp | null};

function exampleTask(example: Example, assignee: Person, language: DemoLanguage, today: string, now: number): SavedTask {
  const input: TaskInput = {
    title: example[language], note: example.note?.[language] ?? "", due: addDays(today, example.due), high: example.high ?? false, repeat: example.repeat ?? "none", repeatDay: 0,
  };
  const task = newTask(input, assignee, ESTELLE, now - 5 * DAY);
  const {state, comment} = example;
  if (state) moveTask(task, state.is, state.why?.[language], addDays(today, -(state.ago ?? 0)));
  if (comment) addComment(task, ESTELLE, comment[language], now - DAY);
  return {...task, expireAt: task.open ? null : Timestamp.fromMillis(now + KEEP_CLOSED_DAYS * DAY)};
}

/** The tasks of the invented people. Pure. */
export const exampleTasks = (language: DemoLanguage, today: string, now: number): Map<string, SavedTask> =>
  new Map(Object.entries(THEIRS).flatMap(([id, examples]) => examples.map((example): [string, SavedTask] => [`demo-${example.id}`, exampleTask(example, person(id), language, today, now)])));

/** The tasks of somebody who may enter the demo. Pure. */
export const tasksFor = (member: Person, language: DemoLanguage, today: string, now: number): Map<string, SavedTask> =>
  new Map(YOURS.map((example) => [`demo-${example.id}-${member.uid}`, exampleTask(example, member, language, today, now)]));

const TEAMS = [
  {id: "demo-till", fr: "Équipe des caisses", en: "Till team", lead: "demo-cashier", members: ["demo-staff"]},
  {id: "demo-stock", fr: "Réserve et livraisons", en: "Stock room and deliveries", lead: "demo-staff", members: ["demo-driver"]},
];

const organizationRef = (organizationId: string) => getFirestore().doc(`organizations/${organizationId}`);

export async function fillEmployees(home: Home, language: DemoLanguage): Promise<void> {
  const batch = getFirestore().batch();
  const employees = organizationRef(home.organizationId).collection("employees");
  exampleEmployees(home.organizationId, language, Date.now()).forEach((record, id) => batch.set(employees.doc(id), record));
  await batch.commit();
}

export async function fillWork(home: Home, language: DemoLanguage): Promise<void> {
  const organization = organizationRef(home.organizationId);
  const now = Date.now();
  const today = dayIn((await organization.get()).get("timeZone"), now);
  const batch = getFirestore().batch();
  exampleTasks(language, today, now).forEach((task, id) => batch.set(organization.collection("workTasks").doc(id), task));
  for (const team of TEAMS) {
    const lead = person(team.lead);
    batch.set(organization.collection("workTeams").doc(team.id), {
      name: team[language], leadUid: lead.uid, leadName: lead.name, members: team.members.map(person), updatedAt: FieldValue.serverTimestamp(),
    });
  }
  // Who can be given a task: everybody who already works here.
  batch.update(organization, {demoPeople: WORKERS.filter((worker) => worker.starts <= 0).map(({id}) => person(id))});
  await batch.commit();
  await giveOwnTasks(home.organizationId, language);
}

/** Tasks of their own for the people in the demo who have none yet: when it is filled, and when staff are let in later. */
export async function giveOwnTasks(organizationId: string, language: DemoLanguage): Promise<void> {
  const organization = organizationRef(organizationId);
  const tasks = organization.collection("workTasks");
  const [found, members] = await Promise.all([organization.get(), staffOf(organizationId)]);
  const some = members.slice(0, MOST_PEOPLE);
  if (!some.length) return;
  const now = Date.now();
  const today = dayIn(found.get("timeZone"), now);
  const given = await getFirestore().getAll(...some.map((member) => tasks.doc(`demo-${YOURS[0].id}-${member.uid}`)));
  const batch = getFirestore().batch();
  some.filter((_, index) => !given[index].exists)
    .forEach((member) => tasksFor(member, language, today, now).forEach((task, id) => batch.set(tasks.doc(id), task)));
  await batch.commit();
}
