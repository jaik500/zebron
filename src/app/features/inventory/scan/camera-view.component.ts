import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject, output, signal, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { createReader } from './camera-reader';

/** Between two pictures: quick enough to feel instant, light on the battery. */
const PAUSE_MS = 180;
/** The same code is reported again only after this long without it. */
const AGAIN_MS = 2500;

/** The phone's camera, reading codes until it is closed. */
@Component({
  selector: 'app-camera-view',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, TranslatePipe],
  template: `
    @if (failed()) {
      <p class="m-0 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="alert" data-testid="camera-failed">
        {{ 'The camera could not start. Allow the camera for this site in your browser, or use a scanner or type the code.' | t }} <span translate="no">(ZINV-TAG-004)</span>
      </p>
    } @else {
      <div class="relative overflow-hidden rounded-2xl bg-black">
        <video #video class="block max-h-[55vh] w-full object-cover" muted playsinline autoplay [attr.aria-label]="'Camera' | t"></video>
        <div class="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden="true">
          <div class="h-2/3 w-2/3 rounded-2xl border-2 border-always-white/80"></div>
        </div>
        @if (torch() !== null) {
          <button type="button" (click)="toggleTorch()" class="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-black/60 text-white" [attr.aria-label]="'Light' | t" [attr.aria-pressed]="torch()">
            <mat-icon>{{ torch() ? 'flash_off' : 'flash_on' }}</mat-icon>
          </button>
        }
      </div>
    }
  `,
})
export class CameraViewComponent {
  readonly scanned = output<string>();

  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');
  protected readonly failed = signal(false);
  /** null: this camera has no light. */
  protected readonly torch = signal<boolean | null>(null);
  private stream: MediaStream | null = null;
  private closed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.closed = true;
      this.stop();
    });
    afterNextRender(() => void this.start());
  }

  private stop(): void {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
  }

  private async start(): Promise<void> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
      const video = this.video()?.nativeElement;
      if (this.closed || !video) return this.stop();
      video.srcObject = this.stream;
      await video.play();
      const [track] = this.stream.getVideoTracks();
      if ((track.getCapabilities?.() as { torch?: boolean } | undefined)?.torch) this.torch.set(false);
      const read = await createReader();
      let last = '';
      let lastAt = 0;
      while (!this.closed) {
        const code = document.hidden ? '' : await read(video).catch(() => '');
        const now = Date.now();
        if (code && (code !== last || now - lastAt > AGAIN_MS)) {
          navigator.vibrate?.(60);
          this.scanned.emit(code);
        }
        if (code) {
          last = code;
          lastAt = now;
        }
        await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
      }
    } catch (error) {
      console.info('[Inventory] Camera not started.', error);
      this.stop();
      if (!this.closed) this.failed.set(true);
    }
  }

  protected async toggleTorch(): Promise<void> {
    const on = !this.torch();
    const [track] = this.stream?.getVideoTracks() ?? [];
    await track?.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] }).then(
      () => this.torch.set(on),
      () => this.torch.set(null),
    );
  }
}
