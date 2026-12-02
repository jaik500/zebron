import { Injectable } from '@angular/core';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import { firebaseStorage } from '../../../../core/services/firebase-config';
import { CommunityPostImage } from '../../models/community-post.model';
import { POST_IMAGE_MAX_SIDE, POST_IMAGE_MAX_STORED_BYTES, fitWithin, imageFileProblem } from './post-attachments';

/**
 * Photos in Community posts.
 *
 * Each photo is redrawn in the browser at most POST_IMAGE_MAX_SIDE (1280 px) a side as WebP (JPEG
 * where WebP isn't supported). Redrawing also leaves out camera data such as
 * the place the photo was taken. Files go to
 * communityPosts/{authorId}/{postId}/{file} (see storage.rules); the post
 * keeps their download addresses.
 */
@Injectable({ providedIn: 'root' })
export class CommunityPostImageService {
  /** Shrinks one picked file; throws a readable message when it can't be used. */
  async prepare(file: File): Promise<{ blob: Blob; width: number; height: number; previewUrl: string }> {
    const problem = imageFileProblem(file);
    if (problem) throw new Error(problem);

    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      throw new Error('This photo could not be opened. Try another one.');
    }
    try {
      const size = fitWithin(bitmap.width, bitmap.height, POST_IMAGE_MAX_SIDE);
      const canvas = document.createElement('canvas');
      canvas.width = size.width;
      canvas.height = size.height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('This browser could not prepare the photo.');
      context.imageSmoothingQuality = 'high';
      context.drawImage(bitmap, 0, 0, size.width, size.height);

      const toBlob = (type: string, quality: number) =>
        new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
      let blob = await toBlob('image/webp', 0.85);
      if (!blob || blob.type !== 'image/webp') {
        blob = await toBlob('image/jpeg', 0.85);
      }
      // Very detailed photos: one more, smaller try.
      if (blob && blob.size > POST_IMAGE_MAX_STORED_BYTES) {
        blob = await toBlob(blob.type, 0.7);
      }
      if (!blob) throw new Error('This browser could not prepare the photo.');
      if (blob.size > POST_IMAGE_MAX_STORED_BYTES) throw new Error('This photo is too large even after shrinking it.');
      return { blob, width: size.width, height: size.height, previewUrl: URL.createObjectURL(blob) };
    } finally {
      bitmap.close();
    }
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
