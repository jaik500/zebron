/**
 * Makes src/app/features/kids/cameroon-map.ts (the map puzzle of Zebron Kids)
 * from the 10 regions of Cameroon in GeoJSON.
 *
 *   node scripts/kids-cameroon-map.mjs <geoBoundaries-CMR-ADM1_simplified.geojson>
 *
 * Source: geoBoundaries, gbOpen, CMR ADM1 (boundary CMR-ADM1-27767025),
 * https://www.geoboundaries.org/api/current/gbOpen/CMR/ADM1/, Creative Commons
 * Attribution 3.0: keep the credit line shown under the puzzle.
 *
 * Borders between two regions are simplified once, for both: the pieces fit.
 */
import fs from 'node:fs';

const file = process.argv[2];
if (!file) throw new Error('Give the GeoJSON file.');

/** The puzzle's board, in units; the map fills its height and leaves the coast side (left) free. */
const HEIGHT = 420;
const TOP = 8;
const RIGHT = 392;
/** Largest distance a border may move, in units. */
const TOLERANCE = 1.1;

/** Colors chosen so that no two neighbours look alike. */
const REGIONS = {
  'CM-AD': ['Adamaoua', 'Adamawa', 'Ngaoundéré', '#f59e0b'],
  'CM-CE': ['Centre', 'Centre', 'Yaoundé', '#15803d'],
  'CM-ES': ['Est', 'East', 'Bertoua', '#7c3aed'],
  'CM-EN': ['Extrême-Nord', 'Far North', 'Maroua', '#dc2626'],
  'CM-LT': ['Littoral', 'Littoral', 'Douala', '#0284c7'],
  'CM-NO': ['Nord', 'North', 'Garoua', '#0f766e'],
  'CM-NW': ['Nord-Ouest', 'North-West', 'Bamenda', '#be185d'],
  'CM-OU': ['Ouest', 'West', 'Bafoussam', '#ca8a04'],
  'CM-SU': ['Sud', 'South', 'Ebolowa', '#ea580c'],
  'CM-SW': ['Sud-Ouest', 'South-West', 'Buea', '#4f46e5'],
};

const features = JSON.parse(fs.readFileSync(file, 'utf8')).features;
const rings = features.map((f) => {
  if (f.geometry.type !== 'Polygon' || f.geometry.coordinates.length !== 1) throw new Error(`${f.properties.shapeName}: one outline expected`);
  return f.geometry.coordinates[0].slice(0, -1);
});
const all = rings.flat();
const [west, east] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))];
const [south, north] = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
// A degree of longitude is a little shorter than one of latitude.
const shrink = Math.cos((((south + north) / 2) * Math.PI) / 180);
const scale = (HEIGHT - 2 * TOP) / (north - south);
const project = ([lon, lat]) => [RIGHT - (east - lon) * shrink * scale, TOP + (north - lat) * scale];

// Which regions touch each point: a border runs while that set stays the same.
const owners = new Map();
rings.forEach((ring, i) => ring.forEach((p) => {
  const key = p.join();
  if (!owners.has(key)) owners.set(key, new Set());
  owners.get(key).add(i);
}));
const ownersOf = (p) => [...owners.get(p.join())].sort((a, b) => a - b).join('|');

/** Douglas-Peucker on projected points. */
function simplify(points) {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points.at(-1)];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = 0;
  let index = 0;
  points.slice(1, -1).forEach((p, i) => {
    const d = length ? Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length : Math.hypot(p[0] - a[0], p[1] - a[1]);
    if (d > far) [far, index] = [d, i + 1];
  });
  if (far <= TOLERANCE) return [a, b];
  return [...simplify(points.slice(0, index + 1)).slice(0, -1), ...simplify(points.slice(index))];
}

const round = (n) => Math.round(n * 10) / 10;
const cache = new Map();
/** A border, always simplified in the same direction so both regions get the same points. */
function border(points) {
  const [first, last] = [points[0].join(), points.at(-1).join()];
  const flip = first > last || (first === last && points[1].join() > points.at(-2).join());
  const ordered = flip ? [...points].reverse() : points;
  const key = `${ordered[0]}/${ordered[1]}/${ordered.at(-1)}/${ordered.length}`;
  if (!cache.has(key)) cache.set(key, simplify(ordered.map(project)).map(([x, y]) => [round(x), round(y)]));
  return flip ? [...cache.get(key)].reverse() : cache.get(key);
}

const outlines = rings.map((ring) => {
  // Corners: where the neighbours change.
  const n = ring.length;
  const isCorner = (i) => {
    const [before, here, after] = [ownersOf(ring[(i + n - 1) % n]), ownersOf(ring[i]), ownersOf(ring[(i + 1) % n])];
    return here !== before || here !== after ? here.split('|').length >= Math.max(before.split('|').length, after.split('|').length) : false;
  };
  const corners = ring.map((_, i) => i).filter(isCorner);
  if (corners.length < 2) throw new Error('A region without neighbours?');
  return corners.flatMap((from, k) => {
    const to = corners[(k + 1) % corners.length];
    const points = [];
    for (let i = from; ; i = (i + 1) % n) {
      points.push(ring[i]);
      if (i === to && points.length > 1) break;
    }
    return border(points).slice(0, -1);
  });
});

/** The point deepest inside an outline: where the name is written. */
function deepest(points) {
  const inside = ([x, y]) => points.reduce((odd, [x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length];
    return y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? !odd : odd;
  }, false);
  const depth = ([x, y]) => Math.min(...points.map(([x1, y1], i) => {
    const [x2, y2] = points[(i + 1) % points.length];
    const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2 || 1)));
    // Names are wider than they are high.
    return Math.hypot((x - x1 - t * (x2 - x1)) * 0.6, y - y1 - t * (y2 - y1));
  }));
  let best = [0, 0, -1];
  for (let x = 0; x < 400; x += 2) for (let y = 0; y < HEIGHT; y += 2) if (inside([x, y])) { const d = depth([x, y]); if (d > best[2]) best = [x, y, d]; }
  return best;
}

const lines = features
  .map((f, i) => {
    const [fr, en, capital, color] = REGIONS[f.properties.shapeISO];
    const [x, y] = deepest(outlines[i]);
    return { fr, text: `  { fr: '${fr}', en: '${en}', capital: '${capital}', color: '${color}', nameX: ${x}, nameY: ${y}, points: '${outlines[i].map((p) => p.join(' ')).join(',')}' },` };
  })
  .sort((a, b) => a.fr.localeCompare(b.fr, 'fr'));

fs.writeFileSync('src/app/features/kids/cameroon-map.ts', `/**
 * The 10 regions of Cameroon for the map puzzle of Zebron Kids.
 * Made by scripts/kids-cameroon-map.mjs: do not edit by hand.
 *
 * Map: geoBoundaries (geoboundaries.org), after NordNordWest and Ji-Elle
 * (Wikimedia Commons), Creative Commons Attribution 3.0, simplified. The credit is shown under the puzzle (kids-games.i18n.ts).
 */
export interface MapRegion {
  fr: string;
  en: string;
  capital: string;
  color: string;
  /** Where the name is written. */
  nameX: number;
  nameY: number;
  /** The outline: "x y" points, on a board of 400 x ${HEIGHT}. */
  points: string;
}

export const MAP_HEIGHT = ${HEIGHT};

export const MAP_REGIONS: readonly MapRegion[] = [
${lines.map((l) => l.text).join('\n')}
];
`);
console.log(outlines.map((o, i) => `${features[i].properties.shapeName} ${o.length}`).join(', '));
