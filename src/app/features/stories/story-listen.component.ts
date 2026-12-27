import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { textOf } from '../courses/annotations/annotation-anchoring';
import { SentenceRange, blockBreaks, rangeFor, splitSentences } from '../documents/reader-speech';
import type { StoryLanguage } from './stories';
import { storiesText } from './stories.i18n';
import { voiceFor } from './story-voice';

const HIGHLIGHT = 'zb-story-aloud';
/** The site's header and this bar, which cover the top of the page. */
const COVERED = 136;
const SLOW = 0.7;
const NORMAL = 0.95;

/**
 * Listen to a story: the phone's own voice reads it sentence by sentence and
 * the sentence is marked, so that a child can follow. Nothing is recorded or
 * kept. Not shown when the phone has no voice in the story's language.
 */
@Component({
  selector: 'app-story-listen',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'sticky top-14 z-20 -mx-5 block bg-amber-50 px-5' },
  template: `
    @if (voice()) {
      <div class="py-2">
      <div class="flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1 shadow-sm" role="group" [attr.aria-label]="t().listen">
        <button type="button" (click)="toggle()" class="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand px-4 text-sm font-bold text-white hover:bg-brand-dark" data-testid="story-listen">
          <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px]">{{ state() === 'playing' ? 'pause' : state() === 'paused' ? 'play_arrow' : 'volume_up' }}</mat-icon>
          {{ state() === 'playing' ? t().pause : state() === 'paused' ? t().resume : t().listen }}
        </button>
        @if (state() !== 'idle') {
          <button type="button" (click)="back()" class="inline-flex h-11 w-11 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100" [attr.aria-label]="t().back" [title]="t().back" data-testid="story-listen-back">
            <mat-icon aria-hidden="true">replay</mat-icon>
          </button>
          <button type="button" (click)="stop()" class="inline-flex h-11 w-11 items-center justify-center rounded-full text-slate-700 hover:bg-slate-100" [attr.aria-label]="t().stop" [title]="t().stop" data-testid="story-listen-stop">
            <mat-icon aria-hidden="true">stop</mat-icon>
          </button>
        }
        <button type="button" (click)="toggleSlow()" [attr.aria-pressed]="slow()" class="ml-auto min-h-11 rounded-full px-4 text-sm font-semibold" [class]="slow() ? 'bg-brand-soft text-brand' : 'text-slate-700 hover:bg-slate-100'" data-testid="story-listen-slow">{{ t().slowly }}</button>
      </div>
      </div>
    }
  `,
})
export class StoryListenComponent {
  /** The element that holds the story's text. */
  readonly root = input.required<HTMLElement>();
  readonly storyKey = input.required<string>();
  readonly language = input.required<StoryLanguage>();

  protected readonly t = computed(() => storiesText(this.language()));
  protected readonly state = signal<'idle' | 'playing' | 'paused'>('idle');
  protected readonly slow = signal(false);
  private readonly voices = signal<readonly SpeechSynthesisVoice[]>([]);
  protected readonly voice = computed(() => voiceFor(this.voices(), this.language()));

  private text = '';
  private sentences: SentenceRange[] = [];
  private index = 0;
  /** Events of a sentence that was cut off carry an old number and are ignored. */
  private run = 0;
  /** Kept: some browsers drop a sentence nobody holds, and its end is never told. */
  private speaking: SpeechSynthesisUtterance | null = null;
  private screen: { release(): Promise<void> } | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Another story or language: the text on the page is no longer the one being read.
    effect(() => {
      this.storyKey();
      this.language();
      untracked(() => this.stop());
    });
    afterNextRender(() => {
      if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;
      const load = () => this.voices.set(speechSynthesis.getVoices());
      const leave = () => this.stop();
      load();
      // Most browsers give the list of voices a little later.
      speechSynthesis.addEventListener?.('voiceschanged', load);
      window.addEventListener('pagehide', leave);
      destroyRef.onDestroy(() => {
        speechSynthesis.removeEventListener?.('voiceschanged', load);
        window.removeEventListener('pagehide', leave);
        this.stop();
      });
    });
  }

  protected toggle(): void {
    if (this.state() === 'playing') {
      this.silence();
      this.state.set('paused');
      return;
    }
    if (this.state() === 'idle') {
      const root = this.root();
      this.text = textOf(root);
      this.sentences = splitSentences(this.text, this.language(), blockBreaks(root));
      this.index = this.firstOnScreen();
    }
    this.state.set('playing');
    void this.keepScreenOn();
    this.speak();
  }

  protected back(): void {
    this.index = Math.max(0, this.index - 1);
    if (this.state() === 'playing') this.speak();
    else this.mark();
  }

  protected toggleSlow(): void {
    this.slow.update((value) => !value);
    if (this.state() === 'playing') this.speak();
  }

  protected stop(): void {
    if (this.state() === 'idle') return;
    this.silence();
    this.state.set('idle');
    this.highlights()?.delete(HIGHLIGHT);
  }

  private speak(): void {
    this.silence(true);
    const run = this.run;
    const sentence = this.sentences[this.index];
    const voice = this.voice();
    if (!sentence || !voice) {
      this.stop();
      return;
    }
    this.mark();
    const speaking = new SpeechSynthesisUtterance(this.text.slice(sentence.start, sentence.end));
    speaking.voice = voice;
    speaking.lang = voice.lang;
    speaking.rate = this.slow() ? SLOW : NORMAL;
    speaking.onend = () => {
      if (run !== this.run) return;
      this.index++;
      this.speak();
    };
    speaking.onerror = () => {
      if (run === this.run) this.stop();
    };
    this.speaking = speaking;
    speechSynthesis.speak(speaking);
  }

  private silence(goesOn = false): void {
    this.run++;
    this.speaking = null;
    speechSynthesis.cancel();
    if (goesOn) return;
    void this.screen?.release().catch(() => undefined);
    this.screen = null;
  }

  /** Marks the sentence and brings it into view. */
  private mark(): void {
    const sentence = this.sentences[this.index];
    const range = sentence && rangeFor(this.root(), sentence.start, sentence.end);
    if (!range) return;
    const HighlightClass = (window as unknown as { Highlight?: new (range: Range) => unknown }).Highlight;
    if (HighlightClass) this.highlights()?.set(HIGHLIGHT, new HighlightClass(range));
    const { top, bottom } = range.getBoundingClientRect();
    if (top < COVERED || bottom > window.innerHeight - 96) {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollBy({ top: top - COVERED - window.innerHeight * 0.15, behavior: calm ? 'auto' : 'smooth' });
    }
  }

  private highlights(): Map<string, unknown> | undefined {
    return (CSS as unknown as { highlights?: Map<string, unknown> }).highlights;
  }

  /** From the start, or from where the child has read to. After the last line: from the start. */
  private firstOnScreen(): number {
    const index = this.sentences.findIndex(({ start, end }) => (rangeFor(this.root(), start, end)?.getBoundingClientRect().bottom ?? 0) > COVERED);
    return Math.max(0, index);
  }

  /** A story lasts longer than most phones stay lit, and some stop talking when they go dark. */
  private async keepScreenOn(): Promise<void> {
    try {
      const lock = await (navigator as unknown as { wakeLock?: { request(type: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen');
      if (!lock) return;
      if (this.state() === 'playing' && !this.screen) this.screen = lock;
      else await lock.release();
    } catch {
      // Refused (low battery, for example): the story is read all the same.
    }
  }
}
