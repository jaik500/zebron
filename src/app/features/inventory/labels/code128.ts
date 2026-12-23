/**
 * Code 128 (ISO/IEC 15417), sets B and C: the bars of a tag's barcode.
 * Written here because it is small (no library to load); the images are
 * read back with a barcode reader in tests/unit/inventory-labels.test.ts.
 */

/** Widths of the bars and spaces of each symbol, 0 to 106 (106: stop). */
const PATTERNS = (
  '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 ' +
  '223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 ' +
  '112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 ' +
  '311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 ' +
  '122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 ' +
  '214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'
).split(' ');

const START_B = 104;
const START_C = 105;
const CODE_B = 100;
const CODE_C = 99;
const STOP = 106;

/** The symbols of a text (ASCII 32 to 126), using set C for runs of digits. */
export function code128Symbols(text: string): number[] {
  if (!text || /[^\x20-\x7e]/.test(text)) throw new Error('Code 128 B holds letters, digits and signs without accents.');
  const symbols: number[] = [];
  let set: 'B' | 'C' | null = null;
  let index = 0;
  while (index < text.length) {
    const digits = /^\d*/.exec(text.slice(index))![0].length;
    const enough = index === 0 || index + digits === text.length ? 4 : 6;
    // Set C holds pairs: with an odd run, the first digit stays in set B.
    if (set !== 'C' && digits >= enough && digits % 2 === 0) {
      symbols.push(set === null ? START_C : CODE_C);
      set = 'C';
    }
    if (set === 'C' && digits >= 2) {
      symbols.push(Number(text.slice(index, index + 2)));
      index += 2;
      continue;
    }
    if (set !== 'B') {
      symbols.push(set === null ? START_B : CODE_B);
      set = 'B';
    }
    symbols.push(text.charCodeAt(index) - 32);
    index++;
  }
  const check = symbols.reduce((sum, symbol, position) => sum + symbol * Math.max(1, position), 0) % 103;
  return [...symbols, check, STOP];
}

export interface Bars {
  /** The whole width in modules, without the quiet zones. */
  width: number;
  /** Black bars: where they start and how wide they are, in modules. */
  bars: { x: number; width: number }[];
}

export function code128(text: string): Bars {
  const bars: Bars['bars'] = [];
  let x = 0;
  for (const symbol of code128Symbols(text)) {
    [...PATTERNS[symbol]].forEach((digit, position) => {
      const width = Number(digit);
      if (position % 2 === 0) bars.push({ x, width });
      x += width;
    });
  }
  return { width: x, bars };
}

/** Empty modules needed on each side of the bars. */
export const QUIET_MODULES = 10;
