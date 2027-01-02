/* eslint-disable max-len */
/**
 * The records of Risk It or Keep It (ZEB-PLT-STR-003, section 5). No
 * collection here has a Firestore rule, so no browser reads or writes any of
 * them: everything goes through ladderAction and ladderAdminAction.
 *
 * ladderSettings/current        open or not, who checked the questions, withdrawn ones, who has seen them in Admin
 * ladderBank/current            all questions with their answers, loaded in Admin; never in the code, which is public
 * ladderPlayers/{uid}           the game now, games of the day, best days, questions seen (one record for each player)
 * ladderWeeks/{week}/ladderPlaces/{uid}  a place in the week's ranking; deleted by its expireAt after 90 days
 * ladderStats/{week}            figures of the week, no names
 * ladderReports/{id}            reported questions and nicknames
 * Nicknames and the age are those of the quiz: pickPlayers/{uid}.
 */
import {FunctionsErrorCode, HttpsError} from "firebase-functions/v2/https";

import {LadderQuestion} from "./ladder-core";
import {Data, db, now} from "./weekly-quiz-store";

const CACHE_MS = 20000;

export const ladderSettingsRef = () => db().doc("ladderSettings/current");
export const ladderBankRef = () => db().doc("ladderBank/current");
export const ladderPlayerRef = (uid: string) => db().doc(`ladderPlayers/${uid}`);
export const placesRef = (week: string) => db().collection(`ladderWeeks/${week}/ladderPlaces`);
export const ladderStatsRef = (week: string) => db().doc(`ladderStats/${week}`);

/** An error with its number in the catalogue (ZEB-PLT-ERR-001). */
export const refuseLadder = (id: string, message: string, code: FunctionsErrorCode = "failed-precondition") =>
  new HttpsError(code, message, {id: `ZPLT-RSK-${id}`});

export interface LadderSettings {
  open: boolean;
  checkedBy: string;
  withdrawn: string[];
  /** Accounts that opened the list of questions with their answers. */
  saw: string[];
  /** Goes up with every list of questions loaded. */
  bank: number;
}
const texts = (value: unknown): string[] => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
export const ladderSettingsFrom = (data: Data | undefined): LadderSettings => ({
  open: data?.open === true, checkedBy: typeof data?.checkedBy === "string" ? data.checkedBy : "", withdrawn: texts(data?.withdrawn), saw: texts(data?.saw),
  bank: typeof data?.bank === "number" ? data.bank : 0,
});

let kept: {at: number; value: LadderSettings} | null = null;
export const forgetLadderSettings = () => {
  kept = null;
};
/** Kept 20 seconds for each instance. */
export async function ladderSettings(): Promise<LadderSettings> {
  if (kept && now() >= kept.at && now() - kept.at < CACHE_MS) return kept.value;
  const value = ladderSettingsFrom((await ladderSettingsRef().get()).data());
  kept = {at: now(), value};
  return value;
}

let bankKept: {version: number; list: LadderQuestion[]; byId: Map<string, LadderQuestion>} | null = null;
/** The questions, read once for each instance and again when another list was loaded. */
export async function ladderBank(version: number): Promise<{list: LadderQuestion[]; byId: Map<string, LadderQuestion>}> {
  if (bankKept?.version === version) return bankKept;
  const json = version ? (await ladderBankRef().get()).get("json") : undefined;
  const list = typeof json === "string" ? JSON.parse(json) as LadderQuestion[] : [];
  bankKept = {version, list, byId: new Map(list.map((item) => [item.id, item]))};
  return bankKept;
}

/** The ranking holds a copy of the nickname, so showing it costs no read for each player. */
export async function renameInLadder(uid: string, nickname: string): Promise<void> {
  const weeks = texts((await ladderPlayerRef(uid).get()).get("weeks"));
  for (const week of weeks) {
    const ref = placesRef(week).doc(uid);
    if ((await ref.get()).exists) await ref.update({nickname});
  }
}

/** When an account is deleted: the games, the places and the reports this person sent. The week's figures hold no names. */
export async function forgetLadderPlayer(uid: string): Promise<void> {
  const [player, reports] = await Promise.all([ladderPlayerRef(uid).get(), db().collection("ladderReports").where("by", "==", uid).limit(400).get()]);
  const batch = db().batch();
  texts(player.get("weeks")).forEach((week) => batch.delete(placesRef(week).doc(uid)));
  reports.docs.forEach((doc) => batch.delete(doc.ref));
  batch.delete(ladderPlayerRef(uid));
  await batch.commit();
}
