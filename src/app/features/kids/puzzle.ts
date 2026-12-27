/**
 * The jigsaw puzzle of Zebron Kids: levels, pictures, the shape of the pieces
 * and where they lie. Pure logic, no Angular (tests/unit/kids-puzzle.test.ts).
 *
 * Everything is measured in picture units: a picture is 400 x 300, the map of
 * Cameroon 400 x MAP_HEIGHT. The page turns units into percentages, so the puzzle fits any screen.
 */
import { MAP_REGIONS, MapRegion } from './cameroon-map';
import { KidsAges, KidsLanguage, Random, shuffle } from './kids-games';

export const PICTURE_WIDTH = 400;
export const PICTURE_HEIGHT = 300;
/** Space between the picture and the loose pieces. */
export const TRAY_GAP = 12;

export type PuzzleLevelName = 'easy' | 'medium' | 'hard' | 'expert';

/** Where the loose pieces lie: rows and columns, the height of a row, and how much smaller they are drawn. */
export interface PuzzleTray {
  cols: number;
  rows: number;
  rowHeight: number;
  scale: number;
}

export interface PuzzleLevel {
  name: PuzzleLevelName;
  pieces: 4 | 9 | 16 | 25;
  /** Pieces per row and per column. */
  side: number;
  ages: KidsAges;
  /** Kept as the score out of 10 (starsFor: 1, 2 or 3 stars). */
  score: number;
  /** Beside the picture on a wide screen: every piece. */
  wideTray: PuzzleTray;
  /** Under the picture on a phone: one screen high, the other pieces wait their turn. */
  phoneTray: PuzzleTray;
}

export const PUZZLE_LEVELS: readonly PuzzleLevel[] = [
  {
    name: 'easy', pieces: 4, side: 2, ages: '4-7', score: 5,
    wideTray: { cols: 2, rows: 2, rowHeight: 140, scale: 0.68 },
    phoneTray: { cols: 2, rows: 2, rowHeight: 94, scale: 0.46 },
  },
  {
    name: 'medium', pieces: 9, side: 3, ages: '4-7', score: 8,
    wideTray: { cols: 3, rows: 3, rowHeight: 100, scale: 0.72 },
    phoneTray: { cols: 3, rows: 2, rowHeight: 94, scale: 0.7 },
  },
  {
    name: 'hard', pieces: 16, side: 4, ages: '8-12', score: 9,
    wideTray: { cols: 4, rows: 4, rowHeight: 75, scale: 0.74 },
    phoneTray: { cols: 4, rows: 2, rowHeight: 90, scale: 0.82 },
  },
  {
    name: 'expert', pieces: 25, side: 5, ages: '8-12', score: 10,
    wideTray: { cols: 5, rows: 5, rowHeight: 66, scale: 0.78 },
    phoneTray: { cols: 5, rows: 2, rowHeight: 86, scale: 0.84 },
  },
];

export const PUZZLE_CATEGORIES = ['cameroon', 'nature', 'school'] as const;
export type PuzzleCategory = (typeof PUZZLE_CATEGORIES)[number];

export interface PuzzlePicture {
  key: string;
  category: PuzzleCategory;
  image: string;
  fr: string;
  en: string;
}

/** Drawn for Zebron, in the order of the categories. */
export const PUZZLE_PICTURES: readonly PuzzlePicture[] = [
  { key: 'market', category: 'cameroon', image: '/images/puzzle/market.svg', fr: 'Le marché', en: 'The market' },
  { key: 'mountain', category: 'cameroon', image: '/images/puzzle/mountain.svg', fr: 'Le mont Cameroun', en: 'Mount Cameroon' },
  { key: 'animals', category: 'nature', image: '/images/puzzle/animals.svg', fr: 'Les animaux', en: 'The animals' },
  { key: 'mango-tree', category: 'nature', image: '/images/puzzle/mango-tree.svg', fr: 'Le manguier', en: 'The mango tree' },
  { key: 'school', category: 'school', image: '/images/puzzle/school.svg', fr: 'L’école', en: 'The school' },
  { key: 'football', category: 'school', image: '/images/puzzle/football.svg', fr: 'Le match de football', en: 'The football match' },
];

export function pictureName(picture: PuzzlePicture, language: KidsLanguage): string {
  return language === 'fr' ? picture.fr : picture.en;
}

export interface PuzzlePiece {
  id: number;
  row: number;
  col: number;
  /** Its place in the picture. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** SVG outline, in picture units. */
  path: string;
  /** Its turn when the loose pieces are laid out, mixed. */
  order: number;
  /** How far from its place it still snaps. */
  snapX: number;
  snapY: number;
  /** Map puzzle only. */
  region?: MapRegion;
}

type Point = readonly [number, number];
const round = (n: number) => Math.round(n * 100) / 100;

/**
 * One side of a piece. `bump` 1 sticks out, -1 goes in, 0 is the straight
 * border. The curve is the same read from either end, so two neighbours fit.
 */
function side([x1, y1]: Point, [x2, y2]: Point, bump: number, size: number): string {
  if (!bump) return `L${round(x2)} ${round(y2)}`;
  const length = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / length;
  const uy = (y2 - y1) / length;
  // `along` from the middle of the side, `out` away from the piece.
  const at = (along: number, out: number) => {
    const a = length / 2 + along * size;
    const o = out * size * bump;
    return `${round(x1 + ux * a + uy * o)} ${round(y1 + uy * a - ux * o)}`;
  };
  return (
    `L${at(-0.08, 0)}C${at(-0.04, 0.06)} ${at(-0.13, 0.08)} ${at(-0.12, 0.14)}` +
    `C${at(-0.11, 0.23)} ${at(0.11, 0.23)} ${at(0.12, 0.14)}C${at(0.13, 0.08)} ${at(0.04, 0.06)} ${at(0.08, 0)}` +
    `L${round(x2)} ${round(y2)}`
  );
}

/** The pieces of a level, cut and mixed. */
export function makePieces(level: PuzzleLevel, random: Random = Math.random): PuzzlePiece[] {
  const n = level.side;
  const width = PICTURE_WIDTH / n;
  const height = PICTURE_HEIGHT / n;
  const size = Math.min(width, height);
  const bumps = () => Array.from({ length: n }, () => Array.from({ length: n }, () => (random() < 0.5 ? 1 : -1)));
  /** right[r][c]: the side between a piece and the next one; down[r][c]: the one below. */
  const right = bumps();
  const down = bumps();
  const turns = shuffle(Array.from({ length: n * n }, (_, i) => i), random);
  // Mixed pieces must not lie in the order of the picture.
  if (turns.every((turn, i) => turn === i)) turns.reverse();

  return turns.map((order, id) => {
    const row = Math.floor(id / n);
    const col = id % n;
    const x = col * width;
    const y = row * height;
    const a: Point = [x, y];
    const b: Point = [x + width, y];
    const c: Point = [x + width, y + height];
    const d: Point = [x, y + height];
    const path =
      `M${round(x)} ${round(y)}` +
      side(a, b, row ? -down[row - 1][col] : 0, size) +
      side(b, c, col < n - 1 ? right[row][col] : 0, size) +
      side(c, d, row < n - 1 ? down[row][col] : 0, size) +
      side(d, a, col ? -right[row][col - 1] : 0, size) +
      'Z';
    return {
      id,
      row,
      col,
      x,
      y,
      width,
      height,
      path,
      order,
      snapX: width * 0.6,
      snapY: height * 0.6,
    };
  });
}

/** The map puzzle: the 10 regions of Cameroon. */
export const CAMEROON_MAP = {
  fr: 'La carte du Cameroun',
  en: 'The map of Cameroon',
  score: 9,
  wideTray: { cols: 4, rows: 3, rowHeight: 140, scale: 1 },
  phoneTray: { cols: 4, rows: 1, rowHeight: 122, scale: 1 },
} as const;

export function regionName(region: MapRegion, language: KidsLanguage): string {
  return language === 'fr' ? region.fr : region.en;
}

/** The regions as pieces, mixed. */
export function makeMapPieces(random: Random = Math.random): PuzzlePiece[] {
  const turns = shuffle(MAP_REGIONS.map((_, i) => i), random);
  return MAP_REGIONS.map((region, id) => {
    const points = region.points.split(',').map((point) => point.split(' ').map(Number));
    const xs = points.map((point) => point[0]);
    const ys = points.map((point) => point[1]);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return {
      id,
      row: 0,
      col: id,
      x,
      y,
      width: Math.max(...xs) - x,
      height: Math.max(...ys) - y,
      path: `M${region.points}Z`,
      order: turns[id],
      snapX: 22,
      snapY: 22,
      region,
    };
  });
}

/** How large a loose piece is drawn: regions differ in size, so each one fits its spot (with room for its name). */
export function looseScale(piece: PuzzlePiece, tray: PuzzleTray): number {
  if (!piece.region) return tray.scale;
  return Math.min(1, (PICTURE_WIDTH / tray.cols - 14) / piece.width, (tray.rowHeight - 34) / piece.height);
}

/** The pieces on the tray, by spot (null: an empty spot); the ones that do not fit wait. */
export function dealTray(pieces: readonly PuzzlePiece[], placed: ReadonlySet<number>, tray: PuzzleTray): (number | null)[] {
  const waiting = pieces.filter((piece) => !placed.has(piece.id)).sort((a, b) => a.order - b.order);
  return Array.from({ length: tray.cols * tray.rows }, (_, spot) => waiting[spot]?.id ?? null);
}

/** After a piece is placed, the next one that waits takes its spot; the others do not move. */
export function refillTray(spots: readonly (number | null)[], pieces: readonly PuzzlePiece[], placed: ReadonlySet<number>): (number | null)[] {
  const next = pieces
    .filter((piece) => !placed.has(piece.id) && !spots.includes(piece.id))
    .sort((a, b) => a.order - b.order);
  return spots.map((id) => (id === null || !placed.has(id) ? id : (next.shift()?.id ?? null)));
}

/** Middle of a spot, from the tray's corner. */
export function spotCenter(spot: number, tray: PuzzleTray): { x: number; y: number } {
  return {
    x: ((spot % tray.cols) + 0.5) * (PICTURE_WIDTH / tray.cols),
    y: (Math.floor(spot / tray.cols) + 0.5) * tray.rowHeight,
  };
}

/** Close enough to snap: the middle of the piece is over its own place, or just beside it. */
export function isNear(piece: PuzzlePiece, centerX: number, centerY: number): boolean {
  return (
    Math.abs(centerX - (piece.x + piece.width / 2)) <= piece.snapX &&
    Math.abs(centerY - (piece.y + piece.height / 2)) <= piece.snapY
  );
}

/** The picture after this one, round and round. */
export function nextPicture(picture: PuzzlePicture): PuzzlePicture {
  return PUZZLE_PICTURES[(PUZZLE_PICTURES.indexOf(picture) + 1) % PUZZLE_PICTURES.length];
}
