import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import { firebaseStorage } from '../../../core/services/firebase-storage';

/**
 * The files behind an organization's logo in Cloud Storage
 * (organizations/{organizationId}/branding/). Used by OrganizationBrandingService,
 * which every page loads, so this file is imported only when a logo is
 * uploaded or removed.
 */

/** The logo is stored at most this many pixels wide or high. */
const LOGO_MAX_SIDE = 256;
/** The installable app's icon: a square PNG this many pixels a side. */
const APP_ICON_SIZE = 512;

export interface UploadedLogo {
  url: string;
  path: string;
  /** Null when the icon could not be made: the logo is saved without it. */
  appIcon: { url: string; path: string } | null;
}

/** Shrinks and uploads the logo, and the square app icon made from it. */
export async function uploadLogoFiles(organizationId: string, file: File): Promise<UploadedLogo> {
  const image = await shrinkImage(file, LOGO_MAX_SIDE);
  const extension = image.type === 'image/webp' ? 'webp' : 'png';
  const path = `organizations/${organizationId}/branding/logo-${Date.now()}.${extension}`;
  const fileRef = ref(firebaseStorage, path);
  await uploadBytes(fileRef, image, { contentType: image.type, cacheControl: 'public, max-age=31536000' });
  const url = await getDownloadURL(fileRef);

  // App icon: best effort, the logo is saved even if this step fails.
  let appIcon: { url: string; path: string } | null = null;
  try {
    const icon = await squareAppIcon(file, APP_ICON_SIZE);
    const iconPath = `organizations/${organizationId}/branding/app-icon-${Date.now()}.png`;
    const iconRef = ref(firebaseStorage, iconPath);
    await uploadBytes(iconRef, icon, { contentType: 'image/png', cacheControl: 'public, max-age=31536000' });
    appIcon = { url: await getDownloadURL(iconRef), path: iconPath };
  } catch {
    appIcon = null;
  }

  return { url, path, appIcon };
}

/** Best effort: an old file left behind is harmless. */
export async function deleteLogoFile(path: string | null): Promise<void> {
  if (!path) return;
  await deleteObject(ref(firebaseStorage, path)).catch(() => undefined);
}

/** Scales an image down (never up) to fit maxSide, as WebP (PNG where WebP is unsupported). */
async function shrinkImage(file: File, maxSide: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('This browser could not prepare the image.');
    }
    context.drawImage(bitmap, 0, 0, width, height);
    const toBlob = (type: string) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9));
    const webp = await toBlob('image/webp');
    if (webp && webp.type === 'image/webp') {
      return webp;
    }
    const png = await toBlob('image/png');
    if (!png) {
      throw new Error('This browser could not prepare the image.');
    }
    return png;
  } finally {
    bitmap.close();
  }
}

/**
 * The installable app's icon: the logo centred on white in a square PNG,
 * kept inside the middle 60% so phones that crop icons to a circle or a
 * rounded square ("maskable" icons) never cut it.
 */
async function squareAppIcon(file: File, size: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('This browser could not prepare the app icon.');
    }
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, size, size);
    const box = size * 0.6;
    const scale = box / Math.max(bitmap.width, bitmap.height);
    const width = bitmap.width * scale;
    const height = bitmap.height * scale;
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, (size - width) / 2, (size - height) / 2, width, height);
    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!png) {
      throw new Error('This browser could not prepare the app icon.');
    }
    return png;
  } finally {
    bitmap.close();
  }
}
