/* eslint-disable max-len */
import "./firebase-admin";

import {applicationDefault} from "firebase-admin/app";
import {FieldValue, getFirestore, type DocumentReference} from "firebase-admin/firestore";
import {logger} from "firebase-functions";
import {HttpsError, onCall} from "firebase-functions/v2/https";

import {isSafeId} from "./chat-message-actions-policy";
import {
  OTHER_MONTHLY_CHARACTERS,
  PRODUCTION_MONTHLY_CHARACTERS,
  UNAVAILABLE_MESSAGE,
  baseLanguage,
  countCharacters,
  hasWords,
  overLimit,
  quotaDay,
  targetLanguage,
  type TranslationLanguage,
} from "./chat-translation-policy";
import {isProduction} from "./environment";

/**
 * translateChatMessage({ conversationId, messageId, target: "en" | "fr" })
 *
 * Translates one message for someone in the conversation, with Google Cloud
 * Translation. The function signs in as itself (no API key); the project
 * needs the Cloud Translation API turned on.
 *
 * - Saved once in communityConversations/{c}/messages/{m}/translations/{lang}
 *   and reused. No Firestore rule opens that path, so a browser can neither
 *   read it nor plant a false translation. deleteChatMessage (for everyone)
 *   removes it.
 * - Characters are counted before the call in translationUsage/{YYYY-MM}
 *   and translationUsageDaily/{day}_{uid}; at the limit nothing is sent.
 * - Message text is never logged.
 */

const REGION = "us-central1";
const ENDPOINT = "https://translation.googleapis.com/language/translate/v2";

export interface ChatTranslation {
  text: string;
  /** The language Google recognized, e.g. "fr". */
  source: string;
  target: TranslationLanguage;
  /** It was already in the target language. */
  same: boolean;
}

/** Nothing was translated, so nothing was counted by Google. */
export class TranslationRefused extends Error {}

type Provider = (text: string, target: TranslationLanguage) => Promise<{ text: string; source: string }>;

export const translationMonthlyLimit = (): number => isProduction() ? PRODUCTION_MONTHLY_CHARACTERS : OTHER_MONTHLY_CHARACTERS;

const googleTranslate: Provider = async (text, target) => {
  const {access_token: token} = await applicationDefault().getAccessToken().catch((error: unknown) => {
    throw new TranslationRefused(`no access token: ${String(error)}`);
  });
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: {"Content-Type": "application/json", "Authorization": `Bearer ${token}`},
    body: JSON.stringify({q: text, target, format: "text"}),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    const problem = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new TranslationRefused(`HTTP ${response.status}: ${problem?.error?.message ?? ""}`.slice(0, 300));
  }
  const body = (await response.json()) as { data?: { translations?: Array<{ translatedText?: string; detectedSourceLanguage?: string }> } };
  const translation = body.data?.translations?.[0];
  if (!translation?.translatedText) throw new Error("Google returned no text");
  return {text: translation.translatedText, source: baseLanguage(translation.detectedSourceLanguage)};
};

/** The whole job, with the provider passed in so tests never call Google. */
export async function translateMessage(uid: string | undefined, data: unknown, provider: Provider = googleTranslate): Promise<ChatTranslation> {
  if (!uid) throw new HttpsError("unauthenticated", "Sign in to use Messages.");
  const input = (data ?? {}) as Record<string, unknown>;
  const target = targetLanguage(input.target);
  if (!isSafeId(input.conversationId) || !isSafeId(input.messageId) || !target) {
    throw new HttpsError("invalid-argument", "A conversation, a message and a language are required.");
  }

  const db = getFirestore();
  const conversationRef = db.collection("communityConversations").doc(input.conversationId);
  const messageRef = conversationRef.collection("messages").doc(input.messageId);
  const savedRef = messageRef.collection("translations").doc(target);
  const [conversation, message, saved] = await db.getAll(conversationRef, messageRef, savedRef);

  const participants: unknown = conversation.get("participantIds");
  if (!Array.isArray(participants) || !participants.includes(uid)) {
    throw new HttpsError("permission-denied", "You aren't in this conversation.");
  }
  const content: unknown = message.get("content");
  if (!message.exists || message.get("status") === "deleted" || typeof content !== "string") {
    throw new HttpsError("not-found", "This message no longer exists.");
  }
  const result = (text: string, source: string): ChatTranslation => ({text, source, target, same: source === target});
  if (saved.exists) return result(String(saved.get("text") ?? ""), String(saved.get("source") ?? ""));
  if (!hasWords(content)) throw new HttpsError("failed-precondition", "There is nothing to translate in this message.");

  const characters = countCharacters(content);
  const day = quotaDay();
  const monthRef = db.collection("translationUsage").doc(day.slice(0, 7));
  const dayRef = db.collection("translationUsageDaily").doc(`${day}_${uid}`);
  await reserve(monthRef, dayRef, characters, {month: day.slice(0, 7), day, uid});

  let translated: { text: string; source: string };
  try {
    translated = await provider(content, target);
  } catch (error) {
    logger.error("Chat translation failed", {target, characters, error: error instanceof Error ? error.message : String(error)});
    // After a time-out Google may still have counted it, so only a refusal is given back.
    if (error instanceof TranslationRefused) {
      const back = {characters: FieldValue.increment(-characters), messages: FieldValue.increment(-1)};
      await Promise.all([monthRef.update(back), dayRef.update(back)]).catch(() => undefined);
    }
    throw new HttpsError("unavailable", UNAVAILABLE_MESSAGE);
  }

  // Not saved when the message was deleted in the meantime.
  const kept = await db.runTransaction(async (transaction) => {
    const current = await transaction.get(messageRef);
    if (!current.exists || current.get("status") === "deleted") return false;
    transaction.set(savedRef, {...translated, provider: "google", characters, createdAt: FieldValue.serverTimestamp()});
    return true;
  });
  if (!kept) throw new HttpsError("not-found", "This message no longer exists.");
  return result(translated.text, translated.source);
}

/** Counts the characters first, so people translating at the same moment can't pass the limit together. */
async function reserve(monthRef: DocumentReference, dayRef: DocumentReference, characters: number, info: { month: string; day: string; uid: string }): Promise<void> {
  await monthRef.firestore.runTransaction(async (transaction) => {
    const [month, today] = await transaction.getAll(monthRef, dayRef);
    const problem = overLimit(characters, Number(month.get("characters") ?? 0), Number(today.get("characters") ?? 0), translationMonthlyLimit());
    if (problem) throw new HttpsError("resource-exhausted", problem);
    const more = {characters: FieldValue.increment(characters), messages: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp()};
    transaction.set(monthRef, {month: info.month, ...more}, {merge: true});
    transaction.set(dayRef, {day: info.day, uid: info.uid, ...more}, {merge: true});
  });
}

export const translateChatMessage = onCall({region: REGION}, (request) => translateMessage(request.auth?.uid, request.data));
