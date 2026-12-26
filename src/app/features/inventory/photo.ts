/** Shrinks a photo on the device before it is sent (about 200 KB, at most 1280 pixels a side). */
const MAX_SIDE = 1280;
const TARGET_LENGTH = 280_000; // base64 letters, about 210 KB
const PRODUCT_LENGTH = 19_000; // about 14 KB

/** The picture of a product: about 10 KB, as every till keeps the pictures of all products. */
export async function shrinkProductPhoto(file: File): Promise<string> {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No canvas.');
  let result = '';
  for (const side of [320, 240, 180]) {
    const scale = Math.min(1, side / Math.max(picture.width, picture.height));
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.8, 0.65, 0.5]) {
      result = canvas.toDataURL('image/webp', quality);
      // Browsers that cannot write WebP answer with a (large) PNG.
      if (!result.startsWith('data:image/webp')) result = canvas.toDataURL('image/jpeg', quality);
      if (result.length <= PRODUCT_LENGTH) return result;
    }
  }
  return result;
}

export async function shrinkPhoto(file: File): Promise<string> {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No canvas.');
  let result = '';
  for (let side = MAX_SIDE; side >= 480; side = Math.round(side * 0.75)) {
    const scale = Math.min(1, side / Math.max(picture.width, picture.height));
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.8, 0.65, 0.5]) {
      result = canvas.toDataURL('image/jpeg', quality);
      if (result.length <= TARGET_LENGTH) return result;
    }
  }
  return result;
}
