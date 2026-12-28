import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CommunityPostImageService } from './community-post-image.service';
import {
  CROP_RATIOS,
  CropHandle,
  CropShape,
  LEVEL_LIMIT,
  PhotoEdits,
  Size,
  flip,
  isUnedited,
  levels,
  maxZoom,
  moveCrop,
  noEdits,
  resizeCrop,
  resultSize,
  rotateRight,
  sourceBox,
  viewSize,
  withShape,
  zoomOf,
  zoomTo,
} from './photo-edit';

export interface PhotoEditorData {
  /** The original file. */
  file: File;
  /** The edits made so far, to go on from. */
  edits: PhotoEdits;
  /** The photo's size without edits: the result is never larger. */
  maxBytes: number;
  /** At most this many pixels a side; the size of post photos when left out. */
  maxSide?: number;
  /** For an item in Market: see PhotoEditorListing. */
  listing?: PhotoEditorListing;
}

/**
 * Market shows photos as squares, so the result is always one: a square crop
 * with zoom, or the whole photo on white. Shows how the item will look in the
 * list; no flip (words would read backwards), brightness or contrast.
 */
export interface PhotoEditorListing {
  title: string;
  price: string;
  /** Just picked, one after the other: Skip instead of Cancel. */
  turn?: { n: number; total: number };
}

/** Skip all: leave this photo and the ones after it as they are. */
export type PhotoEditorAnswer = PhotoEditorResult | 'skip-all';

export interface PhotoEditorResult {
  edits: PhotoEdits;
  blob: Blob;
  width: number;
  height: number;
  previewUrl: string;
}

/** An arrow key moves the crop by this part of the photo; with Shift, five times as far. */
const KEY_STEP = 0.01;

/** A Market photo with fewer pixels a side than this gets a warning. */
const SMALL_LISTING_SIDE = 400;
/** The preview of the list is drawn with this many pixels a side. */
const PREVIEW_SIDE = 240;

const KEY_DIRECTIONS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/**
 * A small photo editor for a photo being added to a post: crop, rotate,
 * flip, brightness and contrast; for an item in Market (`listing`), a square
 * crop with zoom or the whole photo. Closes with a PhotoEditorResult, or
 * nothing when cancelled. Loaded only when someone edits a photo.
 */
@Component({
  selector: 'app-photo-editor-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, TranslatePipe],
  host: { '(keydown.escape)': 'cancel()' },
  template: `
    <h2 mat-dialog-title class="!flex items-center gap-2">
      <mat-icon class="text-brand" aria-hidden="true">crop_rotate</mat-icon>
      {{ (listing ? 'Adjust photo' : 'Edit photo') | t }}
      @if (listing?.turn; as turn) {
        @if (turn.total > 1) {
          <span class="ml-auto text-sm font-normal text-slate-500" data-testid="photo-turn">{{ 'Photo {n} of {total}' | t: { n: turn.n, total: turn.total } }}</span>
        }
      }
    </h2>

    <mat-dialog-content class="!max-h-[calc(100dvh-9.5rem)] !px-3 !pt-3 sm:!px-6">
      @if (error(); as message) {
        <p class="mb-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{{ message | t }}</p>
      }

      @if (picture()) {
        <p id="photo-editor-help" class="mb-2 text-xs text-slate-500">
          @if (edits().shape === 'whole') {
            {{ 'The whole photo shows on a white square. Drag the sides only to trim the edges.' | t }}
          } @else {
            {{ 'Drag the corners to crop and the frame to move it, or use the arrow keys.' | t }}
          }
        </p>

        <!-- The padding leaves room for the corner handles. -->
        <div class="flex justify-center rounded-lg bg-slate-100 p-5">
          <div
            #stage
            class="relative select-none"
            role="application"
            [attr.aria-label]="'Crop' | t"
            aria-describedby="photo-editor-help"
            [style.aspect-ratio]="view().width + ' / ' + view().height"
            [style.width]="stageWidth()"
          >
            <canvas #canvas class="block h-full w-full" aria-hidden="true" [style.filter]="filter()"></canvas>

            <!-- Darkens what the crop leaves out. -->
            <div class="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
              <div
                class="photo-editor-shade absolute"
                [style.left.%]="edits().crop.x * 100"
                [style.top.%]="edits().crop.y * 100"
                [style.width.%]="edits().crop.width * 100"
                [style.height.%]="edits().crop.height * 100"
              ></div>
            </div>

            <div
              class="absolute"
              [style.left.%]="edits().crop.x * 100"
              [style.top.%]="edits().crop.y * 100"
              [style.width.%]="edits().crop.width * 100"
              [style.height.%]="edits().crop.height * 100"
            >
              <button
                type="button"
                class="photo-editor-frame absolute inset-0 h-full w-full cursor-move touch-none border-2 border-always-white"
                [attr.aria-label]="'Move the crop' | t"
                [disabled]="saving()"
                (pointerdown)="startDrag($event, null)"
                (pointermove)="drag($event)"
                (pointerup)="endDrag()"
                (pointercancel)="endDrag()"
                (keydown)="onKey($event, null)"
                data-testid="crop-frame"
              ></button>

              @for (handle of handles(); track handle.key) {
                <button
                  type="button"
                  class="photo-editor-handle absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center rounded-full"
                  [style.left.%]="handle.left"
                  [style.top.%]="handle.top"
                  [style.cursor]="handle.cursor"
                  [attr.aria-label]="handle.label | t"
                  [attr.tabindex]="handle.corner ? null : -1"
                  [attr.aria-hidden]="handle.corner ? null : 'true'"
                  [disabled]="saving()"
                  (pointerdown)="startDrag($event, handle.key)"
                  (pointermove)="drag($event)"
                  (pointerup)="endDrag()"
                  (pointercancel)="endDrag()"
                  (keydown)="onKey($event, handle.key)"
                  [attr.data-testid]="'crop-' + handle.key"
                >
                  <span
                    class="photo-editor-dot block rounded-full bg-always-white"
                    [class]="handle.corner ? 'h-4 w-4' : 'h-2.5 w-2.5'"
                  ></span>
                </button>
              }
            </div>
          </div>
        </div>
        <p class="sr-only" role="status">{{ announcement().text | t: announcement().values }}</p>

        <div [class]="listing ? 'mt-3 flex items-start gap-3' : 'mt-3'">
        @if (listing) {
          <figure class="w-24 shrink-0 sm:w-36" data-testid="listing-preview">
            <figcaption class="mb-1 text-xs text-slate-500">{{ 'In the list' | t }}</figcaption>
            <canvas #preview class="block aspect-square w-full rounded-xl border border-brand-line-soft bg-brand-soft" aria-hidden="true"></canvas>
            @if (listing.price) { <span class="mt-1 block truncate text-sm font-bold text-navy">{{ listing.price }}</span> }
            @if (listing.title) { <span class="mt-0.5 block truncate text-xs text-navy">{{ listing.title }}</span> }
          </figure>
        }
        <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-1.5" role="group" [attr.aria-label]="'Crop shape' | t">
          @for (shape of shapes; track shape.key) {
            <button
              type="button"
              class="min-h-9 rounded-full border px-3 text-sm font-semibold"
              [class]="edits().shape === shape.key
                ? 'border-brand bg-brand-soft text-brand'
                : 'border-slate-300 text-slate-700 hover:bg-slate-50'"
              [attr.aria-pressed]="edits().shape === shape.key"
              [disabled]="saving()"
              (click)="chooseShape(shape.key)"
            >{{ shape.label | t }}</button>
          }
        </div>

        @if (closestZoom() > 1.05) {
          <label class="mt-1 flex min-h-11 min-w-0 items-center gap-3 text-sm text-slate-700">
            <span class="shrink-0">{{ 'Zoom' | t }}</span>
            <input
              type="range"
              class="h-8 min-w-0 flex-1 accent-brand"
              min="1"
              [max]="closestZoom()"
              step="0.05"
              [value]="zoom()"
              [disabled]="saving()"
              (input)="setZoom($any($event.target).valueAsNumber)"
              data-testid="crop-zoom"
            />
          </label>
        }

        <div class="mt-2 flex flex-wrap items-center gap-1.5" [class.max-sm:gap-0]="listing">
          <button type="button" [class]="toolClass" [disabled]="saving()" (click)="rotate()">
            <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">rotate_right</mat-icon>
            {{ 'Rotate' | t }}
          </button>
          @if (!listing) {
            <button type="button" [class]="toolClass" [disabled]="saving()" (click)="mirror()">
              <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">flip</mat-icon>
              {{ 'Flip' | t }}
            </button>
          }
          <button type="button" [class]="toolClass" [disabled]="saving() || unedited()" (click)="reset()">
            <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">restart_alt</mat-icon>
            {{ 'Reset' | t }}
          </button>
        </div>

        @if (tooSmall()) {
          <p class="mt-1 text-xs text-amber-800" role="status">{{ 'This part of the photo is small and may look blurry.' | t }}</p>
        }
        </div>
        </div>

        @if (!listing) {
        <div class="mt-2 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
          @for (level of levelSliders; track level.key) {
            <label class="flex min-h-10 min-w-0 items-center gap-3 text-sm text-slate-700">
              <span class="w-20 shrink-0">{{ level.label | t }}</span>
              <input
                type="range"
                class="h-8 min-w-0 flex-1 accent-brand"
                [min]="-levelLimit"
                [max]="levelLimit"
                step="1"
                [value]="edits()[level.key]"
                [disabled]="saving()"
                (input)="setLevel(level.key, $any($event.target).valueAsNumber)"
              />
              <span class="w-8 shrink-0 text-right tabular-nums text-slate-500" aria-hidden="true">{{ edits()[level.key] }}</span>
            </label>
          }
        </div>
        }
      } @else if (!error()) {
        <p class="flex items-center justify-center gap-2 py-16 text-sm text-slate-500" role="status">
          <mat-spinner diameter="18"></mat-spinner>
          {{ 'Opening the photo…' | t }}
        </p>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end" [class]="listing?.turn ? 'max-sm:!gap-0 max-sm:!px-2' : ''">
      @if (listing?.turn; as turn) {
        @if (turn.n < turn.total) {
          <button mat-button type="button" [disabled]="saving()" (click)="skipAll()" data-testid="photo-skip-all">{{ 'Skip all' | t }}</button>
        }
      }
      <button mat-button type="button" (click)="cancel()" data-testid="photo-editor-cancel">{{ (listing?.turn ? 'Skip' : 'Cancel') | t }}</button>
      <button mat-flat-button type="button" [disabled]="!picture() || saving()" (click)="done()" data-testid="photo-editor-done">
        {{ (saving() ? 'Saving…' : 'Done') | t }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    /* Over a photo, so the same in light and dark mode. */
    .photo-editor-shade {
      box-shadow: 0 0 0 100vmax rgb(0 0 0 / 0.55);
    }
    .photo-editor-frame {
      box-shadow: 0 0 0 1px rgb(0 0 0 / 0.4);
    }
    .photo-editor-dot {
      box-shadow: 0 0 0 1px rgb(0 0 0 / 0.5), 0 1px 4px rgb(0 0 0 / 0.4);
    }
    .photo-editor-frame:focus-visible,
    .photo-editor-handle:focus-visible {
      outline: 3px solid var(--text-color-brand);
      outline-offset: 2px;
    }
    .photo-editor-handle:focus-visible {
      outline-offset: -6px;
    }
  `,
})
export class PhotoEditorDialogComponent {
  private readonly dialogRef = inject<MatDialogRef<PhotoEditorDialogComponent, PhotoEditorAnswer>>(MatDialogRef);
  private readonly data = inject<PhotoEditorData>(MAT_DIALOG_DATA);
  private readonly imageService = inject(CommunityPostImageService);

  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  private readonly canvas = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly preview = viewChild<ElementRef<HTMLCanvasElement>>('preview');

  protected readonly listing = this.data.listing;

  /** The upright photo, small enough to draw quickly. */
  protected readonly picture = signal<HTMLCanvasElement | null>(null);
  private readonly photo = signal<Size>({ width: 1, height: 1 });
  protected readonly edits = signal<PhotoEdits>(this.data.edits);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  /** Read out after a crop made with the keyboard. */
  protected readonly announcement = signal<{ text: string; values: number[] }>({ text: '', values: [] });

  /** Where Reset goes back to. */
  private readonly start = computed(() => (this.listing ? withShape(noEdits(), 'square', this.photo()) : noEdits()));
  protected readonly unedited = computed(() => {
    const [edits, start] = [this.edits(), this.start()];
    if (!this.listing) return isUnedited(edits) && edits.shape === 'free';
    const sides = ['x', 'y', 'width', 'height'] as const;
    return edits.shape === start.shape && edits.turns === 0 && sides.every((side) => Math.abs(edits.crop[side] - start.crop[side]) < 0.0005);
  });
  protected readonly zoom = computed(() => zoomOf(this.edits(), this.photo()));
  /** 1 (no slider) except for Market's square. */
  protected readonly closestZoom = computed(() => (this.listing ? maxZoom(this.edits(), this.photo()) : 1));
  protected readonly tooSmall = computed(() => !!this.listing && resultSize(this.edits(), this.photo(), SMALL_LISTING_SIDE).width < SMALL_LISTING_SIDE);
  protected readonly view = computed(() => viewSize(this.photo(), this.edits().turns));
  /** As wide as the dialog, but at most 40% of the screen high (36% in Market, which shows more below it). */
  protected readonly stageWidth = computed(() => `min(100%, ${(((this.listing ? 36 : 40) * this.view().width) / this.view().height).toFixed(2)}dvh)`);
  protected readonly filter = computed(() => {
    const { brightness, contrast } = levels(this.edits());
    return brightness === 1 && contrast === 1 ? null : `brightness(${brightness}) contrast(${contrast})`;
  });
  /** A set shape has corners only. */
  protected readonly handles = computed(() => (CROP_RATIOS[this.edits().shape] === null ? HANDLES : HANDLES.filter((handle) => handle.corner)));

  protected readonly levelLimit = LEVEL_LIMIT;
  protected readonly shapes: readonly { key: CropShape; label: string }[] = this.listing
    ? [
        { key: 'square', label: 'Fill the square' },
        { key: 'whole', label: 'Show the whole photo' },
      ]
    : [
        { key: 'free', label: 'Any shape' },
        { key: 'square', label: 'Square' },
        { key: 'portrait', label: '4:5' },
        { key: 'wide', label: '16:9' },
      ];
  protected readonly levelSliders: readonly { key: 'brightness' | 'contrast'; label: string }[] = [
    { key: 'brightness', label: 'Brightness' },
    { key: 'contrast', label: 'Contrast' },
  ];
  protected readonly toolClass =
    (this.listing ? 'px-1.5 sm:px-2.5 ' : 'px-2.5 ') +
    'inline-flex min-h-9 items-center gap-1.5 rounded-lg text-sm font-semibold text-brand hover:bg-brand-soft disabled:opacity-50 disabled:hover:bg-transparent';

  private dragging: { handle: CropHandle | null; x: number; y: number; from: PhotoEdits } | null = null;

  constructor() {
    this.imageService.openForEditing(this.data.file).then(
      ({ picture, photo }) => {
        this.photo.set(photo);
        if (this.listing && !this.shapes.some((shape) => shape.key === this.edits().shape)) this.edits.set(this.start());
        this.picture.set(picture);
      },
      (error: unknown) => this.showError(error),
    );

    // Redraw only when the photo is turned or flipped.
    const turns = computed(() => this.edits().turns);
    const flipped = computed(() => this.edits().flipped);
    effect(() => {
      const canvas = this.canvas()?.nativeElement;
      const picture = this.picture();
      if (!canvas || !picture) return;
      const size = viewSize(picture, turns());
      const drawn = this.imageService.draw(picture, { x: 0, y: 0, width: picture.width, height: picture.height }, size, {
        ...noEdits(),
        turns: turns(),
        flipped: flipped(),
      });
      canvas.width = size.width;
      canvas.height = size.height;
      canvas.getContext('2d')?.drawImage(drawn, 0, 0);
    });

    // Market: the finished photo as the list shows it, while it changes.
    effect(() => {
      const canvas = this.preview()?.nativeElement;
      const picture = this.picture();
      const edits = this.edits();
      if (!canvas || !picture) return;
      const size = resultSize(edits, picture, PREVIEW_SIDE);
      const drawn = this.imageService.drawResult(picture, sourceBox(edits, picture), size, edits);
      canvas.width = size.width;
      canvas.height = size.height;
      canvas.getContext('2d')?.drawImage(drawn, 0, 0);
    });
  }

  // ---------- Crop ----------

  protected startDrag(event: PointerEvent, handle: CropHandle | null): void {
    if (event.button !== 0 || this.dragging) return; // a second finger is ignored
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.dragging = { handle, x: event.clientX, y: event.clientY, from: this.edits() };
  }

  protected drag(event: PointerEvent): void {
    const stage = this.stage()?.nativeElement.getBoundingClientRect();
    if (!this.dragging || !stage?.width || !stage.height || !event.isPrimary) return;
    const { handle, x, y, from } = this.dragging;
    this.changeCrop(from, handle, (event.clientX - x) / stage.width, (event.clientY - y) / stage.height);
  }

  protected endDrag(): void {
    this.dragging = null;
  }

  protected onKey(event: KeyboardEvent, handle: CropHandle | null): void {
    const direction = KEY_DIRECTIONS[event.key];
    if (!direction || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    const step = KEY_STEP * (event.shiftKey ? 5 : 1);
    this.changeCrop(this.edits(), handle, direction[0] * step, direction[1] * step);
    const { crop } = this.edits();
    this.announcement.set({
      text: 'Crop: {0}% of the width, {1}% of the height, {2}% from the left, {3}% from the top',
      values: [crop.width, crop.height, crop.x, crop.y].map((part) => Math.round(part * 100)),
    });
  }

  private changeCrop(from: PhotoEdits, handle: CropHandle | null, dx: number, dy: number): void {
    const crop = handle ? resizeCrop(from.crop, handle, dx, dy, from.shape, this.view()) : moveCrop(from.crop, dx, dy);
    this.edits.set({ ...this.edits(), crop });
  }

  protected chooseShape(shape: CropShape): void {
    this.edits.update((edits) => withShape(edits, shape, this.photo()));
  }

  protected setZoom(zoom: number): void {
    this.edits.update((edits) => zoomTo(edits, this.photo(), zoom));
  }

  // ---------- Other tools ----------

  protected rotate(): void {
    this.edits.update((edits) => rotateRight(edits, this.photo()));
  }

  protected mirror(): void {
    this.edits.update(flip);
  }

  protected setLevel(key: 'brightness' | 'contrast', value: number): void {
    this.edits.update((edits) => ({ ...edits, [key]: value }));
  }

  protected reset(): void {
    this.edits.set(this.start());
  }

  // ---------- Close ----------

  protected cancel(): void {
    this.dialogRef.close();
  }

  protected skipAll(): void {
    this.dialogRef.close('skip-all');
  }

  protected async done(): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    const edits = this.edits();
    try {
      this.dialogRef.close({ edits, ...(await this.imageService.edit(this.data.file, edits, this.data.maxBytes, this.data.maxSide)) });
    } catch (error) {
      this.showError(error);
      this.saving.set(false);
    }
  }

  private showError(error: unknown): void {
    this.error.set(error instanceof Error ? error.message : 'This photo could not be opened. Try another one.');
  }
}

/** Where each handle sits on the crop, in percent. Corners come first, for the Tab key. */
const HANDLES: readonly { key: CropHandle; label: string; left: number; top: number; cursor: string; corner: boolean }[] = [
  { key: 'nw', label: 'Top left corner of the crop', left: 0, top: 0, cursor: 'nwse-resize', corner: true },
  { key: 'ne', label: 'Top right corner of the crop', left: 100, top: 0, cursor: 'nesw-resize', corner: true },
  { key: 'sw', label: 'Bottom left corner of the crop', left: 0, top: 100, cursor: 'nesw-resize', corner: true },
  { key: 'se', label: 'Bottom right corner of the crop', left: 100, top: 100, cursor: 'nwse-resize', corner: true },
  { key: 'n', label: '', left: 50, top: 0, cursor: 'ns-resize', corner: false },
  { key: 's', label: '', left: 50, top: 100, cursor: 'ns-resize', corner: false },
  { key: 'w', label: '', left: 0, top: 50, cursor: 'ew-resize', corner: false },
  { key: 'e', label: '', left: 100, top: 50, cursor: 'ew-resize', corner: false },
];
