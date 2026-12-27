import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { KidsLanguage, recordScore, starsFor } from './kids-games';
import { fill, kidsText } from './kids-games.i18n';
import { deviceStorage } from './kids-home.component';
import { MAP_HEIGHT, MAP_REGIONS } from './cameroon-map';
import {
  CAMEROON_MAP,
  PICTURE_HEIGHT,
  PICTURE_WIDTH,
  PUZZLE_CATEGORIES,
  PUZZLE_LEVELS,
  PUZZLE_PICTURES,
  PuzzleLevel,
  PuzzlePicture,
  PuzzlePiece,
  TRAY_GAP,
  isNear,
  looseScale,
  makeMapPieces,
  makePieces,
  nextPicture,
  pictureName,
  regionName,
  dealTray,
  refillTray,
  spotCenter,
} from './puzzle';

/** A finger that moves less than this (in pixels) taps; more, and it drags. */
const DRAG_START = 6;

/** A loose piece and the middle of its spot, in picture units. */
interface LoosePiece {
  piece: PuzzlePiece;
  x: number;
  y: number;
  scale: number;
}

interface Drag {
  id: number;
  pointer: number;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  moving: boolean;
}

/**
 * The jigsaw puzzle: choose a number of pieces and a picture, then drag each
 * piece to its place, or tap the piece and then its place (also with the
 * keyboard). No timer, no way to lose, nothing sent: only the stars are kept,
 * on this device. Shown by KidsGameComponent at /kids/puzzle and
 * /cm/jeux/puzzle. Rules and shapes: puzzle.ts.
 */
@Component({
  selector: 'app-kids-puzzle',
  imports: [RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!pieces().length) {
      <!-- ======================= CHOOSE ======================= -->
      <fieldset class="mt-4">
        <legend class="text-lg font-black text-navy">{{ t().howMany }}</legend>
        <div class="mt-2 grid grid-cols-4 gap-2 sm:max-w-lg sm:gap-3">
          @for (l of levels; track l.pieces) {
            <button
              type="button"
              (click)="level.set(l)"
              [attr.aria-pressed]="level() === l"
              [attr.aria-label]="levelLabel(l)"
              class="flex min-h-16 flex-col items-center justify-center rounded-2xl border-2 px-1 transition"
              [class]="level() === l ? 'border-brand bg-brand text-white' : 'border-slate-300 bg-white text-navy hover:border-brand'"
              data-testid="puzzle-level"
            >
              <span class="text-2xl font-black leading-none">{{ l.pieces }}</span>
              <span class="mt-1 text-sm font-bold leading-tight">{{ t().levels[l.name] }}</span>
            </button>
          }
        </div>
        <p class="mt-2 text-sm font-bold text-slate-700">{{ kids().ages[level().ages] }}</p>
      </fieldset>
      <h2 class="mt-4 text-lg font-black text-navy">{{ t().choosePicture }}</h2>
      <div class="grid grid-cols-1 gap-x-6 pb-8 md:grid-cols-3">
        @for (group of groups; track group.category) {
          <section>
            <h3 class="mt-3 text-base font-bold text-brand">{{ t().categories[group.category] }}</h3>
            <div class="mt-1.5 grid grid-cols-2 gap-3">
              @for (p of group.pictures; track p.key) {
                <button
                  type="button"
                  (click)="start(p)"
                  class="flex flex-col overflow-hidden rounded-2xl border-2 border-slate-200 bg-white text-center shadow-sm transition hover:border-brand focus-visible:border-brand"
                  data-testid="puzzle-picture"
                >
                  <img [src]="p.image" alt="" width="400" height="300" class="aspect-[4/3] h-auto w-full" />
                  <span class="flex min-h-11 grow items-center justify-center px-2 py-1 text-base font-black leading-tight text-navy">{{ name(p) }}</span>
                </button>
              }
              @if (group.category === 'cameroon') {
                <button
                  type="button"
                  (click)="startMap()"
                  class="col-span-2 flex items-center gap-3 overflow-hidden rounded-2xl border-2 border-slate-200 bg-white p-2 text-left shadow-sm transition hover:border-brand focus-visible:border-brand"
                  data-testid="puzzle-map"
                >
                  <svg class="h-24 w-20 shrink-0" [attr.viewBox]="'112 0 288 ' + mapHeight" aria-hidden="true">
                    @for (region of regions; track region.fr) {
                      <path [attr.d]="'M' + region.points + 'Z'" [attr.fill]="region.color" stroke="#fff" stroke-width="2" />
                    }
                  </svg>
                  <span class="min-w-0">
                    <span class="block text-base font-black leading-tight text-navy">{{ mapName() }}</span>
                    <span class="mt-1 block text-sm leading-snug text-slate-700">{{ t().mapText }}</span>
                  </span>
                </button>
              }
            </div>
          </section>
        }
      </div>
    } @else {
      <!-- ======================= PLAY ======================= -->
      <div class="flex min-h-16 items-center justify-between gap-2">
        <p class="min-w-0 text-sm font-bold leading-snug text-slate-700 sm:text-base" role="status" data-testid="puzzle-message">{{ message() }}</p>
        @if (!finished()) {
          <button
            type="button"
            (click)="hint.set(!hint())"
            [attr.aria-pressed]="hint()"
            class="inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-full border-2 border-brand px-3 text-sm font-bold text-brand transition hover:bg-brand-soft"
            data-testid="puzzle-hint"
          >
            <mat-icon aria-hidden="true">{{ hint() ? 'visibility_off' : 'visibility' }}</mat-icon>
            {{ hint() ? (map() ? t().hideNames : t().hidePicture) : map() ? t().showNames : t().showPicture }}
          </button>
        }
      </div>

      <div #table class="relative mx-auto mt-1 w-full select-none" [style.aspect-ratio]="tableWidth() + ' / ' + tableHeight()" [style.max-width]="tableMax()" data-testid="puzzle-table">
        <!-- The picture's place -->
        <div
          class="absolute left-0 top-0 rounded-lg bg-white shadow-[0_0_0_3px_#0f766e]"
          [style.width.%]="percentX(W)"
          [style.height.%]="percentY(boardHeight())"
          data-testid="puzzle-board"
        >
          <svg class="absolute inset-0 h-full w-full overflow-visible" [attr.viewBox]="'0 0 ' + W + ' ' + boardHeight()" [attr.role]="finished() ? 'img' : null" [attr.aria-label]="finished() ? pictureTitle() : null" [attr.aria-hidden]="finished() ? null : true">
            <defs>
              @for (piece of pieces(); track piece.id) {
                <clipPath [attr.id]="clip(piece)"><path [attr.d]="piece.path" /></clipPath>
              }
            </defs>
            @if (map()) {
              @for (piece of pieces(); track piece.id) {
                <path [attr.d]="piece.path" [attr.fill]="placed().has(piece.id) ? piece.region!.color : '#f1f5f9'" [attr.stroke]="placed().has(piece.id) ? '#ffffff' : '#64748b'" stroke-width="1.2" stroke-linejoin="round" />
              }
              @if (hint() || finished()) {
                @for (piece of pieces(); track piece.id) {
                  <text [attr.y]="piece.region!.nameY - (nameLines(piece).length - 1) * 6 + 4" text-anchor="middle" font-size="12" font-weight="800" [attr.fill]="placed().has(piece.id) ? '#ffffff' : '#0f172a'" [attr.stroke]="placed().has(piece.id) ? '#0f172a' : '#ffffff'" stroke-width="2.5" stroke-linejoin="round" paint-order="stroke">
                    @for (line of nameLines(piece); track line; let first = $first) {
                      <tspan [attr.x]="piece.region!.nameX" [attr.dy]="first ? 0 : 12">{{ line }}</tspan>
                    }
                  </text>
                }
              }
            } @else if (finished()) {
              <image [attr.href]="picture()!.image" [attr.width]="W" [attr.height]="H" />
            } @else {
              @if (hint()) {
                <image [attr.href]="picture()!.image" [attr.width]="W" [attr.height]="H" opacity="0.4" />
              }
              @for (piece of pieces(); track piece.id) {
                @if (placed().has(piece.id)) {
                  <image [attr.href]="picture()!.image" [attr.width]="W" [attr.height]="H" [attr.clip-path]="'url(#' + clip(piece) + ')'" />
                }
                <path [attr.d]="piece.path" fill="none" stroke="#94a3b8" stroke-width="0.8" />
              }
            }
          </svg>
        </div>

        @if (!finished()) {
          <!-- Places to tap once a piece is chosen: the shape of each empty place -->
          @if (selected() !== null) {
            <svg class="absolute left-0 top-0 overflow-visible" [style.width.%]="percentX(W)" [style.height.%]="percentY(boardHeight())" [attr.viewBox]="'0 0 ' + W + ' ' + boardHeight()">
              @for (piece of pieces(); track piece.id) {
                @if (!placed().has(piece.id)) {
                  <path
                    role="button"
                    tabindex="0"
                    class="puzzle-place"
                    [attr.d]="piece.path"
                    [attr.aria-label]="placeLabel(piece)"
                    (click)="tapPlace(piece)"
                    (keydown.enter)="tapPlace(piece)"
                    (keydown.space)="$event.preventDefault(); tapPlace(piece)"
                    data-testid="puzzle-place"
                  />
                }
              }
            </svg>
          }
          <!-- The loose pieces -->
          @for (item of tray(); track item.piece.id) {
            @let piece = item.piece;
            <button
              type="button"
              (pointerdown)="press($event, piece)"
              (pointermove)="move($event)"
              (pointerup)="release($event, item)"
              (pointercancel)="drag.set(null)"
              (click)="tapPiece(piece)"
              [attr.aria-pressed]="selected() === piece.id"
              [attr.aria-label]="pieceLabel(piece)"
              class="puzzle-piece absolute cursor-grab touch-none rounded-lg"
              [class.is-moving]="isMoving(piece)"
              [style.left.%]="percentX(item.x - (piece.width * item.scale) / 2)"
              [style.top.%]="percentY(item.y - (piece.height * item.scale) / 2)"
              [style.width.%]="percentX(piece.width * item.scale)"
              [style.height.%]="percentY(piece.height * item.scale)"
              [style.transform]="transform(item)"
              [attr.data-piece]="piece.id"
              data-testid="puzzle-piece"
            >
              <svg class="pointer-events-none absolute inset-0 h-full w-full overflow-visible" [attr.viewBox]="piece.x + ' ' + piece.y + ' ' + piece.width + ' ' + piece.height" aria-hidden="true">
                @if (!map()) {
                  <image [attr.href]="picture()!.image" [attr.width]="W" [attr.height]="H" [attr.clip-path]="'url(#' + clip(piece) + ')'" />
                }
                <path [attr.d]="piece.path" [attr.fill]="piece.region?.color ?? 'none'" [attr.stroke]="selected() === piece.id ? '#b91c1c' : '#1e293b'" [attr.stroke-width]="(selected() === piece.id ? 4 : 1.2) / item.scale" stroke-linejoin="round" />
              </svg>
              @if (piece.region) {
                <span class="pointer-events-none absolute left-1/2 top-full -translate-x-1/2 whitespace-nowrap pt-1 !text-xs font-bold text-navy" [class.hidden]="isMoving(piece)" aria-hidden="true">{{ regionOf(piece) }}</span>
              }
            </button>
          }
        }
      </div>

      @if (finished()) {
        <section class="mx-auto mt-4 max-w-xl rounded-3xl border-2 border-slate-200 bg-white p-5 text-center shadow-sm" data-testid="puzzle-done">
          <h2 class="text-2xl font-black text-navy"><span aria-hidden="true">🎉</span> {{ kids().doneTitle }}</h2>
          <p class="mt-1 text-lg text-slate-700">{{ doneText() }}</p>
          <p class="mt-3 flex justify-center" role="img" [attr.aria-label]="starsLabel()">
            @for (i of [0, 1, 2]; track i) {
              <mat-icon aria-hidden="true" class="!h-10 !w-10 !text-[40px]" [class]="i < stars() ? '!text-amber-500' : '!text-slate-300'">{{ i < stars() ? 'star' : 'star_border' }}</mat-icon>
            }
          </p>
          <div class="mt-4 flex flex-wrap justify-center gap-3">
            <button #nextButton type="button" (click)="next()" class="inline-flex min-h-14 items-center gap-2 rounded-full bg-brand px-6 text-lg font-bold text-white transition hover:bg-navy" data-testid="puzzle-next">
              {{ t().nextPicture }}
              <mat-icon aria-hidden="true">arrow_forward</mat-icon>
            </button>
            <a [routerLink]="homePath()" class="inline-flex min-h-14 items-center gap-2 rounded-full border-2 border-brand px-6 text-lg font-bold text-brand transition hover:bg-brand-soft">
              <mat-icon aria-hidden="true">apps</mat-icon>
              {{ kids().otherGames }}
            </a>
          </div>
        </section>
      }
      @if (map()) {
        <p class="mt-4 text-center text-xs text-slate-600">{{ t().mapCredit }}</p>
      }
      <div class="flex justify-center pb-8 pt-4">
        <button type="button" (click)="choose()" class="inline-flex min-h-14 items-center gap-2 rounded-full px-5 text-base font-bold text-brand hover:bg-white hover:underline" data-testid="puzzle-choose">
          <mat-icon aria-hidden="true">grid_view</mat-icon>
          {{ t().otherPictures }}
        </button>
      </div>
    }
  `,
  styles: `
    .puzzle-piece {
      -webkit-touch-callout: none;
    }
    .puzzle-place {
      fill: transparent;
      cursor: pointer;
      outline: none;
    }
    .puzzle-place:hover {
      fill: rgb(15 118 110 / 12%);
    }
    .puzzle-place:focus-visible {
      fill: rgb(15 118 110 / 25%);
      stroke: #0f766e;
      stroke-width: 3;
    }
    /* A little more room for a small finger than the piece itself. */
    .puzzle-piece::before {
      content: '';
      position: absolute;
      inset: -10px -4px;
    }
    .puzzle-piece.is-moving {
      z-index: 10;
      cursor: grabbing;
      will-change: transform;
    }
    @media (prefers-reduced-motion: no-preference) {
      .puzzle-piece:not(.is-moving) {
        transition: transform 180ms ease-out;
      }
    }
  `,
})
export class KidsPuzzleComponent {
  readonly language = input.required<KidsLanguage>();
  readonly homePath = input.required<string>();
  /** True while a puzzle is open: the page then leaves the whole phone screen to it. */
  readonly playing = output<boolean>();

  private readonly injector = inject(Injector);
  private readonly table = viewChild<ElementRef<HTMLElement>>('table');
  private readonly nextButton = viewChild<ElementRef<HTMLButtonElement>>('nextButton');

  protected readonly W = PICTURE_WIDTH;
  protected readonly H = PICTURE_HEIGHT;
  protected readonly regions = MAP_REGIONS;
  protected readonly mapHeight = MAP_HEIGHT;
  protected readonly levels = PUZZLE_LEVELS;
  protected readonly groups = PUZZLE_CATEGORIES.map((category) => ({ category, pictures: PUZZLE_PICTURES.filter((p) => p.category === category) }));
  protected readonly kids = computed(() => kidsText(this.language()));
  protected readonly t = computed(() => this.kids().puzzle);

  protected readonly level = signal<PuzzleLevel>(PUZZLE_LEVELS[0]);
  protected readonly picture = signal<PuzzlePicture | null>(null);
  /** The map of Cameroon is open, not a picture. */
  protected readonly map = signal(false);
  protected readonly boardHeight = computed(() => (this.map() ? MAP_HEIGHT : PICTURE_HEIGHT));
  protected readonly mapName = computed(() => (this.language() === 'fr' ? CAMEROON_MAP.fr : CAMEROON_MAP.en));
  protected readonly pieces = signal<PuzzlePiece[]>([]);
  /** The region put in its place last: its capital is told. */
  private readonly lastRegion = signal<PuzzlePiece | null>(null);
  protected readonly placed = signal<ReadonlySet<number>>(new Set());
  protected readonly selected = signal<number | null>(null);
  protected readonly hint = signal(false);
  protected readonly drag = signal<Drag | null>(null);
  /** What happened last: read out and shown above the puzzle. */
  private readonly said = signal<'how' | 'pick' | 'right' | 'notHere'>('how');
  /** On a wide screen, or a phone held sideways, the loose pieces lie beside the picture, not under it. */
  private readonly wide = signal(false);
  /** A drag ends with a click on the piece: it is not a tap. */
  private skipClick = false;

  private readonly spots = signal<(number | null)[]>([]);
  protected readonly shape = computed(() => {
    const level = this.map() ? CAMEROON_MAP : this.level();
    return this.wide() ? level.wideTray : level.phoneTray;
  });
  protected readonly tray = computed(() =>
    this.spots().flatMap((id, spot): LoosePiece[] => {
      if (id === null) return [];
      const { x, y } = spotCenter(spot, this.shape());
      const piece = this.pieces()[id];
      // Under a region there is its name.
      return [{ piece, x: this.trayLeft() + x, y: this.trayTop() + y - (piece.region ? 8 : 0), scale: looseScale(piece, this.shape()) }];
    }),
  );
  protected readonly finished = computed(() => this.pieces().length > 0 && this.placed().size === this.pieces().length);
  private readonly score = computed(() => (this.map() ? CAMEROON_MAP.score : this.level().score));
  protected readonly stars = computed(() => starsFor(this.score()));
  protected readonly starsLabel = computed(() => fill(this.kids().starsLabel, { n: this.stars() }));
  protected readonly pictureTitle = computed(() => (this.map() ? this.mapName() : this.picture() ? this.name(this.picture()!) : ''));
  protected readonly doneText = computed(() => fill(this.t().done, { name: this.pictureTitle(), n: this.pieces().length }));
  protected readonly message = computed(() => {
    const left = fill(this.t().left, { n: this.pieces().length - this.placed().size });
    if (this.finished()) return this.pictureTitle();
    const region = this.lastRegion()?.region;
    if (this.said() === 'right' && region) return fill(this.t().rightRegion, { name: regionName(region, this.language()), capital: region.capital });
    return this.said() === 'how' || this.said() === 'pick' ? this.t()[this.said()] : `${this.t()[this.said()]} ${left}`;
  });

  protected readonly trayLeft = computed(() => (this.wide() ? PICTURE_WIDTH + TRAY_GAP * 2 : 0));
  protected readonly trayTop = computed(() => (this.wide() ? 0 : this.boardHeight() + TRAY_GAP));
  protected readonly tableWidth = computed(() => (this.finished() ? PICTURE_WIDTH : this.trayLeft() + PICTURE_WIDTH));
  protected readonly tableHeight = computed(() =>
    this.finished() ? this.boardHeight() : Math.max(this.boardHeight(), this.trayTop() + this.shape().rows * this.shape().rowHeight),
  );

  /** Beside each other, the picture and the pieces also fit the height of the screen. */
  protected readonly tableMax = computed(() => {
    if (this.finished()) return '36rem';
    return this.wide() ? `max(34rem, calc((100dvh - 15.5rem) * ${this.tableWidth() / this.tableHeight()}))` : null;
  });

  constructor() {
    // A finger that moves a piece is not swiping the page: without this, Chrome
    // takes the end of a drag for a swipe and ignores the next tap.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    host.addEventListener?.('touchmove', (event) => this.drag() && event.cancelable && event.preventDefault(), { passive: false });

    if (typeof matchMedia === 'undefined') return;
    const query = matchMedia('(min-width: 768px), (orientation: landscape) and (min-width: 560px)');
    const update = () => {
      this.drag.set(null);
      this.wide.set(query.matches);
      this.deal();
    };
    update();
    query.addEventListener('change', update);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', update));
  }

  protected name(picture: PuzzlePicture): string {
    return pictureName(picture, this.language());
  }

  protected levelLabel(level: PuzzleLevel): string {
    return `${this.t().levels[level.name]}: ${fill(this.t().pieces, { n: level.pieces })}, ${this.kids().ages[level.ages]}`;
  }

  protected pieceLabel(piece: PuzzlePiece): string {
    return piece.region ? this.regionOf(piece) : fill(this.t().piece, { n: piece.id + 1 });
  }

  protected regionOf(piece: PuzzlePiece): string {
    return piece.region ? regionName(piece.region, this.language()) : '';
  }

  /** A name in two parts is written on two lines. */
  protected nameLines(piece: PuzzlePiece): string[] {
    return this.regionOf(piece).replace('-', '- ').split(' ');
  }

  protected placeLabel(piece: PuzzlePiece): string {
    if (piece.region) return fill(this.t().mapPlace, { n: piece.order + 1 });
    return fill(this.t().place, { row: piece.row + 1, col: piece.col + 1 });
  }

  protected clip(piece: PuzzlePiece): string {
    return `puzzle-clip-${piece.id}`;
  }

  protected percentX(units: number): number {
    return (units / this.tableWidth()) * 100;
  }

  protected percentY(units: number): number {
    return (units / this.tableHeight()) * 100;
  }

  protected start(picture: PuzzlePicture): void {
    this.picture.set(picture);
    this.map.set(false);
    this.open(makePieces(this.level()));
  }

  protected startMap(): void {
    this.picture.set(null);
    this.map.set(true);
    this.open(makeMapPieces());
  }

  private open(pieces: PuzzlePiece[]): void {
    this.pieces.set(pieces);
    this.placed.set(new Set());
    this.deal();
    this.playing.emit(true);
    this.selected.set(null);
    this.drag.set(null);
    this.hint.set(false);
    this.said.set('how');
    scrollTo({ top: 0 });
  }

  /** Lays out the loose pieces. */
  private deal(): void {
    this.spots.set(dealTray(this.pieces(), this.placed(), this.shape()));
  }

  protected next(): void {
    const picture = this.picture();
    this.start(picture ? nextPicture(picture) : PUZZLE_PICTURES[0]);
  }

  protected choose(): void {
    this.picture.set(null);
    this.pieces.set([]);
    this.spots.set([]);
    this.playing.emit(false);
    scrollTo({ top: 0 });
  }

  // ------------------------------------------------------------------ dragging

  protected press(event: PointerEvent, piece: PuzzlePiece): void {
    if (this.drag() || (event.pointerType === 'mouse' && event.button !== 0)) return;
    this.skipClick = false;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.drag.set({ id: piece.id, pointer: event.pointerId, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0, moving: false });
  }

  protected move(event: PointerEvent): void {
    const drag = this.drag();
    if (!drag || drag.pointer !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moving && Math.hypot(dx, dy) < DRAG_START) return;
    this.drag.set({ ...drag, dx, dy, moving: true });
  }

  protected release(event: PointerEvent, { piece, x, y }: LoosePiece): void {
    const drag = this.drag();
    if (!drag || drag.pointer !== event.pointerId) return;
    this.drag.set(null);
    if (!drag.moving) return;
    this.skipClick = true;
    const width = this.table()?.nativeElement.clientWidth;
    if (!width) return;
    const unit = this.tableWidth() / width;
    const toX = x + (event.clientX - drag.startX) * unit;
    const toY = y + (event.clientY - drag.startY) * unit;
    if (isNear(piece, toX, toY)) this.put(piece, false);
    else if (toX < PICTURE_WIDTH && toY < this.boardHeight()) this.said.set('notHere');
  }

  protected isMoving(piece: PuzzlePiece): boolean {
    const drag = this.drag();
    return drag?.id === piece.id && drag.moving;
  }

  /** While it moves, a piece is as large as its place in the picture. */
  protected transform({ piece, scale }: LoosePiece): string | null {
    const drag = this.drag();
    if (drag?.id !== piece.id || !drag.moving) return null;
    return `translate(${drag.dx}px, ${drag.dy}px) scale(${1 / scale})`;
  }

  // ------------------------------------------------- tapping and the keyboard

  protected tapPiece(piece: PuzzlePiece): void {
    if (this.skipClick) {
      this.skipClick = false;
      return;
    }
    const again = this.selected() === piece.id;
    this.selected.set(again ? null : piece.id);
    this.said.set(again ? 'how' : 'pick');
  }

  protected tapPlace(place: PuzzlePiece): void {
    if (this.selected() === place.id) this.put(place, true);
    else this.said.set('notHere');
  }

  private put(piece: PuzzlePiece, tapped: boolean): void {
    this.placed.update((ids) => new Set(ids).add(piece.id));
    this.spots.update((spots) => refillTray(spots, this.pieces(), this.placed()));
    if (tapped || this.selected() === piece.id) this.selected.set(null);
    this.said.set('right');
    this.lastRegion.set(piece);
    if (this.finished()) {
      recordScore(deviceStorage(), 'puzzle', this.score());
      scrollTo({ top: 0 });
    } else if (!tapped) return;
    // The button that was pressed is gone: keyboard users go on from the next piece.
    afterNextRender(
      () => {
        const target = this.nextButton()?.nativeElement ?? this.table()?.nativeElement.querySelector<HTMLElement>('[data-piece]');
        target?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }
}
