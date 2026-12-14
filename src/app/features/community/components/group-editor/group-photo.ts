/**
 * A group photo, shrunk in the browser to a 320 px square JPEG (centre
 * crop) and returned as a data URL for the saveGroup callable, which stores
 * it in Cloud Storage (functions/src/member-groups.ts, at most 200 KB).
 */
export const GROUP_PHOTO_SIZE = 320;

export async function shrinkGroupPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Not an image.');
  const bitmap = await createImageBitmap(file);
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = GROUP_PHOTO_SIZE;
    canvas.height = GROUP_PHOTO_SIZE;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No canvas.');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, GROUP_PHOTO_SIZE, GROUP_PHOTO_SIZE);
    context.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      GROUP_PHOTO_SIZE,
      GROUP_PHOTO_SIZE,
    );
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    bitmap.close();
  }
}
