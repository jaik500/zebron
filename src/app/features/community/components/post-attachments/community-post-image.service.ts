import { Injectable } from '@angular/core';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import { firebaseStorage } from '../../../../core/services/firebase-storage';
import { CommunityPostImage } from '../../models/community-post.model';
import { POST_IMAGE_MAX_SIDE, POST_IMAGE_MAX_STORED_BYTES, fitWithin, imageFileProblem } from './post-attachments';
import { CropBox, PhotoEdits, Size, encodeWithin, isUnedited, levelsTable, placeWhole, resultSize, sourceBox, viewSize } from './photo-edit';

/**
 * Photos in Community posts.
 *
 * Each photo is redrawn in the browser at most POST_IMAGE_MAX_SIDE (1280 px) a side as WebP (JPEG
 * where WebP isn't supported). Redrawing also leaves out camera data such as
 * the place the photo was taken. Edits (photo-edit.ts) are drawn from the
 * original file and never make a larger file. Files go to
 * communityPosts/{authorId}/{postId}/{file} (see storage.rules); the post
 * keeps their download addresses.
 */
@Injectable({ providedIn: 'root' })
export class CommunityPostImageService {
  /** Shrinks one picked file; throws a readable message when it can't be used. */
  async prepare(file: File): Promise<{ blob: Blob; width: number; height: number; previewUrl: string }> {
    const problem = imageFileProblem(file);
    if (problem) throw new Error(problem);

    const bitmap = await this.open(file);
    try {
      const size = fitWithin(bitmap.width, bitmap.height, POST_IMAGE_MAX_SIDE);
      const canvas = this.draw(bitmap, { x: 0, y: 0, width: bitmap.width, height: bitmap.height }, size);
      let blob = await this.encode(canvas, 0.85);
      // Very detailed photos: one more, smaller try.
      if (blob.size > POST_IMAGE_MAX_STORED_BYTES) {
        blob = await this.encode(canvas, 0.7);
      }
      if (blob.size > POST_IMAGE_MAX_STORED_BYTES) throw new Error('This photo is too large even after shrinking it.');
      return { blob, width: size.width, height: size.height, previewUrl: URL.createObjectURL(blob) };
    } finally {
      bitmap.close();
    }
  }

  /**
   * The photo with the person's edits, always made from the original file (so
   * editing again loses no quality) and never larger than `maxBytes`, the
   * size of the same photo without edits; at most `maxSide` pixels a side.
   * Throws a readable message.
   */
  async edit(file: File, edits: PhotoEdits, maxBytes: number, maxSide = POST_IMAGE_MAX_SIDE): Promise<{ blob: Blob; width: number; height: number; previewUrl: string }> {
    if (isUnedited(edits) && maxSide === POST_IMAGE_MAX_SIDE) return this.prepare(file);
    const bitmap = await this.open(file);
    try {
      const source = sourceBox(edits, bitmap);
      const result = await encodeWithin(
        resultSize(edits, bitmap, maxSide),
        Math.min(maxBytes, POST_IMAGE_MAX_STORED_BYTES),
        (size, quality) => this.encode(this.drawResult(bitmap, source, size, edits), quality),
      );
      if (!result) throw new Error('This photo could not be saved with these changes. Try other ones.');
      return { ...result, previewUrl: URL.createObjectURL(result.blob) };
    } finally {
      bitmap.close();
    }
  }

  /** The whole photo, upright and small, for the editor to show; and the original's size. */
  async openForEditing(file: File): Promise<{ picture: HTMLCanvasElement; photo: Size }> {
    const bitmap = await this.open(file);
    try {
      const photo = { width: bitmap.width, height: bitmap.height };
      const picture = this.draw(bitmap, { x: 0, y: 0, ...photo }, fitWithin(photo.width, photo.height, POST_IMAGE_MAX_SIDE));
      return { picture, photo };
    } finally {
      bitmap.close();
    }
  }

  /** Reads a photo, turned upright as its camera data says. */
  private async open(file: File): Promise<ImageBitmap> {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      throw new Error('This photo could not be opened. Try another one.');
    }
  }

  /** The finished picture: draw(), or for the shape `whole` the whole part in the middle of a white square. */
  drawResult(photo: ImageBitmap | HTMLCanvasElement, source: CropBox, size: Size, edits: PhotoEdits): HTMLCanvasElement {
    if (edits.shape !== 'whole') return this.draw(photo, source, size, edits);
    const place = placeWhole(viewSize(source, edits.turns), size);
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser could not prepare the photo.');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, size.width, size.height);
    context.drawImage(this.draw(photo, source, place, edits), place.x, place.y);
    return canvas;
  }

  /** Draws part of a photo on a new canvas of this size, turned, flipped and lightened as asked. */
  draw(photo: ImageBitmap | HTMLCanvasElement, source: CropBox, size: Size, edits?: PhotoEdits): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser could not prepare the photo.');
    context.imageSmoothingQuality = 'high';

    const turns = edits?.turns ?? 0;
    const upright = viewSize(size, turns); // before turning
    context.translate(size.width / 2, size.height / 2);
    if (edits?.flipped) context.scale(-1, 1);
    context.rotate((turns * Math.PI) / 2);
    context.drawImage(
      photo,
      source.x,
      source.y,
      source.width,
      source.height,
      -upright.width / 2,
      -upright.height / 2,
      upright.width,
      upright.height,
    );

    const table = edits ? levelsTable(edits) : null;
    if (table) {
      const pixels = context.getImageData(0, 0, size.width, size.height);
      const { data } = pixels;
      for (let i = 0; i < data.length; i += 4) {
        data[i] = table[data[i]];
        data[i + 1] = table[data[i + 1]];
        data[i + 2] = table[data[i + 2]];
      }
      context.putImageData(pixels, 0, 0);
    }
    return canvas;
  }

  /** WebP, or JPEG where WebP isn't supported. */
  private async encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
    const toBlob = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
    let blob = await toBlob('image/webp');
    if (!blob || blob.type !== 'image/webp') blob = await toBlob('image/jpeg');
    if (!blob) throw new Error('This browser could not prepare the photo.');
    return blob;
  }

  /** Uploads prepared photos for a post (in order); removes them all if one fails. */
  async upload(
    authorId: string,
    postId: string,
    photos: readonly { blob: Blob; width: number; height: number; alt: string }[],
  ): Promise<CommunityPostImage[]> {
    const uploaded: CommunityPostImage[] = [];
    try {
      for (const [index, photo] of photos.entries()) {
        const extension = photo.blob.type === 'image/webp' ? 'webp' : 'jpg';
        const path = `communityPosts/${authorId}/${postId}/photo-${Date.now()}-${index}.${extension}`;
        const fileRef = ref(firebaseStorage, path);
        await uploadBytes(fileRef, photo.blob, { contentType: photo.blob.type, cacheControl: 'public, max-age=31536000' });
        const alt = photo.alt.trim();
        uploaded.push({
          url: await getDownloadURL(fileRef),
          path,
          width: photo.width,
          height: photo.height,
          ...(alt ? { alt } : {}),
        });
      }
      return uploaded;
    } catch (error) {
      await this.remove(uploaded);
      throw error;
    }
  }

  /** Best effort: a file left behind is harmless. */
  async remove(images: readonly Pick<CommunityPostImage, 'path'>[]): Promise<void> {
    await Promise.all(images.map((image) => deleteObject(ref(firebaseStorage, image.path)).catch(() => undefined)));
  }
}
