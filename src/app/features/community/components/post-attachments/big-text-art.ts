/**
 * Drawings for the occasion cards of big text posts (Christmas, Birthday...).
 * Each is a 120 x 40 tile, repeated along the top or bottom edge of the card
 * and built here as a small inline SVG: nothing is downloaded.
 *
 * The drawings stay in their 40 px strips, and the card keeps its text
 * 48 px from the top and bottom (post-big-text.component.ts), so light
 * colours here never sit behind the white text.
 */

const line = (d: string, stroke: string, width = 1.5) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"/>`;
const shape = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}"${more}/>`;
const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

function burst(x: number, y: number, radius: number, stroke: string): string {
  let d = '';
  for (let ray = 0; ray < 10; ray++) {
    const angle = (ray * Math.PI) / 5;
    const at = (part: number) => `${(x + Math.cos(angle) * radius * part).toFixed(1)} ${(y + Math.sin(angle) * radius * part).toFixed(1)}`;
    d += `M${at(0.35)}L${at(1)}`;
  }
  return line(d, stroke);
}

function flower(x: number, y: number, size: number, petals: string, heart: string): string {
  let drawing = '';
  for (let petal = 0; petal < 5; petal++) {
    const angle = (petal * 2 * Math.PI) / 5 - Math.PI / 2;
    drawing += dot(+(x + Math.cos(angle) * size).toFixed(1), +(y + Math.sin(angle) * size).toFixed(1), size * 0.75, petals);
  }
  return drawing + dot(x, y, size * 0.6, heart);
}

const heart = (x: number, y: number, fill: string) =>
  shape(`M${x} ${y}c-2-4-8-3-7 1.500 .5 3 4 5 7 7.500 3-2.500 6.500-4.500 7-7.500 1-4.500-5-5.500-7-1.500z`, fill);

const star = (x: number, y: number, r: number, fill: string) =>
  shape(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`, fill);

const paper = (x: number, y: number, turn: number, fill: string) =>
  `<rect x="${x}" y="${y}" width="7" height="3.500" rx="1" fill="${fill}" transform="rotate(${turn} ${x} ${y})"/>`;

const leaf = (x: number, y: number, turn: number, fill: string) =>
  shape(`M${x} ${y}q5-5 11 0q-6 5-11 0z`, fill, ` transform="rotate(${turn} ${x} ${y})"`);

const tree = (x: number) => shape(`M${x} 12l7 10h-3l5 8h-18l5-8h-3z`, '#14532d');

const bulbs = [
  [12, 12, '#fde047'],
  [30, 15, '#86efac'],
  [48, 12, '#ffffff'],
  [72, 12, '#7dd3fc'],
  [90, 15, '#fde047'],
  [108, 12, '#fda4af'],
] as const;

const flags = [
  [8, 8, '#fde047'],
  [28, 12, '#67e8f9'],
  [48, 13, '#ffffff'],
  [68, 13, '#fdba74'],
  [88, 11, '#86efac'],
  [106, 7, '#f9a8d4'],
] as const;

/** The inside of each tile. A missing edge has no drawing. */
export const BIG_TEXT_ART: Readonly<Record<string, { top?: string; bottom?: string }>> = {
  christmas: {
    top: line('M0 4Q30 16 60 4Q90 16 120 4', '#fecaca') + bulbs.map(([x, y, fill]) => `<ellipse cx="${x}" cy="${y + 3}" rx="3.500" ry="5" fill="${fill}"/>`).join(''),
    bottom: tree(22) + tree(42) + tree(98) + shape('M0 40V31Q30 24 60 31T120 31V40z', '#dbeafe') + dot(62, 14, 1.8, '#ffffff') + dot(76, 22, 1.4, '#ffffff') + dot(6, 16, 1.4, '#ffffff'),
  },
  newyear: {
    top: burst(26, 19, 15, '#fde047') + burst(70, 13, 10, '#f9a8d4') + burst(100, 22, 13, '#7dd3fc'),
    bottom: star(14, 26, 7, '#fde047') + star(44, 18, 4, '#ffffff') + star(66, 29, 6, '#fde047') + star(92, 17, 5, '#f9a8d4') + star(110, 31, 4, '#ffffff') + dot(30, 34, 1.5, '#7dd3fc') + dot(80, 32, 1.5, '#ffffff'),
  },
  birthday: {
    top: line('M0 5Q60 17 120 5', '#ffffff') + flags.map(([x, y, fill]) => shape(`M${x - 6} ${y - 1}h12l-6 13z`, fill)).join(''),
    bottom:
      line('M18 23q3 6 0 17M58 19q-3 8 0 21M98 24q3 6 0 16', '#ffffff', 1) +
      ([[18, 14, '#fde047'], [58, 10, '#67e8f9'], [98, 15, '#fdba74']] as const)
        .map(([x, y, fill]) => `<ellipse cx="${x}" cy="${y}" rx="7.500" ry="9" fill="${fill}"/>` + shape(`M${x - 2} ${y + 11}h4l-2-3z`, fill))
        .join('') +
      dot(38, 30, 2, '#f9a8d4') + dot(78, 32, 2, '#86efac') + dot(116, 34, 2, '#ffffff'),
  },
  congrats: {
    top:
      paper(8, 8, 25, '#fde047') + paper(34, 20, -30, '#f9a8d4') + paper(58, 6, 60, '#86efac') + paper(84, 18, 15, '#ffffff') + paper(106, 8, -50, '#fdba74') +
      dot(22, 26, 2, '#7dd3fc') + dot(48, 12, 2, '#fde047') + dot(74, 28, 2, '#fdba74') + dot(98, 30, 2, '#86efac') +
      line('M64 20q3-4 6 0t6 0', '#f9a8d4'),
    bottom:
      paper(14, 24, -20, '#86efac') + paper(40, 32, 40, '#fde047') + paper(66, 18, -60, '#fdba74') + paper(92, 30, 20, '#f9a8d4') + paper(112, 16, 50, '#ffffff') +
      dot(28, 14, 2, '#ffffff') + dot(54, 24, 2, '#7dd3fc') + dot(82, 12, 2, '#fde047') + dot(4, 34, 2, '#f9a8d4') +
      line('M16 36q3-4 6 0t6 0', '#7dd3fc'),
  },
  wedding: {
    top:
      line('M0 8Q30 18 60 8Q90 18 120 8', '#fbcfe8', 1) +
      leaf(14, 12, 40, '#bbf7d0') + leaf(40, 13, 120, '#bbf7d0') + leaf(74, 12, 40, '#bbf7d0') + leaf(100, 13, 120, '#bbf7d0') +
      flower(30, 14, 4.5, '#ffffff', '#fde68a') + flower(60, 9, 4, '#fbcfe8', '#fde68a') + flower(90, 14, 4.5, '#ffffff', '#fde68a') + flower(0, 9, 4, '#fbcfe8', '#fde68a') + flower(120, 9, 4, '#fbcfe8', '#fde68a'),
    bottom:
      '<g fill="none" stroke="#fde68a" stroke-width="2.500"><circle cx="54" cy="24" r="9"/><circle cx="66" cy="24" r="9"/></g>' +
      heart(20, 22, '#fbcfe8') + heart(100, 22, '#fbcfe8') + dot(36, 32, 1.5, '#ffffff') + dot(84, 32, 1.5, '#ffffff'),
  },
  condolences: {
    bottom:
      line('M0 34H120', '#94a3b8', 1) +
      shape('M55 20h10v14h-10z', '#f1f5f9') + shape('M60 6q5 6 0 11q-5-5 0-11z', '#fde68a') + line('M60 17v3', '#94a3b8', 1) +
      line('M44 34Q36 24 22 22M76 34Q84 24 98 22', '#cbd5e1', 1) +
      leaf(37, 27, 200, '#cbd5e1') + leaf(30, 24, 235, '#cbd5e1') + leaf(83, 27, -20, '#cbd5e1') + leaf(90, 24, -55, '#cbd5e1') +
      flower(20, 21, 3.5, '#f8fafc', '#fde68a') + flower(100, 21, 3.5, '#f8fafc', '#fde68a'),
  },
  thankyou: {
    top: heart(16, 10, '#fecdd3') + heart(60, 16, '#ffffff') + heart(104, 10, '#fecdd3') + dot(38, 12, 2, '#fde047') + dot(82, 12, 2, '#fde047'),
    bottom:
      line('M20 24V40M60 20V40M100 24V40', '#a7f3d0') +
      leaf(20, 36, -35, '#a7f3d0') + leaf(60, 34, -145, '#a7f3d0') + leaf(100, 36, -35, '#a7f3d0') + leaf(60, 36, -35, '#a7f3d0') +
      flower(20, 20, 5, '#fde047', '#b45309') + flower(60, 15, 5.5, '#ffffff', '#fbbf24') + flower(100, 20, 5, '#fecdd3', '#fbbf24') +
      dot(40, 34, 2, '#a7f3d0') + dot(80, 34, 2, '#a7f3d0'),
  },
};

/** The CSS background of a card: its drawings (if any) over its colours. */
export function bigTextBackground(key: string, colours: string): string {
  const art = BIG_TEXT_ART[key];
  const strip = (edge: 'top' | 'bottom') => {
    const tile = art?.[edge];
    if (!tile) return '';
    // No preserved ratio: tiles stretch a little so a whole number fits ("round").
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40" viewBox="0 0 120 40" preserveAspectRatio="none">${tile}</svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}") left ${edge} / 120px 40px round no-repeat, `;
  };
  return strip('top') + strip('bottom') + colours;
}
