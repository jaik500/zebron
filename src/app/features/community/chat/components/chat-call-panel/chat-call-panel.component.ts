import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  inject,
  viewChild,
} from '@angular/core';

import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { attachCallStream } from '../../services/chat-call-media';
import { ChatCallService } from '../../services/chat-call.service';
import { TranslatePipe } from '../../../../../core/i18n/translate.pipe';

/**
 * Voice and video calls from Messages: the incoming-call card (with the
 * caller's name and a ringtone) and the call itself. Shown on every page
 * (placed in the app shell), so a call rings wherever the person is in
 * Zebron.
 */
@Component({
  selector: 'app-chat-call-panel',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Incoming call -->
    @if (callService.incomingCall(); as incomingCall) {
      <div
        class="pointer-events-none fixed inset-0 z-[300] flex items-start justify-center px-4 pt-6"
      >
        <div
          class="pointer-events-auto w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/10"
          role="alertdialog"
          aria-labelledby="incoming-call-title"
          aria-describedby="incoming-call-name"
        >
          <div class="flex items-center gap-4 px-5 py-4">
            <div
              class="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-brand"
            >
              @if (callService.incomingCaller()?.photoUrl; as photo) {
                <img [src]="photo" alt="" class="h-full w-full object-cover" />
              } @else {
                <mat-icon>{{ incomingCall.type === 'video' ? 'videocam' : 'call' }}</mat-icon>
              }
            </div>

            <div class="min-w-0 flex-1">
              <div id="incoming-call-title" class="text-sm font-semibold text-gray-900">
                {{ (incomingCall.type === 'video' ? 'Incoming video call' : 'Incoming voice call') | t }}
              </div>
              <div id="incoming-call-name" class="mt-0.5 truncate text-sm text-gray-600">
                {{ '{0} is calling you' | t: [((callService.incomingCaller()?.name ?? 'Someone') | t)] }}
              </div>
            </div>
          </div>

          <div class="flex items-center gap-3 border-t border-gray-100 px-5 py-4">
            <button mat-stroked-button type="button" class="flex-1" (click)="decline()">
              <mat-icon>call_end</mat-icon>
              {{ 'Decline' | t }}
            </button>

            <button mat-flat-button type="button" class="flex-1" (click)="accept()">
              <mat-icon>{{ incomingCall.type === 'video' ? 'videocam' : 'call' }}</mat-icon>
              {{ 'Accept' | t }}
            </button>
          </div>
        </div>
      </div>
    }

    <!-- The call you are making or are in -->
    @if (callService.activeCall(); as activeCall) {
      @if (activeCall.type === 'video') {
        <!-- Their video. Muted (by attachCallStream): the sound plays through the audio element below. -->
        <video
          #remoteVideo
          autoplay
          playsinline
          [muted]="true"
          class="fixed inset-0 z-[201] h-full w-full bg-black object-cover"
        ></video>

        <!-- Your own camera. Muted (by attachCallStream), or you would hear yourself: echo. -->
        <video
          #localVideo
          autoplay
          playsinline
          [muted]="true"
          class="fixed bottom-24 right-4 z-[202] h-32 w-24 -scale-x-100 rounded-xl bg-black object-cover shadow-xl ring-1 ring-white/20 sm:h-40 sm:w-28"
        ></video>

        <div
          class="fixed bottom-[calc(1rem+var(--zb-app-nav-offset,0px))] left-1/2 z-[203] flex -translate-x-1/2 items-center gap-3 rounded-full bg-black/70 px-4 py-3 shadow-2xl backdrop-blur"
        >
          <button
            mat-icon-button
            type="button"
            class="!text-white"
            [attr.aria-label]="(callService.muted() ? 'Unmute microphone' : 'Mute microphone') | t"
            [attr.title]="(callService.muted() ? 'Unmute microphone' : 'Mute microphone') | t"
            (click)="toggleMute()"
          >
            <mat-icon>{{ callService.muted() ? 'mic_off' : 'mic' }}</mat-icon>
          </button>

          <button
            mat-icon-button
            type="button"
            class="!bg-red-600 !text-white hover:!bg-red-700"
            [attr.aria-label]="'End call' | t"
            [title]="'End call' | t"
            (click)="end()"
          >
            <mat-icon>call_end</mat-icon>
          </button>
        </div>

        @if (callService.state() !== 'connected') {
          <div
            class="fixed left-1/2 top-6 z-[204] -translate-x-1/2 rounded-full bg-black/60 px-4 py-2 text-sm font-medium text-white backdrop-blur"
            role="status"
          >
            @switch (callService.state()) {
              @case ('outgoing') { {{ 'Calling…' | t }} }
              @case ('connecting') { {{ 'Connecting…' | t }} }
              @default { {{ 'Video call' | t }} }
            }
          </div>
        }
      } @else {
        <div
          class="fixed bottom-[calc(1rem+var(--zb-app-nav-offset,0px))] left-1/2 z-[200] w-[calc(100%-24px)] max-w-sm -translate-x-1/2 rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-black/10"
        >
          <div class="flex items-center gap-3">
            <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
              <mat-icon>call</mat-icon>
            </div>

            <div class="min-w-0 flex-1">
              <div class="truncate text-sm font-semibold text-gray-900">{{ 'Voice call' | t }}</div>
              <div class="mt-0.5 text-xs text-gray-500" role="status">
                @switch (callService.state()) {
                  @case ('outgoing') { {{ 'Calling…' | t }} }
                  @case ('connecting') { {{ 'Connecting…' | t }} }
                  @case ('connected') { {{ 'Connected' | t }} }
                  @default { {{ 'Voice call' | t }} }
                }
              </div>
            </div>

            <div class="flex items-center gap-1">
              <button
                mat-icon-button
                type="button"
                [attr.aria-label]="(callService.muted() ? 'Unmute microphone' : 'Mute microphone') | t"
                [attr.title]="(callService.muted() ? 'Unmute microphone' : 'Mute microphone') | t"
                (click)="toggleMute()"
              >
                <mat-icon>{{ callService.muted() ? 'mic_off' : 'mic' }}</mat-icon>
              </button>

              <button
                mat-icon-button
                type="button"
                class="!text-red-600"
                [attr.aria-label]="'End call' | t"
                [title]="'End call' | t"
                (click)="end()"
              >
                <mat-icon>call_end</mat-icon>
              </button>
            </div>
          </div>
        </div>
      }
    }

    <!-- The other person's sound, for voice and video calls alike. -->
    <audio #remoteAudio autoplay playsinline class="hidden"></audio>
  `,
})
export class ChatCallPanelComponent implements OnDestroy {
  readonly callService = inject(ChatCallService);
  private readonly toaster = inject(HotToastService);

  // Signal queries: the effects below re-run when a video element appears,
  // so a stream that arrived first still reaches it.
  private readonly remoteAudio = viewChild<ElementRef<HTMLAudioElement>>('remoteAudio');
  private readonly remoteVideo = viewChild<ElementRef<HTMLVideoElement>>('remoteVideo');
  private readonly localVideo = viewChild<ElementRef<HTMLVideoElement>>('localVideo');

  private ringtone: { context: AudioContext; timer: ReturnType<typeof setInterval> } | null = null;

  private readonly remoteStreamEffect = effect(() => {
    const stream = this.callService.remoteStream();
    // Their sound plays once, through the audio element; their video is muted.
    attachCallStream(this.remoteAudio()?.nativeElement, stream, false);
    attachCallStream(this.remoteVideo()?.nativeElement, stream, true);
  });

  private readonly localStreamEffect = effect(() => {
    // Never play your own microphone back to you.
    attachCallStream(this.localVideo()?.nativeElement, this.callService.localStream(), true);
  });

  /** Rings (and vibrates phones) while a call to you is waiting. */
  private readonly ringEffect = effect(() => {
    if (this.callService.incomingCall()) this.startRingtone();
    else this.stopRingtone();
  });

  async accept(): Promise<void> {
    this.stopRingtone();
    try {
      await this.callService.acceptIncomingCall();
    } catch (error) {
      this.toaster.error(this.callError(error));
    }
  }

  async decline(): Promise<void> {
    await this.callService.declineIncomingCall();
  }

  toggleMute(): void {
    this.callService.toggleMute();
  }

  async end(): Promise<void> {
    await this.callService.endCall();
  }

  ngOnDestroy(): void {
    this.stopRingtone();
    this.remoteStreamEffect.destroy();
    this.localStreamEffect.destroy();
    this.ringEffect.destroy();
  }

  /** Plain words for the problems people meet when answering. */
  private callError(error: unknown): string {
    const name = error instanceof DOMException ? error.name : '';
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      return 'Zebron can\'t use your microphone or camera. Allow them for zebron.org in your browser\'s site settings, then try again.';
    }
    if (name === 'NotFoundError' || name === 'OverconstrainedError') {
      return 'No microphone or camera was found on this device.';
    }
    if (name === 'NotReadableError') {
      return 'Your microphone or camera is being used by another app. Close it and try again.';
    }
    if (/permission|insufficient/i.test(error instanceof Error ? error.message : '')) {
      return 'This call has already ended.';
    }
    return error instanceof Error && error.message ? error.message : 'The call could not be answered.';
  }

  /** A soft two-tone ring every two seconds, made in the browser (no sound file). */
  private startRingtone(): void {
    if (this.ringtone || typeof window === 'undefined') return;
    const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    try {
      const context = new AudioCtor();
      void context.resume().catch(() => undefined);
      const ring = () => {
        navigator.vibrate?.([300, 200, 300]);
        for (const [offset, frequency] of [[0, 660], [0.4, 520]] as const) {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const start = context.currentTime + offset;
          oscillator.frequency.value = frequency;
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.exponentialRampToValueAtTime(0.15, start + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
          oscillator.connect(gain).connect(context.destination);
          oscillator.start(start);
          oscillator.stop(start + 0.4);
        }
      };
      ring();
      this.ringtone = { context, timer: setInterval(ring, 2000) };
    } catch {
      // No sound available: the card still shows.
    }
  }

  private stopRingtone(): void {
    if (!this.ringtone) return;
    clearInterval(this.ringtone.timer);
    void this.ringtone.context.close().catch(() => undefined);
    navigator.vibrate?.(0);
    this.ringtone = null;
  }
}
