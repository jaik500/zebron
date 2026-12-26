/* eslint-disable max-len */
import {AggregateField, FieldValue, getFirestore} from "firebase-admin/firestore";
import {getStorage} from "firebase-admin/storage";
import * as logger from "firebase-functions/logger";
import {HttpsError, onCall} from "firebase-functions/v2/https";

import {PRESENTATION_LIMITS, checkPresentation, nextDailyCount, pdfFileName, presentationKind} from "./document-convert-core";

/**
 * convertPresentation({ documentId, fileName, title })
 *
 * The browser has put a .pptx or .ppt in the person's own folder,
 * users/{uid}/documents/{documentId}/{fileName}. This turns it into a PDF
 * with the private Cloud Run service office-converter
 * (services/office-converter), saves the PDF as a normal document of My
 * documents, and always deletes the PowerPoint file.
 *
 * Errors carry details.reason, which the page turns into a message:
 * presentation-too-large, too-many, quota, daily-limit, password,
 * unreadable, timeout, pdf-too-large, failed.
 */
const REGION = "us-central1";
const SERVICE = "office-converter";
const METADATA = "http://metadata.google.internal/computeMetadata/v1";

const problem = (code: "failed-precondition" | "resource-exhausted" | "internal", reason: string) =>
  new HttpsError(code, "The presentation could not be converted.", {reason});

const metadata = async (path: string): Promise<string> => {
  const response = await fetch(`${METADATA}/${path}`, {headers: {"Metadata-Flavor": "Google"}});
  if (!response.ok) throw new Error(`Metadata ${response.status}`);
  return (await response.text()).trim();
};

const convert = async (bytes: Buffer, kind: string): Promise<Buffer> => {
  const headers: Record<string, string> = {"content-type": "application/octet-stream"};
  // Only for the emulator: a converter on this computer, without sign-in.
  let origin = process.env.FUNCTIONS_EMULATOR === "true" ? process.env.OFFICE_CONVERTER_URL : undefined;
  if (!origin) {
    origin = `https://${SERVICE}-${await metadata("project/numeric-project-id")}.${REGION}.run.app`;
    headers.authorization = `Bearer ${await metadata(`instance/service-accounts/default/identity?audience=${encodeURIComponent(origin)}`)}`;
  }
  const response = await fetch(`${origin}/convert?kind=${kind}`, {
    method: "POST",
    headers,
    body: new Uint8Array(bytes),
    signal: AbortSignal.timeout(200_000),
  });
  if (response.ok) return Buffer.from(await response.arrayBuffer());
  if (response.status === 422) {
    const answer = (await response.json().catch(() => ({}))) as { reason?: unknown };
    throw problem("failed-precondition", typeof answer.reason === "string" ? answer.reason : "unreadable");
  }
  throw new Error(`The office converter answered ${response.status}`);
};

export const convertPresentation = onCall({region: REGION, timeoutSeconds: 240, memory: "512MiB", maxInstances: 5, concurrency: 1}, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to add a document.");
  const uid = request.auth.uid;
  const data = (request.data ?? {}) as Record<string, unknown>;
  const documentId = typeof data.documentId === "string" ? data.documentId : "";
  const fileName = typeof data.fileName === "string" ? data.fileName : "";
  const title = typeof data.title === "string" ? data.title.replace(/\s+/g, " ").trim().slice(0, 200) : "";
  const kind = presentationKind(fileName);
  if (!/^[A-Za-z0-9]{10,40}$/.test(documentId) || !kind || !title) {
    throw new HttpsError("invalid-argument", "This presentation was not found.");
  }

  const firestore = getFirestore();
  const bucket = getStorage().bucket();
  const folder = `users/${uid}/documents/${documentId}`;
  const source = bucket.file(`${folder}/${fileName}`);
  const documents = firestore.collection("users").doc(uid).collection("documents");
  const reference = documents.doc(documentId);

  try {
    const [exists] = await source.exists();
    if (!exists || (await reference.get()).exists) throw new HttpsError("not-found", "This presentation was not found.");
    const [details] = await source.getMetadata();
    if (Number(details.size) > PRESENTATION_LIMITS.inputBytes) throw problem("failed-precondition", "presentation-too-large");

    const used = (await documents.aggregate({count: AggregateField.count(), bytes: AggregateField.sum("size")}).get()).data();
    if (used.count >= PRESENTATION_LIMITS.documents) throw problem("resource-exhausted", "too-many");

    const [bytes] = await source.download();
    const check = checkPresentation(bytes, kind);
    if (check !== "ok") throw problem("failed-precondition", check);

    // Converting costs money, so each person has a daily limit. No rule opens this collection: only functions see it.
    const today = new Date().toISOString().slice(0, 10);
    const counter = firestore.collection("documentConversions").doc(uid);
    const allowed = await firestore.runTransaction(async (transaction) => {
      const next = nextDailyCount((await transaction.get(counter)).data(), today);
      if (next !== null) transaction.set(counter, {day: today, count: next});
      return next !== null;
    });
    if (!allowed) throw problem("resource-exhausted", "daily-limit");

    const pdf = await convert(bytes, kind);
    if (pdf.byteLength > PRESENTATION_LIMITS.outputBytes) throw problem("failed-precondition", "pdf-too-large");
    if (used.bytes + pdf.byteLength > PRESENTATION_LIMITS.totalBytes) throw problem("resource-exhausted", "quota");

    const pdfName = pdfFileName(fileName);
    const storagePath = `${folder}/${pdfName}`;
    const target = bucket.file(storagePath);
    await target.save(pdf, {
      contentType: "application/pdf",
      resumable: false,
      metadata: {contentDisposition: `inline; filename="${pdfName}"`},
    });
    try {
      // The same fields as an upload (document.service.ts): the rules check them all when the person reads on or renames it.
      await reference.create({
        title,
        fileName: pdfName,
        format: "pdf",
        contentType: "application/pdf",
        size: pdf.byteLength,
        storagePath,
        position: {},
        progress: 0,
        openedAt: null,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    } catch (error) {
      await target.delete({ignoreNotFound: true}).catch(() => undefined);
      throw error;
    }
    logger.info("Presentation converted", {kind, bytes: bytes.byteLength, pdfBytes: pdf.byteLength});
    return {documentId, fileName: pdfName, size: pdf.byteLength, storagePath};
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    logger.error("Converting a presentation failed", error);
    throw problem("internal", (error as Error)?.name === "TimeoutError" ? "timeout" : "failed");
  } finally {
    await source.delete({ignoreNotFound: true}).catch((error) => logger.error("Could not delete a converted presentation", error));
  }
});
