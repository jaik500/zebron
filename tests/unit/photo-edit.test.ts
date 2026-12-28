import { describe, expect, it } from 'vitest';

import {
  CropBox,
  CropHandle,
  CropShape,
  FIT_ATTEMPTS,
  MIN_CROP,
  PhotoEdits,
  encodeWithin,
  flip,
  isUnedited,
  levelsTable,
  maxZoom,
  moveCrop,
  noEdits,
  placeWhole,
  resizeCrop,
  resultSize,
  rotateRight,
  sourceBox,
  viewSize,
  withShape,
  zoomOf,
  zoomTo,
} from '../../src/app/features/community/components/post-attachments/photo-edit';

const landscape = { width: 4000, height: 3000 };
const topLeft = { x: 0, y: 0, width: 0.25, height: 0.5 };

const near = (box: CropBox, expected: CropBox) => {
  for (const key of ['x', 'y', 'width', 'height'] as const) expect(box[key], key).toBeCloseTo(expected[key], 9);
};
/** Width ÷ height of the crop in real pixels. */
const ratio = (edits: PhotoEdits, photo = landscape) => {
  const view = viewSize(photo, edits.turns);
  return (edits.crop.width * view.width) / (edits.crop.height * view.height);
};

describe('rotate and flip', () => {
  it('turns the crop with the photo: top left goes to top right', () => {
    const turned = rotateRight({ ...noEdits(), crop: topLeft }, landscape);
    expect(turned.turns).toBe(1);
    near(turned.crop, { x: 0.5, y: 0, width: 0.5, height: 0.25 });
  });

  it('comes back to the start after four turns, or two flips', () => {
    for (const start of [{ ...noEdits(), crop: topLeft }, flip({ ...noEdits(), crop: topLeft })]) {
      let edits = start;
      for (let i = 0; i < 4; i++) edits = rotateRight(edits, landscape);
      expect(edits.turns).toBe(start.turns);
      near(edits.crop, start.crop);
      near(flip(flip(start)).crop, start.crop);
    }
  });

  it('always crops the same part of the original, however the photo is turned and flipped', () => {
    const start: PhotoEdits = { ...noEdits(), crop: { x: 0.1, y: 0.2, width: 0.3, height: 0.4 } };
    const expected = { x: 400, y: 600, width: 1200, height: 1200 };
    let edits = start;
    for (const step of ['turn', 'flip', 'turn', 'turn', 'flip', 'turn', 'flip', 'turn']) {
      edits = step === 'turn' ? rotateRight(edits, landscape) : flip(edits);
      expect(sourceBox(edits, landscape), step).toEqual(expected);
    }
  });
});

describe('crop', () => {
  it('makes set shapes as large as fits, on any photo and turn', () => {
    const wanted: [CropShape, number][] = [['square', 1], ['portrait', 4 / 5], ['wide', 16 / 9]];
    for (const photo of [landscape, { width: 900, height: 1600 }, { width: 5000, height: 500 }]) {
      for (const [shape, value] of wanted) {
        let edits = withShape({ ...noEdits(), crop: topLeft }, shape, photo);
        for (let turn = 0; turn < 4; turn++) {
          expect(ratio(edits, photo), shape).toBeCloseTo(value, 6);
          expect(Math.max(edits.crop.width, edits.crop.height)).toBeCloseTo(1, 9);
          edits = rotateRight(edits, photo);
        }
      }
    }
  });

  it('keeps the crop when going back to any shape', () => {
    const square = withShape(noEdits(), 'square', landscape);
    expect(withShape(square, 'free', landscape).crop).toEqual(square.crop);
  });

  it('moves inside the photo only', () => {
    near(moveCrop(topLeft, 5, -5), { x: 0.75, y: 0, width: 0.25, height: 0.5 });
  });

  it('resizes from a corner, keeping the opposite one', () => {
    const crop = { x: 0.2, y: 0.2, width: 0.6, height: 0.6 };
    near(resizeCrop(crop, 'nw', 0.1, 0.2, 'free', landscape), { x: 0.3, y: 0.4, width: 0.5, height: 0.4 });
    near(resizeCrop(crop, 'e', -0.1, 0.5, 'free', landscape), { x: 0.2, y: 0.2, width: 0.5, height: 0.6 });
  });

  it('stays inside the photo, large enough and in its shape, wherever the pointer goes', () => {
    const handles: CropHandle[] = ['nw', 'ne', 'sw', 'se', 'n', 's', 'e', 'w'];
    for (const photo of [landscape, { width: 700, height: 2100 }]) {
      for (const shape of ['free', 'square', 'portrait', 'wide'] as const) {
        const start = withShape(noEdits(), shape, photo);
        for (const handle of handles) {
          for (const [dx, dy] of [[9, 9], [-9, -9], [9, -9], [-9, 9], [0.13, 0], [0, -0.07]]) {
            const crop = resizeCrop(start.crop, handle, dx, dy, shape, photo);
            expect(crop.x).toBeGreaterThanOrEqual(-1e-9);
            expect(crop.y).toBeGreaterThanOrEqual(-1e-9);
            expect(crop.x + crop.width).toBeLessThanOrEqual(1 + 1e-9);
            expect(crop.y + crop.height).toBeLessThanOrEqual(1 + 1e-9);
            // A wide crop of a tall photo may start thinner than the minimum.
            expect(crop.width).toBeGreaterThanOrEqual(Math.min(MIN_CROP, start.crop.width) - 1e-9);
            expect(crop.height).toBeGreaterThanOrEqual(Math.min(MIN_CROP, start.crop.height) - 1e-9);
            if (shape !== 'free') expect(ratio({ ...start, crop }, photo)).toBeCloseTo(ratio(start, photo), 6);
          }
        }
      }
    }
  });
});

describe('result', () => {
  it('uses the crop at its own size, shrinks to the limit and never enlarges', () => {
    expect(resultSize(noEdits(), landscape, 1280)).toEqual({ width: 1280, height: 960 });
    expect(resultSize(rotateRight(noEdits(), landscape), landscape, 1280)).toEqual({ width: 960, height: 1280 });
    expect(resultSize({ ...noEdits(), crop: topLeft }, landscape, 1280)).toEqual({ width: 853, height: 1280 });
    expect(resultSize({ ...noEdits(), crop: topLeft }, { width: 400, height: 300 }, 1280)).toEqual({ width: 100, height: 150 });
  });

  it('stays inside tiny photos', () => {
    const photo = { width: 3, height: 1 };
    const edits = { ...noEdits(), crop: { x: 0.8, y: 0.8, width: 0.2, height: 0.2 } };
    const box = sourceBox(edits, photo);
    expect(box).toEqual({ x: 2, y: 0, width: 1, height: 1 });
    expect(resultSize(edits, photo, 1280)).toEqual({ width: 1, height: 1 });
  });

  it('knows when nothing was changed', () => {
    expect(isUnedited(noEdits())).toBe(true);
    expect(isUnedited({ ...noEdits(), brightness: 1 })).toBe(false);
    expect(isUnedited(flip(noEdits()))).toBe(false);
    expect(isUnedited({ ...noEdits(), crop: topLeft })).toBe(false);
  });

  it('changes brightness and contrast like the CSS filters of the preview', () => {
    expect(levelsTable(noEdits())).toBeNull();
    const lighter = levelsTable({ brightness: 50, contrast: 0 })!;
    expect([lighter[0], lighter[100], lighter[200]]).toEqual([0, 150, 255]);
    const flatter = levelsTable({ brightness: 0, contrast: -50 })!;
    expect([flatter[0], flatter[255]]).toEqual([64, 191]);
    const stronger = levelsTable({ brightness: 0, contrast: 50 })!;
    expect([stronger[0], stronger[255]]).toEqual([0, 255]);
  });
});

describe('size rule: an edited photo is never a larger file than the unedited one', () => {
  const size = { width: 1280, height: 960 };
  /** A pretend encoder: bytes grow with pixels and quality. */
  const encoder = (bytesPerPixel: number) => {
    const calls: { width: number; height: number; quality: number }[] = [];
    const encode = async (part: { width: number; height: number }, quality: number) => {
      calls.push({ ...part, quality });
      return { size: Math.ceil(part.width * part.height * bytesPerPixel * quality) };
    };
    return { calls, encode };
  };

  it('keeps full quality and size when the file already fits', async () => {
    const { calls, encode } = encoder(0.1);
    const result = await encodeWithin(size, 200_000, encode);
    expect(result).toMatchObject(size);
    expect(calls).toEqual([{ ...size, quality: 0.85 }]);
  });

  it('lowers quality first, then pixels, until it fits', async () => {
    const { calls, encode } = encoder(0.1);
    const lower = await encodeWithin(size, 95_000, encode);
    expect(lower).toMatchObject(size);
    expect(calls.at(-1)?.quality).toBe(0.75);
    for (const limit of [60_000, 20_000, 1_000]) {
      const result = await encodeWithin(size, limit, encode);
      expect(result!.blob.size).toBeLessThanOrEqual(limit);
      expect(result!.width).toBeLessThan(size.width);
      expect(result!.width / result!.height).toBeCloseTo(4 / 3, 1);
    }
  });

  it('gives nothing rather than a larger file', async () => {
    const { calls, encode } = encoder(1000);
    expect(await encodeWithin(size, 10, encode)).toBeNull();
    expect(calls).toHaveLength(FIT_ATTEMPTS.length);
  });

  it('never asks for more pixels or quality than the photo would have had', () => {
    for (const attempt of FIT_ATTEMPTS) {
      expect(attempt.scale).toBeLessThanOrEqual(1);
      expect(attempt.quality).toBeLessThanOrEqual(0.85);
    }
  });
});

describe('Market: a square with zoom', () => {
  const photos = [landscape, { width: 3000, height: 4000 }, { width: 1080, height: 1080 }, { width: 8000, height: 1000 }];

  it('always gives a square, at most 1080 pixels a side and never enlarged', () => {
    for (const photo of photos) {
      let edits = withShape(noEdits(), 'square', photo);
      for (let turn = 0; turn < 4; turn++) {
        for (const zoom of [1, 1.7, 99]) {
          const size = resultSize(zoomTo(edits, photo, zoom), photo, 1080);
          expect(Math.abs(size.width - size.height)).toBeLessThanOrEqual(1);
          expect(size.width).toBeLessThanOrEqual(Math.min(1080, photo.width, photo.height));
        }
        edits = rotateRight(edits, photo);
      }
    }
  });

  it('zooms around the middle, and back out to the largest square', () => {
    const start = withShape(noEdits(), 'square', landscape);
    expect(zoomOf(start, landscape)).toBeCloseTo(1, 9);
    const closer = zoomTo(start, landscape, 2);
    near(closer.crop, { x: 0.3125, y: 0.25, width: 0.375, height: 0.5 });
    expect(zoomOf(closer, landscape)).toBeCloseTo(2, 9);
    near(zoomTo(closer, landscape, 1).crop, start.crop);
  });

  it('stays inside the photo when zooming out from a corner', () => {
    const corner = { ...withShape(noEdits(), 'square', landscape), crop: { x: 0.7, y: 0.6, width: 0.3, height: 0.4 } };
    const out = zoomTo(corner, landscape, 1);
    expect(out.crop.x + out.crop.width).toBeLessThanOrEqual(1 + 1e-9);
    expect(out.crop.y + out.crop.height).toBeLessThanOrEqual(1 + 1e-9);
  });

  it('never zooms closer than the smallest crop', () => {
    for (const photo of photos) {
      const start = withShape(noEdits(), 'square', photo);
      const most = maxZoom(start, photo);
      expect(most).toBeGreaterThanOrEqual(1);
      expect(zoomOf(zoomTo(start, photo, 99), photo)).toBeCloseTo(most, 9);
    }
  });

  it('has no zoom without a set shape', () => {
    expect(maxZoom(noEdits(), landscape)).toBe(1);
    expect(zoomTo(noEdits(), landscape, 2)).toEqual(noEdits());
  });
});

describe('Market: the whole photo on a square', () => {
  it('shows everything again after a square crop', () => {
    const edits = withShape(withShape(noEdits(), 'square', landscape), 'whole', landscape);
    near(edits.crop, { x: 0, y: 0, width: 1, height: 1 });
    expect(isUnedited(edits)).toBe(false);
  });

  it('makes a square as large as the longer side', () => {
    const whole = withShape(noEdits(), 'whole', landscape);
    expect(resultSize(whole, landscape, 1080)).toEqual({ width: 1080, height: 1080 });
    expect(resultSize(rotateRight(whole, landscape), landscape, 1080)).toEqual({ width: 1080, height: 1080 });
    expect(resultSize(whole, { width: 600, height: 200 }, 1080)).toEqual({ width: 600, height: 600 });
  });

  it('puts the photo in the middle without stretching it', () => {
    expect(placeWhole(landscape, { width: 1080, height: 1080 })).toEqual({ x: 0, y: 135, width: 1080, height: 810 });
    expect(placeWhole({ width: 3000, height: 4000 }, { width: 1080, height: 1080 })).toEqual({ x: 135, y: 0, width: 810, height: 1080 });
    expect(placeWhole({ width: 500, height: 500 }, { width: 500, height: 500 })).toEqual({ x: 0, y: 0, width: 500, height: 500 });
  });
});
