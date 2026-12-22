import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { CommunityPostImage } from '../../models/community-post.model';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

/**
 * A post's photos: one large, or a grid of two to four. Selecting a photo
 * opens it full size (arrows or swipe-free buttons for the others).
 *
 *   <app-post-images [images]="post.images" />
 */
@Component({
  selector: 'app-post-images',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, TranslatePipe],
  template: `
    @if (images().length) {
      <div class="grid gap-1 overflow-hidden rounded-xl" [class]="gridClass()">
        @for (image of images(); track image.path; let index = $index) {
          <button
            type="button"
            class="group relative block min-w-0 overflow-hidden bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            [class.row-span-2]="images().length === 3 && index === 0"
            [attr.aria-label]="(image.alt ? 'Open photo: {0}' : 'Open photo {1}') | t: [image.alt, index + 1]"
            (click)="open(index)"
          >
            <img
              [src]="image.url"
              [alt]="image.alt ?? ''"
              [attr.width]="image.width"
              [attr.height]="image.height"
              loading="lazy"
              decoding="async"
              class="w-full transition duration-200 group-hover:scale-[1.02]"
              [class]="images().length === 1 ? 'max-h-[28rem] object-contain bg-slate-50' : 'aspect-square h-full object-cover'"
            />
          </button>
        }
      </div>
    }
  `,
})
export class PostImagesComponent {
  readonly images = input<CommunityPostImage[]>([]);
  private readonly dialog = inject(MatDialog);

  protected readonly gridClass = computed(() => {
    switch (this.images().length) {
      case 1:
        return 'grid-cols-1';
      case 3:
        return 'grid-cols-2 grid-rows-2';
      default:
        return 'grid-cols-2';
    }
  });

  protected open(index: number): void {
    this.dialog.open(PhotoViewerComponent, {
      data: { images: this.images(), index },
      panelClass: 'zb-photo-viewer',
      maxWidth: '96vw',
      maxHeight: '94vh',
      autoFocus: 'dialog',
      ariaLabel: 'Photo viewer',
    });
  }
}

/** Full-size photo with the previous and next ones (keyboard: ← →, Esc closes). */
@Component({
  selector: 'app-photo-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatDialogModule, MatIconModule, TranslatePipe],
  host: { '(keydown.arrowleft)': 'step(-1)', '(keydown.arrowright)': 'step(1)' },
  template: `
    <div class="relative flex flex-col items-center bg-slate-950 p-2 sm:p-3">
      <button
        type="button"
        mat-dialog-close
        class="absolute right-2 top-2 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
        [attr.aria-label]="'Close' | t"
      >
        <mat-icon>close</mat-icon>
      </button>
      <img [src]="current().url" [alt]="current().alt ?? ''" class="max-h-[84vh] max-w-full object-contain" />
      @if (current().alt) {
        <p class="mt-2 max-w-prose text-center text-sm text-white">{{ current().alt }}</p>
      }
      @if (data.images.length > 1) {
        <div class="mt-2 flex items-center gap-3 text-sm text-white">
          <button type="button" (click)="step(-1)" class="inline-flex h-9 w-9 items-center justify-center rounded-full bg-always-white/10 hover:bg-always-white/20" [attr.aria-label]="'Previous photo' | t">
            <mat-icon>chevron_left</mat-icon>
          </button>
          <span aria-live="polite">{{ index() + 1 }} / {{ data.images.length }}</span>
          <button type="button" (click)="step(1)" class="inline-flex h-9 w-9 items-center justify-center rounded-full bg-always-white/10 hover:bg-always-white/20" [attr.aria-label]="'Next photo' | t">
            <mat-icon>chevron_right</mat-icon>
          </button>
        </div>
      }
    </div>
  `,
})
export class PhotoViewerComponent {
  protected readonly data = inject<{ images: CommunityPostImage[]; index: number }>(MAT_DIALOG_DATA);
  protected readonly index = signal(this.data.index);
  protected readonly current = computed(() => this.data.images[this.index()]);

  protected step(by: number): void {
    const count = this.data.images.length;
    this.index.set((this.index() + by + count) % count);
  }
}
