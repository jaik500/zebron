import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { gameBySlug, gamePath, starsFor } from '../../src/app/features/kids/kids-games';
import { kidsText } from '../../src/app/features/kids/kids-games.i18n';
import { MAP_HEIGHT, MAP_REGIONS } from '../../src/app/features/kids/cameroon-map';
import { CAMEROON_REGIONS } from '../../src/app/features/kids/kids-games';
import {
  CAMEROON_MAP,
  PICTURE_HEIGHT,
  PICTURE_WIDTH,
  PUZZLE_CATEGORIES,
  PUZZLE_LEVELS,
  PUZZLE_PICTURES,
  PuzzlePiece,
  dealTray,
  isNear,
  looseScale,
  makeMapPieces,
  makePieces,
  nextPicture,
  pictureName,
  refillTray,
  spotCenter,
} from '../../src/app/features/kids/puzzle';

function seeded(seed: number): () => number {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

/** Every point in the outline of a piece, as "x y". */
const points = (piece: PuzzlePiece) => new Set(piece.path.match(/-?[\d.]+ -?[\d.]+/g));

describe('Kids jigsaw puzzle', () => {
  for (const level of PUZZLE_LEVELS) {
    describe(`${level.pieces} pieces`, () => {
      it('covers the whole picture, once', () => {
        const pieces = makePieces(level, seeded(3));
        expect(pieces).toHaveLength(level.pieces);
        expect(new Set(pieces.map((p) => `${p.x} ${p.y}`)).size).toBe(level.pieces);
        const area = pieces.reduce((sum, p) => sum + p.width * p.height, 0);
        expect(area).toBeCloseTo(PICTURE_WIDTH * PICTURE_HEIGHT);
      });

      it('cuts neighbours along the same line', () => {
        for (let seed = 1; seed <= 20; seed++) {
          const pieces = makePieces(level, seeded(seed));
          const at = (row: number, col: number) => pieces.find((p) => p.row === row && p.col === col);
          for (const piece of pieces) {
            for (const other of [at(piece.row, piece.col + 1), at(piece.row + 1, piece.col)]) {
              if (!other) continue;
              const shared = [...points(piece)].filter((point) => points(other).has(point));
              // 2 corners and the 10 points of the curve between them.
              expect(shared.length).toBeGreaterThanOrEqual(12);
            }
          }
        }
      });

      it('has straight sides on the border of the picture', () => {
        for (const piece of makePieces(level, seeded(5))) {
          for (const point of points(piece)) {
            const [x, y] = point.split(' ').map(Number);
            expect(x).toBeGreaterThanOrEqual(0);
            expect(x).toBeLessThanOrEqual(PICTURE_WIDTH);
            expect(y).toBeGreaterThanOrEqual(0);
            expect(y).toBeLessThanOrEqual(PICTURE_HEIGHT);
          }
        }
      });

      it('mixes the pieces: never the order of the picture', () => {
        for (let seed = 1; seed <= 40; seed++) {
          const orders = makePieces(level, seeded(seed)).map((p) => p.order);
          expect([...orders].sort((a, b) => a - b)).toEqual(orders.map((_, i) => i));
          expect(orders).not.toEqual(orders.map((_, i) => i));
        }
      });

      it('lays every piece on a wide screen, and brings the waiting ones in on a phone', () => {
        const pieces = makePieces(level, seeded(11));
        expect(dealTray(pieces, new Set(), level.wideTray)).toHaveLength(level.pieces);
        for (const tray of [level.wideTray, level.phoneTray]) {
          const placed = new Set<number>();
          let spots = dealTray(pieces, placed, tray);
          const seen = new Set<number>();
          while (placed.size < level.pieces) {
            const shown = spots.filter((id) => id !== null);
            expect(shown).toHaveLength(Math.min(tray.cols * tray.rows, level.pieces - placed.size));
            const before = spots;
            const id = shown[shown.length >> 1];
            seen.add(id);
            placed.add(id);
            spots = refillTray(spots, pieces, placed);
            // Only the spot of the placed piece changes.
            expect(spots.filter((other, i) => other !== before[i])).toHaveLength(1);
          }
          expect(seen.size).toBe(level.pieces);
          expect(spots.every((id) => id === null)).toBe(true);
          const last = spotCenter(tray.cols * tray.rows - 1, tray);
          expect(last.x).toBeLessThan(PICTURE_WIDTH);
          expect(last.y).toBeLessThan(tray.rows * tray.rowHeight);
        }
      });

      it('snaps a piece near its place, never on the middle of another', () => {
        const pieces = makePieces(level, seeded(7));
        const middle = (p: PuzzlePiece) => [p.x + p.width / 2, p.y + p.height / 2] as const;
        for (const piece of pieces) {
          const [x, y] = middle(piece);
          expect(isNear(piece, x, y)).toBe(true);
          expect(isNear(piece, x + piece.width / 2, y - piece.height / 2)).toBe(true);
          for (const other of pieces) if (other !== piece) expect(isNear(piece, ...middle(other))).toBe(false);
        }
      });

      it('earns stars and has a name in both languages', () => {
        expect(starsFor(level.score)).toBe(level.pieces === 4 ? 1 : level.pieces === 9 ? 2 : 3);
        expect(kidsText('fr').puzzle.levels[level.name]).toBeTruthy();
        expect(kidsText('en').puzzle.levels[level.name]).toBeTruthy();
      });
    });
  }

  it('has light pictures of its own, named in both languages, in every category', () => {
    for (const picture of PUZZLE_PICTURES) {
      const file = `public${picture.image}`;
      expect(existsSync(file)).toBe(true);
      const svg = readFileSync(file, 'utf8');
      expect(svg.length).toBeLessThan(40_000);
      expect(svg).toContain(`viewBox="0 0 ${PICTURE_WIDTH} ${PICTURE_HEIGHT}"`);
      expect(svg.replace('http://www.w3.org/2000/svg', '')).not.toMatch(/https?:|<script/);
      expect(pictureName(picture, 'fr')).not.toBe(pictureName(picture, 'en'));
    }
    for (const category of PUZZLE_CATEGORIES) expect(PUZZLE_PICTURES.some((p) => p.category === category)).toBe(true);
  });

  describe('map of Cameroon', () => {
    const pieces = makeMapPieces(seeded(4));
    const middle = (p: PuzzlePiece) => [p.x + p.width / 2, p.y + p.height / 2] as const;
    const placeOf = (fr: string) => pieces.find((p) => p.region!.fr === fr)!;

    it('has the 10 regions, with the names and capitals of the Cameroon tour', () => {
      const plain = (list: readonly { fr: string; en: string; capital: string }[]) => list.map((r) => [r.fr, r.en, r.capital].join('/')).sort();
      expect(plain(MAP_REGIONS)).toEqual(plain(CAMEROON_REGIONS));
      expect(pieces.map((p) => p.order).sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    });

    it('puts them where they are: north at the top, the coast on the left', () => {
      const y = (fr: string) => middle(placeOf(fr))[1];
      const x = (fr: string) => middle(placeOf(fr))[0];
      expect(['Extrême-Nord', 'Nord', 'Adamaoua', 'Centre', 'Sud'].map(y)).toEqual(['Extrême-Nord', 'Nord', 'Adamaoua', 'Centre', 'Sud'].map(y).sort((a, b) => a - b));
      expect(['Sud-Ouest', 'Littoral', 'Centre', 'Est'].map(x)).toEqual(['Sud-Ouest', 'Littoral', 'Centre', 'Est'].map(x).sort((a, b) => a - b));
      expect(y('Nord-Ouest')).toBeLessThan(y('Ouest'));
    });

    it('stays on the board, and neighbours share their border', () => {
      const pointsOf = (fr: string) => new Set(placeOf(fr).region!.points.split(','));
      for (const p of pieces) {
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x + p.width).toBeLessThanOrEqual(PICTURE_WIDTH);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.y + p.height).toBeLessThanOrEqual(MAP_HEIGHT);
      }
      for (const [a, b] of [['Extrême-Nord', 'Nord'], ['Nord', 'Adamaoua'], ['Adamaoua', 'Est'], ['Adamaoua', 'Centre'], ['Centre', 'Est'], ['Centre', 'Sud'], ['Est', 'Sud'], ['Centre', 'Littoral'], ['Littoral', 'Sud-Ouest'], ['Littoral', 'Ouest'], ['Ouest', 'Nord-Ouest'], ['Ouest', 'Sud-Ouest'], ['Nord-Ouest', 'Sud-Ouest']]) {
        expect([...pointsOf(a)].filter((point) => pointsOf(b).has(point)).length, `${a} and ${b}`).toBeGreaterThanOrEqual(2);
      }
    });

    it('snaps a region at its own place only, and fits every one in the tray', () => {
      for (const piece of pieces) {
        expect(isNear(piece, ...middle(piece))).toBe(true);
        for (const other of pieces) if (other !== piece) expect(isNear(piece, ...middle(other)), `${piece.region!.fr} at ${other.region!.fr}`).toBe(false);
        for (const tray of [CAMEROON_MAP.wideTray, CAMEROON_MAP.phoneTray]) {
          const scale = looseScale(piece, tray);
          expect(scale).toBeLessThanOrEqual(1);
          expect(piece.width * scale).toBeLessThan(PICTURE_WIDTH / tray.cols);
          expect(piece.height * scale).toBeLessThan(tray.rowHeight);
        }
      }
      expect(starsFor(CAMEROON_MAP.score)).toBe(3);
    });
  });

  it('goes from picture to picture and back to the first', () => {
    const seen = new Set<string>();
    let picture = PUZZLE_PICTURES[0];
    for (let i = 0; i < PUZZLE_PICTURES.length; i++) {
      seen.add(picture.key);
      picture = nextPicture(picture);
    }
    expect(seen.size).toBe(PUZZLE_PICTURES.length);
    expect(picture).toBe(PUZZLE_PICTURES[0]);
  });

  it('has the same address in both areas', () => {
    const game = gameBySlug('puzzle')!;
    expect(gamePath(game, 'kids')).toBe('/kids/puzzle');
    expect(gamePath(game, 'cm')).toBe('/cm/jeux/puzzle');
  });
});
