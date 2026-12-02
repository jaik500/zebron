import { CommunityPostResource, CommunityPostResourceKind } from '../../models/community-post.model';

/**
 * Community post attachments: photos and one shared resource.
 * Plain helpers (no Angular, no Firebase), unit-tested in
 * tests/unit/community-post-attachments.test.ts.
 */

/** At most this many photos in one post (firestore.rules checks the same). */
export const MAX_POST_IMAGES = 4;
/** Photos people may pick. */
export const POST_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
/** Largest file a person may pick; it is shrunk before upload. */
export const POST_IMAGE_MAX_INPUT_BYTES = 15 * 1024 * 1024;
/** Stored photos are at most this many pixels wide or high: sharp on phones
 * and in the feed on computers, about a third smaller than 1600 px (slow
 * connections). Posts made before December 2026 keep 1600 px photos. */
export const POST_IMAGE_MAX_SIDE = 1280;
/** Stored photo size limit (storage.rules checks the same). */
export const POST_IMAGE_MAX_STORED_BYTES = 2 * 1024 * 1024;
/** Alt text length (firestore.rules checks the same). */
export const POST_IMAGE_ALT_MAX = 300;

/** Why a picked file can't be used, or null when it can. */
export function imageFileProblem(file: { type: string; size: number }): string | null {
  if (!POST_IMAGE_TYPES.includes(file.type)) {
    return 'Choose a JPEG, PNG or WebP photo.';
  }
  if (file.size > POST_IMAGE_MAX_INPUT_BYTES) {
    return 'Choose a photo smaller than 15 MB.';
  }
  return null;
}

/** Fits width × height inside maxSide, never enlarging. */
export function fitWithin(width: number, height: number, maxSide: number): { width: number; height: number } {
  const scale = Math.min(1, maxSide / Math.max(width, height, 1));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

// ---------- Shared resource ----------

export const RESOURCE_TITLE_MAX = 200;
export const RESOURCE_DESCRIPTION_MAX = 500;
export const RESOURCE_URL_MAX = 2048;

/** A Zebron page a shared resource may point to (firestore.rules checks the same). */
const ZEBRON_PATH = /^\/(resources|courses|partner\/org\/[A-Za-z0-9_-]+\/courses)\/[A-Za-z0-9_-][A-Za-z0-9_\-/]*$/;

/**
 * The web address someone typed, cleaned up: https only (http becomes
 * https, a bare "example.com/page" gets https://), or null when it isn't a
 * usable public web address.
 */
export function normalizeLink(value: string): string | null {
  let text = value.trim();
  if (!text) return null;
  if (/^http:\/\//i.test(text)) text = 'https://' + text.slice(7);
  if (!/^[a-z][a-z0-9+.-]*:/i.test(text)) text = 'https://' + text.replace(/^\/+/, '');
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || !url.hostname.includes('.') || url.username || url.password) {
    return null;
  }
  const href = url.toString();
  return href.length <= RESOURCE_URL_MAX ? href : null;
}

/** "example.com" from an address (without www.). */
export function linkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

/** A Zebron page (opened inside Zebron) rather than an outside web page. */
export function isZebronPath(url: string): boolean {
  return ZEBRON_PATH.test(url);
}

/** Checks and trims a resource before it is saved; null when it isn't valid. */
export function cleanResource(resource: CommunityPostResource): CommunityPostResource | null {
  const title = resource.title.trim().slice(0, RESOURCE_TITLE_MAX);
  const description = (resource.description ?? '').trim().slice(0, RESOURCE_DESCRIPTION_MAX);
  if (!title) return null;
  let url = resource.url.trim();
  if (resource.kind === 'link') {
    const link = normalizeLink(url);
    if (!link) return null;
    url = link;
  } else if (!isZebronPath(url)) {
    return null;
  }
  return {
    kind: resource.kind,
    title,
    url,
    ...(description ? { description } : {}),
    ...(resource.refId ? { refId: resource.refId } : {}),
  };
}

export const RESOURCE_KIND_LABELS: Record<CommunityPostResourceKind, string> = {
  resource: 'Zebron resource',
  course: 'Course',
  link: 'Link',
};

export const RESOURCE_KIND_ICONS: Record<CommunityPostResourceKind, string> = {
  resource: 'travel_explore',
  course: 'school',
  link: 'link',
};
