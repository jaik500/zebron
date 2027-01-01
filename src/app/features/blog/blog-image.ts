/**
 * Pictures for blog posts are made smaller on the writer's device before they
 * are sent. Straight from a drawing tool they weigh 2 to 3 MB each, and every
 * reader of the blog downloads them.
 */
const MAX_SIDE = 1600;
const QUALITY = 0.82;
/** Small enough as it is. */
const GOOD_BYTES = 250_000;

/** Only still photos: a GIF may move, and an SVG is already small and sharp at every size. */
export function canShrink(file: Pick<File, 'type' | 'size'>): boolean {
  return /^image\/(png|jpeg|webp|avif|bmp)$/.test(file.type) && file.size > GOOD_BYTES;
}

/** The size to draw: at most MAX_SIDE on the longer side, never larger than the picture. */
export function shrunkSize(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** The picture as WebP (JPEG where the browser cannot write WebP), or the file itself when that is smaller or anything fails. */
export async function shrinkBlogImage(file: File): Promise<File> {
  if (!canShrink(file)) return file;
  try {
    const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const canvas = document.createElement('canvas');
    Object.assign(canvas, shrunkSize(picture.width, picture.height));
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const write = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY));
    let blob = await write('image/webp');
    if (blob?.type !== 'image/webp') {
      // JPEG has no transparency: white behind the picture instead of black.
      context.globalCompositeOperation = 'destination-over';
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      blob = await write('image/jpeg');
    }
    picture.close();
    if (!blob || blob.size >= file.size) return file;
    const extension = blob.type === 'image/webp' ? 'webp' : 'jpg';
    return new File([blob], `${file.name.replace(/\.[^.]*$/, '') || 'image'}.${extension}`, { type: blob.type });
  } catch {
    return file;
  }
}
