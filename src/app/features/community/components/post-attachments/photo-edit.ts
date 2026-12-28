import { fitWithin } from './post-attachments';

/**
 * Small edits to a photo before it is posted: crop, rotate, flip,
 * brightness and contrast. Plain helpers (no Angular, no browser),
 * unit-tested in tests/unit/photo-edit.test.ts.
 *
 * "The view" is the photo as the person sees it: the original turned
 * `turns` quarter turns to the right, then mirrored left to right when
 * `flipped`. The crop is in the view, in fractions (0 to 1) of its sides,
 * so it fits a small preview and the full-size original alike.
 */

export interface CropBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** `whole`: any crop, shown whole in the middle of a white square (Market photos). */
export type CropShape = 'free' | 'square' | 'portrait' | 'wide' | 'whole';

export interface PhotoEdits {
  turns: number;
  flipped: boolean;
  shape: CropShape;
  crop: CropBox;
  /** -50 to 50; 0 changes nothing. */
  brightness: number;
  /** -50 to 50; 0 changes nothing. */
  contrast: number;
}

export interface Size {
  width: number;
  height: number;
}

/** Corners and sides of the crop: n, s, e, w and their pairs. */
export type CropHandle = 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w';

/** Width ÷ height; null = any shape. */
export const CROP_RATIOS: Record<CropShape, number | null> = {
  free: null,
  square: 1,
  portrait: 4 / 5,
  wide: 16 / 9,
  whole: null,
};

/** The crop is never smaller than this part of a side, so its corners stay easy to hold. */
export const MIN_CROP = 0.2;

export const LEVEL_LIMIT = 50;

const FULL: CropBox = { x: 0, y: 0, width: 1, height: 1 };

export function noEdits(): PhotoEdits {
  return { turns: 0, flipped: false, shape: 'free', crop: { ...FULL }, brightness: 0, contrast: 0 };
}

/** True when these edits leave the photo as it was. */
export function isUnedited(edits: PhotoEdits): boolean {
  const { crop } = edits;
  return (
    edits.shape !== 'whole' &&
    edits.turns === 0 &&
    !edits.flipped &&
    edits.brightness === 0 &&
    edits.contrast === 0 &&
    crop.x < 0.0005 &&
    crop.y < 0.0005 &&
    crop.width > 0.9995 &&
    crop.height > 0.9995
  );
}

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high));

/** The size of the whole view: the sides swap on odd quarter turns. */
export function viewSize(photo: Size, turns: number): Size {
  return turns % 2 ? { width: photo.height, height: photo.width } : { width: photo.width, height: photo.height };
}

// ---------- Rotate and flip ----------

/** A box after its picture is turned a quarter turn to the right. */
export function turnBox(box: CropBox): CropBox {
  return { x: clamp(1 - box.y - box.height, 0, 1), y: box.x, width: box.height, height: box.width };
}

/** A box after its picture is mirrored left to right. */
export function flipBox(box: CropBox): CropBox {
  return { ...box, x: clamp(1 - box.x - box.width, 0, 1) };
}

/** Turns what the person sees a quarter turn to the right. `photo` is the original's size. */
export function rotateRight(edits: PhotoEdits, photo: Size): PhotoEdits {
  // Turning a mirrored view right turns the photo under it left.
  const turns = (edits.turns + (edits.flipped ? 3 : 1)) % 4;
  const turned = { ...edits, turns, crop: turnBox(edits.crop) };
  // 4:5 and 16:9 lie on their side now: start that shape again.
  return edits.shape === 'portrait' || edits.shape === 'wide' ? withShape(turned, edits.shape, photo) : turned;
}

export function flip(edits: PhotoEdits): PhotoEdits {
  return { ...edits, flipped: !edits.flipped, crop: flipBox(edits.crop) };
}

// ---------- Crop ----------

/** For a set shape: crop height = width × this (both in fractions of the view). */
function heightPerWidth(shape: CropShape, view: Size): number | null {
  const ratio = CROP_RATIOS[shape];
  return ratio === null ? null : view.width / view.height / ratio;
}

/** Chooses a shape: the largest crop of that shape, as near as possible to the middle of the current one. */
export function withShape(edits: PhotoEdits, shape: CropShape, photo: Size): PhotoEdits {
  if (shape === 'whole') return { ...edits, shape, crop: { ...FULL } };
  const slope = heightPerWidth(shape, viewSize(photo, edits.turns));
  if (slope === null) return { ...edits, shape };
  const width = Math.min(1, 1 / slope);
  const height = Math.min(1, width * slope);
  const { crop } = edits;
  return {
    ...edits,
    shape,
    crop: {
      x: clamp(crop.x + crop.width / 2 - width / 2, 0, 1 - width),
      y: clamp(crop.y + crop.height / 2 - height / 2, 0, 1 - height),
      width,
      height,
    },
  };
}

/** Moves the crop, keeping its size and staying inside the photo. */
export function moveCrop(crop: CropBox, dx: number, dy: number): CropBox {
  return { ...crop, x: clamp(crop.x + dx, 0, 1 - crop.width), y: clamp(crop.y + dy, 0, 1 - crop.height) };
}

/**
 * Drags a corner or side of the crop by dx, dy (fractions of the view). The
 * opposite corner or side stays put; a set shape keeps its shape (corners only).
 */
export function resizeCrop(crop: CropBox, handle: CropHandle, dx: number, dy: number, shape: CropShape, view: Size): CropBox {
  const left = handle.includes('w');
  const top = handle.includes('n');
  const sideways = left || handle.includes('e');
  const upDown = top || handle.includes('s');
  const right = crop.x + crop.width;
  const bottom = crop.y + crop.height;
  // The most each side can grow before meeting the photo's edge.
  const maxWidth = left ? right : 1 - crop.x;
  const maxHeight = top ? bottom : 1 - crop.y;

  let width = sideways ? crop.width + (left ? -dx : dx) : crop.width;
  let height = upDown ? crop.height + (top ? -dy : dy) : crop.height;

  const slope = heightPerWidth(shape, view);
  if (slope === null) {
    if (sideways) width = clamp(width, Math.min(MIN_CROP, maxWidth), maxWidth);
    if (upDown) height = clamp(height, Math.min(MIN_CROP, maxHeight), maxHeight);
  } else {
    if (!sideways || !upDown) return crop;
    const most = Math.min(maxWidth, maxHeight / slope);
    const least = Math.min(most, Math.max(MIN_CROP, MIN_CROP / slope));
    // Follow whichever way the pointer moved more.
    const wanted = Math.abs(dx) >= Math.abs(dy) ? width : height / slope;
    width = clamp(wanted, least, most);
    height = width * slope;
  }
  return { x: left ? right - width : crop.x, y: top ? bottom - height : crop.y, width, height };
}

// ---------- Zoom (set shapes) ----------

/** The largest and smallest width of a crop of this shape, in fractions of the view; null without a set shape. */
function widthRange(edits: PhotoEdits, photo: Size): { slope: number; most: number; least: number } | null {
  const slope = heightPerWidth(edits.shape, viewSize(photo, edits.turns));
  if (slope === null) return null;
  const most = Math.min(1, 1 / slope);
  return { slope, most, least: Math.min(most, Math.max(MIN_CROP, MIN_CROP / slope)) };
}

/** How far the crop is zoomed in: 1 = the largest crop of its shape. */
export function zoomOf(edits: PhotoEdits, photo: Size): number {
  const range = widthRange(edits, photo);
  return range ? Math.max(1, range.most / edits.crop.width) : 1;
}

/** The closest zoom allowed for this shape (1 = no zoom). */
export function maxZoom(edits: PhotoEdits, photo: Size): number {
  const range = widthRange(edits, photo);
  return range ? range.most / range.least : 1;
}

/** Zooms around the middle of the crop, staying inside the photo. */
export function zoomTo(edits: PhotoEdits, photo: Size, zoom: number): PhotoEdits {
  const range = widthRange(edits, photo);
  if (!range) return edits;
  const width = clamp(range.most / zoom, range.least, range.most);
  const height = Math.min(1, width * range.slope);
  const { crop } = edits;
  return {
    ...edits,
    crop: {
      x: clamp(crop.x + crop.width / 2 - width / 2, 0, 1 - width),
      y: clamp(crop.y + crop.height / 2 - height / 2, 0, 1 - height),
      width,
      height,
    },
  };
}

// ---------- Drawing the result ----------

/** The cropped part in whole pixels of the original photo (before turning and flipping). */
export function sourceBox(edits: PhotoEdits, photo: Size): CropBox {
  let box = edits.flipped ? flipBox(edits.crop) : edits.crop;
  for (let turn = edits.turns; turn % 4 !== 0; turn++) box = turnBox(box); // the rest of a full circle
  const x = clamp(Math.round(box.x * photo.width), 0, photo.width - 1);
  const y = clamp(Math.round(box.y * photo.height), 0, photo.height - 1);
  return {
    x,
    y,
    width: clamp(Math.round((box.x + box.width) * photo.width) - x, 1, photo.width - x),
    height: clamp(Math.round((box.y + box.height) * photo.height) - y, 1, photo.height - y),
  };
}

/** The finished photo's size: the crop's own pixels, shrunk to fit maxSide, never enlarged. */
export function resultSize(edits: PhotoEdits, photo: Size, maxSide: number): Size {
  const size = viewSize(sourceBox(edits, photo), edits.turns);
  const fitted = fitWithin(size.width, size.height, maxSide);
  if (edits.shape !== 'whole') return fitted;
  const side = Math.max(fitted.width, fitted.height);
  return { width: side, height: side };
}

/** Where a part of this size sits, whole and in the middle, on a canvas of size `on`. */
export function placeWhole(part: Size, on: Size): CropBox {
  const scale = Math.min(on.width / part.width, on.height / part.height);
  const width = Math.max(1, Math.round(part.width * scale));
  const height = Math.max(1, Math.round(part.height * scale));
  return { x: Math.floor((on.width - width) / 2), y: Math.floor((on.height - height) / 2), width, height };
}

/** Brightness and contrast as multipliers (1 = unchanged). */
export function levels(edits: Pick<PhotoEdits, 'brightness' | 'contrast'>): { brightness: number; contrast: number } {
  return { brightness: 1 + edits.brightness / 100, contrast: 1 + edits.contrast / 100 };
}

/**
 * The new value of every color value 0 to 255, or null when nothing changes.
 * Same formula as the CSS filter `brightness() contrast()` that the preview
 * uses. (Safari can't use a filter while drawing on a canvas.)
 */
export function levelsTable(edits: Pick<PhotoEdits, 'brightness' | 'contrast'>): Uint8ClampedArray | null {
  if (!edits.brightness && !edits.contrast) return null;
  const { brightness, contrast } = levels(edits);
  return Uint8ClampedArray.from({ length: 256 }, (_, value) => (Math.min(255, value * brightness) - 127.5) * contrast + 127.5);
}

// ---------- The size rule ----------

/** Tried in order until the file fits: lower quality first, then also fewer pixels. */
export const FIT_ATTEMPTS: readonly { quality: number; scale: number }[] = [
  { quality: 0.85, scale: 1 },
  { quality: 0.75, scale: 1 },
  { quality: 0.65, scale: 1 },
  ...Array.from({ length: 20 }, (_, index) => ({ quality: 0.65, scale: 0.85 ** (index + 1) })),
];

/**
 * An edited photo is never a larger file than the same photo without edits
 * (`maxBytes`). Encodes it with less and less quality, then fewer pixels,
 * until it fits; null when nothing does.
 */
export async function encodeWithin<T extends { size: number }>(
  size: Size,
  maxBytes: number,
  encode: (size: Size, quality: number) => Promise<T>,
): Promise<{ blob: T; width: number; height: number } | null> {
  for (const { quality, scale } of FIT_ATTEMPTS) {
    const smaller = { width: Math.max(1, Math.round(size.width * scale)), height: Math.max(1, Math.round(size.height * scale)) };
    const blob = await encode(smaller, quality);
    if (blob.size <= maxBytes) return { blob, ...smaller };
  }
  return null;
}
