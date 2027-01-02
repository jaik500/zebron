import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { HomeDesignKey } from './home-designs';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  r: number;
}

const GRAY = '#b9cbd0';
const WHITE = '#ffffff';
const ACCENT = 'var(--zb-accent, #007979)';

const box = (x: number, y: number, w: number, h: number, fill = GRAY, r = 2): Box => ({ x, y, w, h, fill, r });
const times = (count: number, draw: (i: number) => Box[]): Box[] => Array.from({ length: count }, (_, i) => draw(i)).flat();
const row = (i: number, columns: number) => Math.floor(i / columns);

const DRAWINGS: Record<HomeDesignKey, Box[]> = {
  cards: [
    box(6, 8, 70, 16),
    box(80, 8, 34, 16),
    ...times(6, (i) => [box(6 + (i % 3) * 37, 30 + row(i, 3) * 20, 34, 16), box(9 + (i % 3) * 37, 33 + row(i, 3) * 20, 6, 6, ACCENT)]),
  ],
  list: [box(6, 8, 108, 12), ...times(6, (i) => [box(6, 25 + i * 8, 68, 6), box(8, 26 + i * 8, 4, 4, ACCENT, 1)]), box(79, 25, 35, 20), box(79, 49, 35, 22)],
  icons: [box(6, 8, 108, 12), ...times(10, (i) => [box(8 + (i % 5) * 22, 26 + row(i, 5) * 23, 16, 16, ACCENT, 5)])],
  side: [
    box(6, 8, 30, 63, WHITE),
    ...times(6, (i) => [box(9, 14 + i * 9, 4, 4, ACCENT, 1), box(15, 15 + i * 9, 17, 2)]),
    ...times(6, (i) => [box(41 + (i % 3) * 25, 8 + row(i, 3) * 22, 22, 18)]),
    box(41, 52, 72, 18),
  ],
  banner: [
    box(0, 0, 120, 30, ACCENT, 0),
    box(8, 8, 14, 14, WHITE, 4),
    box(26, 11, 38, 7, WHITE),
    ...times(4, (i) => [box(6 + (i % 2) * 36, 36 + row(i, 2) * 18, 33, 14)]),
    box(79, 36, 35, 32),
  ],
  top: [
    box(0, 0, 120, 13, WHITE, 0),
    ...times(4, (i) => [box(8 + i * 27, 5, 20, 4, i ? '#8fa8af' : ACCENT, 2)]),
    box(6, 16, 76, 36, WHITE, 3),
    ...times(6, (i) => [box(10 + (i % 2) * 36, 21 + row(i, 2) * 10, 5, 5, ACCENT, 1), box(18 + (i % 2) * 36, 22 + row(i, 2) * 10, 22, 3)]),
    box(6, 57, 108, 14),
  ],
};

/** A small drawing of a home page design, for the choice in Appearance. */
@Component({
  selector: 'app-home-design-drawing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 120 77" class="block h-auto w-full rounded-md bg-slate-100" aria-hidden="true">
      @for (shape of shapes(); track $index) {
        <rect [attr.x]="shape.x" [attr.y]="shape.y" [attr.width]="shape.w" [attr.height]="shape.h" [attr.rx]="shape.r" [style.fill]="shape.fill" />
      }
    </svg>
  `,
})
export class HomeDesignDrawingComponent {
  readonly design = input.required<HomeDesignKey>();
  protected readonly shapes = computed(() => DRAWINGS[this.design()]);
}
