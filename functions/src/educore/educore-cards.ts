/* eslint-disable max-len */
/**
 * Zebron EduCore: report cards (ZEB-EDU-ARC-001 section 13). They are made from
 * the results kept when a term is closed. A published card holds everything it
 * prints and is never changed: a correction makes a new version for the class.
 */
import {FieldValue} from "firebase-admin/firestore";
import {Data, EducoreError, LIMITS, Scale, checkTexts} from "./educore-core";
import {Mark, MarkPart, PupilMarks, TermResults} from "./educore-results";
import {Context, audit, need, today} from "./educore-store";
import {Place, notClosed, readPlace} from "./educore-marks";

const now = () => FieldValue.serverTimestamp();

interface CardSubject {
  id: string; en: string; fr: string; coefficient: number;
  /** By kind of mark, in the order of `parts`; null: it was missing. */
  marks: (Mark | null)[];
  average: number | null; rank: number; classAverage: number | null; remark: string;
}
/** One pupil's report card. The web app reads the same fields (educore-model.ts). */
export interface ReportCard {
  key: string; version: number; replaces: {version: number; on: string} | null;
  yearId: string; classId: string; termId: string; pupilId: string;
  school: {name: string; town: string; language: string}; yearName: string; className: string; term: {en: string; fr: string};
  pupil: {number: string; name: string; birthDate: string; sex: string};
  scale: Scale; parts: MarkPart[]; subjects: CardSubject[];
  average: number | null; rank: number; ranked: number; classAverage: number | null; highest: number | null; lowest: number | null;
  comment: string; closedOn: string; publishedOn: string; publishedByName: string;
}
type Kept = TermResults & {scale: Scale; parts: MarkPart[]; closedOn: string};

/** The comment of the head on each pupil, once the results are final. */
async function saveComments(context: Context, data: Data): Promise<Data> {
  need(context, "results");
  const comments = checkTexts(data.comments, LIMITS.comment);
  const count = Object.keys(comments).length;
  if (!count) throw new EducoreError("ZEDU-CRD-001", "There is no comment to save.");
  const done = await context.home.db.runTransaction(async (transaction) => {
    const place = await readPlace(context, transaction, data);
    if (!place.closed) throw notClosed();
    const known = new Set(((await transaction.get(place.results)).get("pupils") as TermResults["pupils"]).map((item) => item.id));
    if (Object.keys(comments).some((pupilId) => !known.has(pupilId))) throw new EducoreError("ZEDU-CRD-001", "A pupil is not in the results of this term. Reload the page.", "failed-precondition");
    transaction.set(context.school.collection("cardNotes").doc(place.state.id), {
      yearId: place.yearId, classId: place.classId, termId: place.term.id, updatedBy: context.caller.uid, updatedAt: now(),
      comments: Object.fromEntries(Object.entries(comments).map(([pupilId, text]) => [pupilId, text ?? FieldValue.delete()])),
    }, {merge: true});
    transaction.update(place.state, {cardsPending: true, updatedAt: now()});
    return place;
  });
  await audit(context.home, context.caller, "updated", "comments", done.state.id, done.className, `Report card comments of ${done.className}, ${done.term.en}: ${count} changed`);
  return {ok: true};
}

/** The cards of a class as they would be printed now. */
function cardsOf(context: Context, place: Place, school: Data, kept: Kept, details: Map<string, Data>, marks: Map<string, Data>, comments: Record<string, string>): ReportCard[] {
  const before = place.closing.get("cards") as {version: number; on: string} | undefined;
  const version = (before?.version ?? 0) + 1;
  const of = (subjectId: string, field: string) => (marks.get(subjectId)?.[field] ?? {}) as Record<string, unknown>;
  return kept.pupils.map((pupil) => ({
    key: `${place.state.id}_${version}`, version, replaces: before ? {version: before.version, on: before.on} : null,
    yearId: place.yearId, classId: place.classId, termId: place.term.id, pupilId: pupil.id,
    school: {name: String(school.name ?? ""), town: String(school.town ?? ""), language: school.language === "en" ? "en" : "fr"},
    yearName: place.yearName, className: place.className, term: {en: place.term.en, fr: place.term.fr},
    pupil: {number: pupil.number, name: pupil.name, birthDate: String(details.get(pupil.id)?.birthDate ?? ""), sex: String(details.get(pupil.id)?.sex ?? "")},
    scale: kept.scale, parts: kept.parts,
    subjects: pupil.subjects.map((item, index) => {
      const {en, fr, coefficient, average: classAverage} = kept.subjects[index];
      const row = (of(item.id, "marks")[pupil.id] ?? {}) as PupilMarks;
      return {id: item.id, en, fr, coefficient, classAverage, marks: kept.parts.map((part) => row[part.id] ?? null), average: item.average, rank: item.rank, remark: String(of(item.id, "remarks")[pupil.id] ?? "")};
    }),
    average: pupil.average, rank: pupil.rank, ranked: kept.ranked, classAverage: kept.average, highest: kept.highest, lowest: kept.lowest,
    comment: comments[pupil.id] ?? "", closedOn: kept.closedOn, publishedOn: today(), publishedByName: context.caller.name,
  }));
}

/** Makes the cards of a class: `preview` shows them without keeping anything. */
async function publishCards(context: Context, data: Data): Promise<Data> {
  need(context, "results");
  const preview = data.preview === true;
  const {place, cards} = await context.home.db.runTransaction(async (transaction) => {
    const place = await readPlace(context, transaction, data);
    if (!place.closed) throw notClosed();
    if (!preview && place.closing.get("cards") && place.closing.get("cardsPending") !== true) {
      throw new EducoreError("ZEDU-CRD-002", "Nothing changed since the report cards were published.", "failed-precondition");
    }
    const [school, results, notes] = await transaction.getAll(context.school, place.results, context.school.collection("cardNotes").doc(place.state.id));
    const kept = results.data() as Kept;
    // No mark can change while the term is closed.
    const found = await transaction.get(context.school.collection("marks").where("classId", "==", place.classId).where("termId", "==", place.term.id));
    const details = await transaction.getAll(...kept.pupils.map((pupil) => context.school.collection("pupilDetails").doc(pupil.id)));
    const cards = cardsOf(
      context, place, school.data() ?? {}, kept, new Map(details.map((item) => [item.id, item.data() ?? {}])),
      new Map(found.docs.map((item) => [String(item.get("subjectId")), item.data()])), (notes.get("comments") ?? {}) as Record<string, string>,
    );
    if (!preview) {
      const {version, publishedOn, publishedByName} = cards[0];
      for (const card of cards) transaction.create(context.school.collection("reportCards").doc(`${place.state.id}_${card.pupilId}_${version}`), {...card, at: now()});
      transaction.update(place.state, {cards: {version, on: publishedOn, byName: publishedByName, count: cards.length}, cardsPending: false, updatedAt: now()});
    }
    return {place, cards};
  });
  if (preview) return {cards};
  const {version} = cards[0];
  await audit(context.home, context.caller, "created", "cards", `${place.state.id}_${version}`, place.className, `Report cards published: ${place.className}, ${place.term.en}, version ${version}, ${cards.length} pupils`, true);
  return {version};
}

export const CARD_ACTIONS: Record<string, (context: Context, data: Data) => Promise<Data>> = {saveComments, publishCards};
