import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { LoggerService } from '../../core/services/logger.service';
import { renderKnowledgeContent } from '../partner/knowledge/knowledge-content.util';

import { CodeEditorComponent, EditorLanguage } from './code-editor.component';
import { CodeExercise, CODE_LANGUAGES, OutputLine, TestResult } from './code-lab.model';
import { WEB_TABS, WebTab, parseWebCode, setWebTab } from './web-code';
import { CodeLabStorageService } from './code-lab-storage.service';
import { CodeRunnerService } from './code-runner.service';

/**
 * Zebron Coding Lab panel: instructions, editor, Run / Check / Reset, hints,
 * output console and check results. Used for lesson exercises, runnable
 * lesson examples, and the Coding Lab page.
 *
 * Web pages (language 'web') get HTML, CSS and JavaScript tabs over the
 * editor and a live preview under it, which updates as the learner types.
 */
@Component({
  selector: 'app-code-lab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, TranslatePipe, CodeEditorComponent],
  template: `
    <section #panel [class]="panelClass()" [attr.aria-label]="(exercise().title || 'Coding Lab') | t" [attr.role]="fullscreen() ? 'dialog' : null" [attr.aria-modal]="fullscreen() ? 'true' : null" (focusin)="warmUp()" (keydown.escape)="onEscape()">
      <!-- Side (full screen on wide screens): title and instructions -->
      <div [class]="sideTopClass()">
      @if (mode() === 'exercise') {
        <header class="order-1 flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3">
          <mat-icon class="text-brand" aria-hidden="true">terminal</mat-icon>
          <h3 class="min-w-0 flex-1 text-base font-semibold text-slate-900">{{ exercise().title || ('Coding exercise' | t) }}</h3>
          @if (passed()) {
            <span class="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
              <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">check_circle</mat-icon>{{ 'Passed' | t }}
            </span>
          }
          <span class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">{{ languageLabel() }}</span>
        </header>
        @if (instructionsHtml()) {
          <div
            class="order-2 px-4 py-3 text-[0.975rem] leading-7 text-slate-800 [&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1 [&_code]:text-sm [&_p]:mb-2 [&_ul]:mb-2 [&_ul]:ml-6 [&_ul]:list-disc [&_ol]:ml-6 [&_ol]:list-decimal [&>*:last-child]:mb-0"
            [innerHTML]="instructionsHtml()"
          ></div>
        }
      }

      </div>

      <!-- Main: toolbar, editor, program input and console -->
      <div [class]="mainClass()">
      <!-- Toolbar -->
      <div class="order-3 flex flex-wrap items-center gap-1.5 border-b border-slate-800 bg-[#0f2b38] px-2 py-1.5">
        <button type="button" (click)="runCode()" [disabled]="running() && !isWeb()" class="inline-flex h-8 items-center gap-1 rounded-md bg-[#12bfc3] px-3 text-sm font-semibold text-always-navy hover:bg-[#3fd3d6] disabled:opacity-60" [title]="'Run (Ctrl+Enter)' | t">
          <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">{{ running() && !isWeb() ? 'hourglass_empty' : 'play_arrow' }}</mat-icon>
          {{ (running() && !isWeb() ? 'Running…' : 'Run') | t }}
        </button>
        @if (exercise().tests.length) {
          <button type="button" (click)="check()" [disabled]="running() && !isWeb()" class="inline-flex h-8 items-center gap-1 rounded-md border border-teal-300/60 px-3 text-sm font-semibold text-teal-100 hover:bg-always-white/10 disabled:opacity-60">
            <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">fact_check</mat-icon>
            {{ 'Check my code' | t }}
          </button>
        }
        <span class="flex-1"></span>
        @if (saveState(); as state) {
          <span class="hidden px-1 text-xs text-slate-400 sm:inline" role="status">{{ state | t }}</span>
        }
        @if (exercise().hints.length && mode() === 'exercise') {
          <button type="button" (click)="nextHint()" [disabled]="hintsShown() >= exercise().hints.length" class="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-300 hover:bg-always-white/10 disabled:opacity-40 sm:w-auto sm:gap-1 sm:px-2" [attr.aria-label]="'Show a hint' | t" [title]="'Show a hint' | t">
            <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">lightbulb</mat-icon>
            <span class="hidden text-sm sm:inline">{{ 'Hint' | t }}</span>
          </button>
        }
        <button type="button" (click)="reset()" [disabled]="code() === exercise().starter" class="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-300 hover:bg-always-white/10 disabled:opacity-40 sm:w-auto sm:gap-1 sm:px-2" [attr.aria-label]="'Reset to the starting code' | t" [title]="'Reset to the starting code' | t">
          <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">restart_alt</mat-icon>
          <span class="hidden text-sm sm:inline">{{ 'Reset' | t }}</span>
        </button>
        @if (allowOpenInLab() && !fullscreen()) {
          <button type="button" (click)="openInLab()" class="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-300 hover:bg-always-white/10" [attr.aria-label]="'Open in the Coding Lab' | t" [title]="'Open in the Coding Lab' | t">
            <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">open_in_new</mat-icon>
          </button>
        }
        <button type="button" (click)="toggleFullscreen()" class="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-300 hover:bg-always-white/10 sm:w-auto sm:gap-1 sm:px-2" [attr.aria-label]="(fullscreen() ? 'Exit full screen' : 'Full screen') | t" [title]="(fullscreen() ? 'Exit full screen (Esc)' : 'Full screen') | t" [attr.aria-pressed]="fullscreen()">
          <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">{{ fullscreen() ? 'fullscreen_exit' : 'fullscreen' }}</mat-icon>
          <span class="hidden text-sm sm:inline">{{ (fullscreen() ? 'Exit' : 'Full screen') | t }}</span>
        </button>
      </div>

      <!-- Web pages: one tab for each file -->
      @if (isWeb()) {
        <div class="order-4 flex items-end gap-0.5 border-b border-slate-800 bg-[#0b1f2a] px-2 pt-1.5" role="tablist" [attr.aria-label]="'Files' | t">
          @for (tab of webTabs(); track tab.value) {
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="activeTab() === tab.value"
              (click)="activeTab.set(tab.value)"
              class="rounded-t-md px-3 py-1.5 text-xs font-semibold"
              [class]="activeTab() === tab.value ? 'bg-[#0f2b38] text-teal-200' : 'text-slate-400 hover:bg-always-white/5 hover:text-slate-200'"
            >{{ tab.label | t }}</button>
          }
          <span class="flex-1"></span>
          <span class="hidden pb-1.5 text-[11px] text-slate-500 sm:inline">{{ 'The preview updates as you type.' | t }}</span>
        </div>
      }

      <div [class]="editorWrapClass()">
        <app-code-editor [class]="fullscreen() ? 'absolute inset-0 block' : 'block'" [code]="editorCode()" (codeChange)="onEditorCode($event)" [language]="editorLanguage()" [height]="fullscreen() ? '100%' : editorHeight()" [label]="editorLabel() | t" (run)="runCode()" />
      </div>

      @if (isWeb()) {
        <!-- Live preview of the page -->
        <div class="order-5 border-t border-slate-800 bg-[#0b1f2a]">
          <div class="flex items-center gap-2 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">web</mat-icon>
            <span class="flex-1">{{ 'Preview' | t }}</span>
            <button type="button" (click)="runCode()" class="inline-flex items-center rounded px-1.5 py-0.5 text-slate-300 hover:bg-always-white/10 hover:text-white" [attr.aria-label]="'Reload the preview' | t" [title]="'Reload the preview' | t">
              <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">refresh</mat-icon>
            </button>
          </div>
          <div #previewHost class="overflow-hidden bg-white" [style.height]="fullscreen() ? '40dvh' : previewHeight()"></div>
        </div>
      } @else {
        <!-- Program input for prompt() -->
        <details class="order-5 border-t border-slate-800 bg-[#0b1f2a] text-sm text-slate-300" [open]="stdin().length > 0">
          <summary class="cursor-pointer px-3 py-1.5 text-xs text-slate-400">{{ (exercise().language === 'python' ? 'Program input (one line for each input())' : 'Program input (one line for each prompt())') | t }}</summary>
          <textarea class="block h-16 w-full resize-y border-0 bg-[#081822] px-3 py-2 font-mono text-xs text-slate-100 outline-none" [value]="stdin()" (input)="stdin.set($any($event.target).value)" [attr.aria-label]="'Program input' | t" spellcheck="false"></textarea>
        </details>
      }

      <!-- Console (web pages: only when the page printed something or had an error) -->
      @if (hasRun() && (!isWeb() || output().length || error())) {
        <div class="order-6 border-t border-slate-800 bg-[#06141c]" role="log" aria-live="polite" [attr.aria-label]="'Output' | t">
          <div class="flex items-center justify-between px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>{{ 'Output' | t }}</span>
            <span class="font-normal normal-case tracking-normal">
              @if (duration() !== null) { {{ '{0} ms' | t: [duration()] }} }
              <button type="button" (click)="clearOutput()" class="ml-2 rounded px-1 text-slate-400 hover:text-white">{{ 'Clear' | t }}</button>
            </span>
          </div>
          <pre [class]="fullscreen() ? 'max-h-[30dvh]' : 'max-h-72'" class="m-0 overflow-auto whitespace-pre-wrap break-words px-3 pb-3 font-mono text-[13px] leading-relaxed">@for (line of output(); track $index) {<span [class]="line.stream === 'stderr' ? 'text-amber-300' : line.stream === 'system' ? 'text-slate-500' : 'text-slate-100'">{{ line.text }}
</span>}@if (error()) {<span class="text-rose-300">{{ error() }}</span>}@if (!output().length && !error() && !running()) {<span class="text-slate-500">{{ 'No output. Use {0} to print values.' | t: [printHint()] }}</span>}</pre>
        </div>
      }

      </div>

      <!-- Check results and hints (side, under the instructions, in full screen) -->
      <div [class]="sideEndClass()">
      @if (results().length) {
        <div class="order-7 border-t border-slate-200 px-4 py-3" aria-live="polite">
          <p class="mb-2 text-sm font-semibold" [class]="allPassed() ? 'text-emerald-700' : 'text-slate-900'">
            {{ allPassed() ? ('All checks passed. Well done!' | t) : ('{0} of {1} checks passed' | t: [passedCount(), results().length]) }}
          </p>
          <ul class="space-y-1 text-sm">
            @for (result of results(); track $index) {
              <li class="flex gap-2">
                <mat-icon class="!h-5 !w-5 shrink-0 !text-[20px]" [class]="result.passed ? 'text-emerald-600' : 'text-rose-600'" aria-hidden="true">{{ result.passed ? 'check_circle' : 'cancel' }}</mat-icon>
                <span class="min-w-0">
                  <span class="text-slate-800">{{ result.name }}</span>
                  <span class="sr-only">{{ (result.passed ? 'passed' : 'failed') | t }}</span>
                  @if (!result.passed && result.message) {
                    <span class="block font-mono text-xs text-rose-700">{{ result.message }}</span>
                  }
                </span>
              </li>
            }
          </ul>
        </div>
      }

      <!-- Hints and solution -->
      @if (hintsShown() || (exercise().solution && attempts() > 0)) {
        <div class="order-8 space-y-2 border-t border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          @for (hint of exercise().hints.slice(0, hintsShown()); track $index) {
            <p class="flex gap-2"><mat-icon class="!h-5 !w-5 shrink-0 !text-[20px] text-amber-600" aria-hidden="true">lightbulb</mat-icon><span class="whitespace-pre-line"><strong>{{ 'Hint {0}:' | t: [$index + 1] }}</strong> {{ hint }}</span></p>
          }
          @if (exercise().solution && attempts() > 0) {
            @if (showSolution()) {
              <div>
                <p class="mb-1 font-semibold">{{ 'One possible solution' | t }}</p>
                <pre class="m-0 overflow-auto rounded-lg bg-[#0b1f2a] p-3 font-mono text-xs text-slate-100">{{ exercise().solution }}</pre>
                <button type="button" (click)="useSolution()" class="mt-2 text-xs font-semibold text-brand underline">{{ 'Put it in the editor' | t }}</button>
              </div>
            } @else {
              <button type="button" (click)="showSolution.set(true)" class="text-xs font-semibold text-amber-800 underline">{{ 'Show a solution' | t }}</button>
            }
          }
        </div>
      }
      </div>
    </section>
  `,
})
export class CodeLabComponent {
  private readonly runner = inject(CodeRunnerService);
  private readonly storage = inject(CodeLabStorageService);
  private readonly router = inject(Router);
  private readonly logger = inject(LoggerService);
  private readonly i18n = inject(I18nService);

  readonly exercise = input.required<CodeExercise>();
  /** Where the learner's code is saved; null to not save (runnable examples). */
  readonly saveKey = input<string | null>(null);
  /** What the panel shows (project or exercise id): a new value loads fresh code. */
  readonly instanceKey = input<string | null>(null);
  readonly mode = input<'exercise' | 'example'>('exercise');
  readonly editorHeight = input('18rem');
  /** Web pages: height of the preview. */
  readonly previewHeight = input('18rem');
  readonly allowOpenInLab = input(true);
  /** Run once when shown (lesson examples opened with Run). */
  readonly autoRun = input(false);
  /** Coding Lab page: lab URL base (organization pages keep their own). */
  readonly labPath = input('/courses/coding-lab');

  /** All checks passed (first time in this session). */
  readonly passedChange = output<boolean>();
  /** The code changed (Coding Lab page projects save it themselves). */
  readonly codeChange = output<string>();

  protected readonly code = signal('');
  protected readonly stdin = signal('');
  protected readonly output = signal<OutputLine[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly results = signal<TestResult[]>([]);
  protected readonly running = signal(false);
  protected readonly hasRun = signal(false);
  protected readonly duration = signal<number | null>(null);
  protected readonly hintsShown = signal(0);
  protected readonly attempts = signal(0);
  protected readonly showSolution = signal(false);
  protected readonly passed = signal(false);
  protected readonly saveState = signal<string | null>(null);

  // ------------------------------------------------------------------
  // Full screen: the panel covers the window (instructions beside the editor
  // on wide screens) and the browser goes full screen where it can.
  // ------------------------------------------------------------------

  private readonly document = inject(DOCUMENT);
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  protected readonly fullscreen = signal(false);
  /** This panel turned on the browser's full screen (and turns it off again). */
  private ownsBrowserFullscreen = false;
  private returnFocus: HTMLElement | null = null;

  /** Exercises have a side area (title, instructions, results, hints) in full screen. */
  private readonly hasSide = computed(() => this.mode() === 'exercise');
  private readonly wideSplit = computed(() => this.fullscreen() && this.hasSide());

  protected readonly panelClass = computed(() => {
    if (!this.fullscreen()) return 'flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white';
    const base = 'fixed inset-0 z-[1000] flex min-w-0 flex-col overscroll-contain bg-white';
    return this.hasSide()
      ? `${base} overflow-y-auto lg:grid lg:grid-cols-[minmax(20rem,28rem)_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden`
      : `${base} overflow-hidden`;
  });
  protected readonly sideTopClass = computed(() =>
    this.wideSplit() ? 'contents lg:col-start-1 lg:row-start-1 lg:block lg:max-h-[55dvh] lg:overflow-y-auto lg:border-r lg:border-slate-200' : 'contents',
  );
  protected readonly sideEndClass = computed(() =>
    this.wideSplit() ? 'contents lg:col-start-1 lg:row-start-2 lg:block lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-slate-200' : 'contents',
  );
  protected readonly mainClass = computed(() =>
    this.wideSplit() ? 'contents lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:flex lg:min-h-0 lg:flex-col' : 'contents',
  );
  protected readonly editorWrapClass = computed(() =>
    this.fullscreen() ? `relative order-4 ${this.isWeb() ? 'min-h-[35dvh]' : 'min-h-[60dvh]'} flex-1 lg:min-h-0` : 'order-4',
  );

  // ------------------------------------------------------------------
  // Web pages: HTML, CSS and JavaScript tabs, and the live preview
  // ------------------------------------------------------------------

  private readonly previewHost = viewChild<ElementRef<HTMLElement>>('previewHost');
  protected readonly isWeb = computed(() => this.exercise().language === 'web');
  protected readonly activeTab = signal<WebTab>('html');
  private readonly webFiles = computed(() => parseWebCode(this.code()));
  /** The tabs the exercise offers (and any the learner's code has). */
  protected readonly webTabs = computed(() => {
    const tabs = new Set([...parseWebCode(this.exercise().starter).tabs, ...this.webFiles().tabs]);
    return WEB_TABS.filter((tab) => tabs.has(tab.value));
  });
  protected readonly editorCode = computed(() => (this.isWeb() ? this.webFiles()[this.activeTab()] : this.code()));
  protected readonly editorLanguage = computed<EditorLanguage>(() => {
    if (!this.isWeb()) return this.exercise().language;
    const tab = this.activeTab();
    return tab === 'js' ? 'javascript' : tab;
  });
  protected readonly editorLabel = computed(() => {
    if (!this.isWeb()) return 'Code editor';
    const tab = this.activeTab();
    return tab === 'html' ? 'HTML editor' : tab === 'css' ? 'CSS editor' : 'JavaScript editor';
  });

  protected onEditorCode(text: string): void {
    if (!this.isWeb()) {
      this.code.set(text);
      return;
    }
    const tab = this.activeTab();
    if (this.webFiles()[tab] === text) return;
    this.code.set(setWebTab(this.code(), tab, text));
  }

  private previewTimer: ReturnType<typeof setTimeout> | null = null;
  /** The code changed during a run: run again when it finishes. */
  private runAgain = false;
  /** Check my code was clicked during a preview update. */
  private checkAgain = false;

  /** Update the preview a moment after the learner stops typing. */
  private schedulePreview(delay = 600): void {
    if (this.previewTimer) clearTimeout(this.previewTimer);
    this.previewTimer = setTimeout(() => {
      this.previewTimer = null;
      if (!this.isWeb()) return;
      if (this.running()) this.runAgain = true;
      else void this.runCode();
    }, delay);
  }

  protected toggleFullscreen(): void {
    if (this.fullscreen()) this.exitFullscreen();
    else this.enterFullscreen();
  }

  private enterFullscreen(): void {
    this.returnFocus = this.document.activeElement as HTMLElement | null;
    this.fullscreen.set(true);
    // The whole page goes full screen (not just the panel) so messages and menus still show.
    const root = this.document.documentElement;
    if (!this.document.fullscreenElement && root.requestFullscreen) {
      root
        .requestFullscreen()
        .then(() => (this.ownsBrowserFullscreen = true))
        .catch(() => undefined); // Not allowed (e.g. iPhone): the panel still fills the window.
    }
    setTimeout(() => this.panel().nativeElement.querySelector<HTMLElement>('.cm-content, textarea')?.focus());
  }

  private exitFullscreen(): void {
    this.fullscreen.set(false);
    if (this.ownsBrowserFullscreen && this.document.fullscreenElement) {
      void this.document.exitFullscreen().catch(() => undefined);
    }
    this.ownsBrowserFullscreen = false;
    setTimeout(() => this.returnFocus?.focus());
  }

  /** Esc leaves full screen (when the browser is full screen, it handles Esc itself). */
  protected onEscape(): void {
    if (this.fullscreen() && !this.document.fullscreenElement) this.exitFullscreen();
  }

  /** The learner left the browser's full screen (Esc or F11): leave the panel's too. */
  private readonly onBrowserFullscreenChange = (): void => {
    if (!this.document.fullscreenElement && this.fullscreen()) {
      this.ownsBrowserFullscreen = false;
      this.exitFullscreen();
    }
  };

  protected readonly printHint = computed(() => CODE_LANGUAGES.find((item) => item.value === this.exercise().language)?.print ?? 'print()');
  protected readonly languageLabel = computed(() => CODE_LANGUAGES.find((item) => item.value === this.exercise().language)?.label ?? 'Code');
  protected readonly instructionsHtml = computed(() => (this.exercise().instructions.trim() ? renderKnowledgeContent(this.exercise().instructions) : ''));
  protected readonly passedCount = computed(() => this.results().filter((result) => result.passed).length);
  protected readonly allPassed = computed(() => this.results().length > 0 && this.results().every((result) => result.passed));

  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private loadedIdentity: string | undefined = undefined;
  private lastSaved = '';

  constructor() {
    // Load the starter code, then the learner's saved work.
    effect(() => {
      const exercise = this.exercise();
      const key = this.saveKey();
      const identity = this.instanceKey() ?? key ?? exercise.starter;
      untracked(() => {
        if (identity === this.loadedIdentity) return;
        this.loadedIdentity = identity;
        this.activeTab.set('html');
        this.code.set(exercise.starter);
        this.lastSaved = exercise.starter;
        this.results.set([]);
        this.output.set([]);
        this.error.set(null);
        this.hasRun.set(false);
        this.hintsShown.set(0);
        this.attempts.set(0);
        this.showSolution.set(false);
        this.passed.set(false);
        if (key) void this.loadSaved(key);
      });
    });

    // Save a moment after the learner stops typing.
    effect(() => {
      const code = this.code();
      untracked(() => {
        this.codeChange.emit(code);
        if (!this.saveKey() || !this.storage.signedIn || code === this.lastSaved) return;
        this.saveState.set('Saving…');
        if (this.saveTimer) clearTimeout(this.saveTimer);
        this.saveTimer = setTimeout(() => void this.save(false), 1500);
      });
    });

    // Web pages: keep the preview up to date.
    effect(() => {
      this.code();
      if (this.isWeb()) untracked(() => this.schedulePreview(this.hasRun() ? 600 : 50));
    });

    afterNextRender(() => {
      if (this.autoRun() && !this.isWeb()) void this.runCode();
    });

    this.document.addEventListener('fullscreenchange', this.onBrowserFullscreenChange);

    inject(DestroyRef).onDestroy(() => {
      this.document.removeEventListener('fullscreenchange', this.onBrowserFullscreenChange);
      if (this.previewTimer) clearTimeout(this.previewTimer);
      if (this.fullscreen()) this.exitFullscreen();
      if (this.saveTimer) {
        clearTimeout(this.saveTimer);
        void this.save(false);
      }
    });
  }

  private async loadSaved(key: string): Promise<void> {
    try {
      const work = await this.storage.loadExercise(key);
      if (work && this.saveKey() === key) {
        if (work.code) {
          this.code.set(work.code);
          this.lastSaved = work.code;
        }
        this.passed.set(work.passed);
        if (work.passed) this.passedChange.emit(true);
        this.saveState.set(work.code ? 'Saved' : null);
      }
    } catch (error) {
      this.logger.error('CodeLabComponent', 'Could not load saved code.', error);
    }
  }

  private async save(justPassed: boolean): Promise<void> {
    const key = this.saveKey();
    if (!key || !this.storage.signedIn) return;
    this.saveTimer = null;
    const code = this.code();
    try {
      await this.storage.saveExercise(key, this.exercise().language, code, justPassed, this.passed() && !justPassed);
      this.lastSaved = code;
      this.saveState.set('Saved');
    } catch (error) {
      this.logger.error('CodeLabComponent', 'Could not save the code.', error);
      this.saveState.set('Not saved');
    }
  }

  protected async runCode(withTests = false): Promise<void> {
    if (this.running()) {
      // Web pages update while the learner types: run (or check) again afterwards.
      if (this.isWeb()) {
        if (withTests) this.checkAgain = true;
        else this.runAgain = true;
      }
      return;
    }
    this.running.set(true);
    this.hasRun.set(true);
    this.output.set([]);
    this.error.set(null);
    this.duration.set(null);
    const tests = withTests ? this.exercise().tests : [];
    const result = await this.runner.run(this.exercise().language, this.code(), {
      stdin: this.stdin(),
      tests,
      onOutput: (line) => this.output.update((lines) => [...lines, line]),
      previewHost: this.previewHost()?.nativeElement ?? null,
    });
    this.output.set(result.output);
    this.error.set(result.error);
    this.duration.set(result.durationMs);
    this.running.set(false);
    if (this.checkAgain) {
      this.checkAgain = false;
      this.runAgain = false;
      void this.runCode(true);
    } else if (this.runAgain) {
      this.runAgain = false;
      this.schedulePreview(0);
    }

    if (withTests) {
      this.attempts.update((count) => count + 1);
      this.results.set(result.tests);
      const allPassed = result.tests.length > 0 && result.tests.every((test) => test.passed);
      if (allPassed && !this.passed()) {
        this.passed.set(true);
        this.passedChange.emit(true);
        if (this.saveTimer) clearTimeout(this.saveTimer);
        await this.save(true);
      }
    }
  }

  /** Python takes a few seconds to start: begin when the learner starts working. */
  protected warmUp(): void {
    this.runner.warmUp(this.exercise().language);
  }

  protected check(): void {
    void this.runCode(true);
  }

  protected nextHint(): void {
    this.hintsShown.update((count) => Math.min(this.exercise().hints.length, count + 1));
  }

  protected reset(): void {
    if (this.code() !== this.exercise().starter && !confirm(this.i18n.t('Replace your code with the starting code?'))) {
      return;
    }
    this.code.set(this.exercise().starter);
    this.results.set([]);
  }

  protected useSolution(): void {
    if (confirm(this.i18n.t('Replace your code with this solution?'))) {
      this.code.set(this.exercise().solution);
    }
  }

  protected clearOutput(): void {
    this.output.set([]);
    this.error.set(null);
    this.hasRun.set(false);
  }

  protected openInLab(): void {
    void this.router.navigateByUrl(this.labPath(), {
      state: { codeLab: { language: this.exercise().language, code: this.code(), name: this.exercise().title } },
    });
  }
}
