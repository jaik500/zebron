/* eslint-disable max-len */
/** Photos sent through inventoryAction: the condition of an item, or a delivery note. */
import {getStorage} from "firebase-admin/storage";
import {Context} from "./inventory-context";
import {InventoryError, PHOTO_MAX_BYTES, photoType} from "./inventory-core";

/**
 * Keeps a condition photo (a data URL made small in the browser) in Storage:
 * organizations/{org}/inventory/{item}/{person's account or "none"}/{event}.
 * storage.rules lets managers and that person open it. A photo of a delivery
 * note has the receipt in the place of the item, and nobody's name.
 */
export async function keepPhoto(context: Context, ciId: string, person: string | null, eventId: string, photo: unknown): Promise<string> {
  if (photo === undefined || photo === null || photo === "") return "";
  const refusal = new InventoryError("ZINV-AST-002", "The photo could not be saved. Use a JPEG, PNG or WebP picture of at most 1 MB.", "invalid-argument");
  const match = typeof photo === "string" ? /^data:image\/[a-z]+;base64,([A-Za-z0-9+/=]+)$/.exec(photo) : null;
  if (!match || match[1].length > PHOTO_MAX_BYTES * 1.4) throw refusal;
  const bytes = Buffer.from(match[1], "base64");
  const contentType = photoType(bytes);
  if (!contentType || bytes.length > PHOTO_MAX_BYTES) throw refusal;
  const path = `organizations/${context.home.organizationId}/inventory/${ciId}/${person ?? "none"}/${eventId}.${contentType.split("/")[1]}`;
  try {
    await getStorage().bucket().file(path).save(bytes, {contentType, resumable: false, metadata: {cacheControl: "private, max-age=3600"}});
  } catch {
    throw refusal;
  }
  return path;
}

/** Runs the change; a photo kept for it is removed again when it is refused. */
export async function withPhoto<T>(path: string, change: () => Promise<T>): Promise<T> {
  try {
    return await change();
  } catch (error) {
    if (path) await getStorage().bucket().file(path).delete({ignoreNotFound: true}).catch(() => undefined);
    throw error;
  }
}
