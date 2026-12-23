/**
 * Small chart helpers for dashboards (inline SVG, no chart library), drawn by
 * chart-parts.component.ts. Pure, so they are tested in
 * tests/unit/personal-dashboards.test.ts.
 */

/** Series colours: Zebron teal first. Full class names (Tailwind only generates literal ones). */
export const SERIES_DOTS = ['bg-brand', 'bg-sky-500', 'bg-amber-500', 'bg-emerald-500', 'bg-violet-500', 'bg-rose-500', 'bg-slate-400'];
export const SERIES_FILLS = ['fill-brand', 'fill-sky-500', 'fill-amber-500', 'fill-emerald-500', 'fill-violet-500', 'fill-rose-500', 'fill-slate-400'];

/** Line series: colour and dash, so lines differ without colour too. */
export const LINE_STYLES = [
  { stroke: 'stroke-brand', fill: 'fill-brand', dash: '' },
  { stroke: 'stroke-amber-500', fill: 'fill-amber-500', dash: '6 3' },
  { stroke: 'stroke-sky-500', fill: 'fill-sky-500', dash: '2 3' },
] as const;

/** Points of a line as separate runs: a null breaks the line (no data is not zero). */
export function lineRuns<T extends { value: number | null }>(points: readonly T[]): T[][] {
  const runs: T[][] = [];
  let run: T[] = [];
  for (const point of points) {
    if (point.value === null) {
      if (run.length) runs.push(run);
      run = [];
    } else run.push(point);
  }
  if (run.length) runs.push(run);
  return runs;
}

function polar(cx: number, cy: number, r: number, angle: number): [number, number] {
  return [Math.round((cx + r * Math.cos(angle)) * 100) / 100, Math.round((cy + r * Math.sin(angle)) * 100) / 100];
}

/** A ring or pie slice between two angles (radians, 0 = 3 o'clock, clockwise); inner 0 = pie. */
export function arcPath(cx: number, cy: number, inner: number, outer: number, from: number, to: number): string {
  const sweep = to - from;
  if (sweep <= 0) return '';
  if (sweep >= Math.PI * 2 - 1e-6) {
    // A full circle in two halves (one arc cannot start and end at the same point).
    return arcPath(cx, cy, inner, outer, from, from + Math.PI) + ' ' + arcPath(cx, cy, inner, outer, from + Math.PI, from + Math.PI * 2 - 1e-6);
  }
  const large = sweep > Math.PI ? 1 : 0;
  const [x0, y0] = polar(cx, cy, outer, from);
  const [x1, y1] = polar(cx, cy, outer, to);
  if (inner <= 0) return `M${cx},${cy} L${x0},${y0} A${outer},${outer} 0 ${large} 1 ${x1},${y1} Z`;
  const [x2, y2] = polar(cx, cy, inner, to);
  const [x3, y3] = polar(cx, cy, inner, from);
  return `M${x0},${y0} A${outer},${outer} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${inner},${inner} 0 ${large} 0 ${x3},${y3} Z`;
}

export interface Slice {
  key: string;
  label: string;
  value: number;
  share: number;
  path: string;
  fill: string;
  dot: string;
}

/** Pie or donut slices from the top, clockwise. */
export function slices(rows: readonly { key: string; label: string; value: number }[], donut: boolean, size = 100): Slice[] {
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  if (!total) return [];
  const r = size / 2;
  let angle = -Math.PI / 2;
  return rows.map((row, index) => {
    const sweep = (row.value / total) * Math.PI * 2;
    const path = arcPath(r, r, donut ? r * 0.6 : 0, r, angle, angle + sweep);
    angle += sweep;
    return { ...row, share: row.value / total, path, fill: SERIES_FILLS[index % SERIES_FILLS.length], dot: SERIES_DOTS[index % SERIES_DOTS.length] };
  });
}

/** Half-circle gauge: the track and the value arc for a share of 0–1. */
export function gaugePaths(share: number, width = 120): { track: string; value: string } {
  const r = width / 2;
  const clamped = Math.max(0, Math.min(1, share));
  return {
    track: arcPath(r, r, r * 0.68, r, Math.PI, Math.PI * 2),
    value: clamped > 0 ? arcPath(r, r, r * 0.68, r, Math.PI, Math.PI + clamped * Math.PI) : '',
  };
}

/** Bars for a mini chart: x, width, y, height in a 100 × 30 box. */
export function miniBars(values: readonly number[]): { x: number; w: number; y: number; h: number }[] {
  const max = Math.max(1, ...values);
  const slot = 100 / Math.max(values.length, 1);
  return values.map((value, index) => {
    const h = Math.max(value ? 1 : 0, (value / max) * 30);
    return { x: index * slot + slot * 0.15, w: slot * 0.7, y: 30 - h, h };
  });
}

/** Adds up a daily series into weeks ending on the last day. */
export function weekly(values: readonly number[]): number[] {
  const out: number[] = [];
  const start = values.length % 7;
  if (start) out.push(values.slice(0, start).reduce((a, b) => a + b, 0));
  for (let index = start; index < values.length; index += 7) out.push(values.slice(index, index + 7).reduce((a, b) => a + b, 0));
  return out;
}

/** A "nice" axis maximum (1, 2, 5 × 10ⁿ) at or above a value. */
export function niceMax(value: number): number {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  for (const step of [1, 2, 5, 10]) if (value <= step * power) return step * power;
  return 10 * power;
}
