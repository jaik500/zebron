/* eslint-disable max-len */
/** Photos sent through inventoryAction: the condition of an item, a delivery note, or the picture of a product. */
import {getStorage} from "firebase-admin/storage";
import {Context, newId} from "./inventory-context";
import {InventoryError, PHOTO_MAX_BYTES, PRODUCT_PHOTO_MAX_BYTES, readPhoto} from "./inventory-core";

/**
 * Keeps a condition photo (a data URL made small in the browser) in Storage:
 * organizations/{org}/inventory/{item}/{person's account or "none"}/{event}.
 * storage.rules lets managers and that person open it. A photo of a delivery
 * note has the receipt in the place of the item, and nobody's name.
 */
export async function keepPhoto(context: Context, ciId: string, person: string | null, eventId: string, photo: unknown): Promise<string> {
  if (photo === undefined || photo === null || photo === "") return "";
  const refusal = new InventoryError("ZINV-AST-002", "The photo could not be saved. Use a JPEG, PNG or WebP picture of at most 1 MB.", "invalid-argument");
  const picture = readPhoto(photo, PHOTO_MAX_BYTES);
  if (!picture) throw refusal;
  const {bytes, contentType} = picture;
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

/** Where the picture of a product is kept; the product and its item hold only the file's name. */
export const productPhotoPath = (organizationId: string, file: string): string => `organizations/${organizationId}/products/${file}`;

/**
 * Keeps the picture of a product and returns its file's name ("" when there
 * is none). Every picture has a new name, so a till never shows an old one.
 */
export async function keepProductPhoto(context: Context, photo: unknown): Promise<string> {
  if (photo === undefined || photo === null || photo === "") return "";
  const refusal = new InventoryError("ZINV-STK-016", "The picture could not be saved. Choose another JPEG, PNG or WebP picture.", "invalid-argument");
  const picture = readPhoto(photo, PRODUCT_PHOTO_MAX_BYTES);
  if (!picture) throw refusal;
  const file = `${newId()}.${picture.contentType.split("/")[1]}`;
  try {
    await getStorage().bucket().file(productPhotoPath(context.home.organizationId, file)).save(picture.bytes, {
      contentType: picture.contentType, resumable: false, metadata: {cacheControl: "private, max-age=31536000, immutable"},
    });
  } catch {
    throw refusal;
  }
  return file;
}

/** Removes a picture nothing uses any more. A file left behind is not worth failing for. */
export async function dropProductPhoto(context: Context, file: unknown): Promise<void> {
  if (typeof file !== "string" || !/^[\w-]+\.[a-z]+$/.test(file)) return;
  await getStorage().bucket().file(productPhotoPath(context.home.organizationId, file)).delete({ignoreNotFound: true}).catch(() => undefined);
}
