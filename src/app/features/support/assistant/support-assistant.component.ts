import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions } from '../../../core/services/firebase-config';
import { HelpAssistantSettingsService } from '../../../core/services/help-assistant-settings.service';
import { DEFAULT_HELP_ASSISTANT_SETTINGS } from '../../../core/models/help-assistant-settings.model';
import { AuthService } from '../../../core/services/auth.service';
import { PersonalizationService } from '../../../core/services/personalization.service';
import { CountryService } from '../../../core/country/country.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { AssistantVisibilityService } from '../../../core/services/assistant-visibility.service';
import { AssistantIconComponent } from './assistant-icon.component';
import { FormattedTextComponent } from '../../../shared/text-format/formatted-text.component';
import { collectLinks, withoutAdminPages } from '../../../shared/text-format/text-format';

/** Call / Directions / Website / Apply buttons for a resource, program or job. */
interface AssistantCard {
  type: 'resource' | 'program' | 'job';
  badges: string[];
  place: string;
  phone: string | null;
  website: string | null;
  applyUrl: string | null;
  mapsQuery: string | null;
}

interface Citation {
  number: number;
  id: string;
  kind: 'platform_article' | 'organization_article' | 'guide' | 'profile' | 'resource' | 'program' | 'job' | 'topic' | 'blog' | 'safety';
  title: string;
  link: string | null;
  excerpt: string;
  content: string;
  card?: AssistantCard | null;
}

/** How many action cards show under one answer. */
const MAX_CARDS = 3;

interface AssistantReply {
  answer: string;
  mode: 'ai' | 'search';
  citations: Citation[];
  suggestTicket: boolean;
  scope: { organizationName: string | null; role: string | null };
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  reply?: AssistantReply;
}

const NO_LINKS: ReadonlyMap<string, string> = new Map();

const STORAGE_KEY = 'zebron:assistant:';

/**
 * Floating help assistant. Answers come from the server, scoped to the
 * organization in the current page and the person's role there.
 */
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

@Component({
  selector: 'app-support-assistant',
  standalone: true,
  imports: [
    AssistantIconComponent, FormattedTextComponent, TranslatePipe, FormsModule, RouterLink, MatButtonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (settings().enabled) {
    @if (!open() && visibility.hidden()) {
      @if (justHidden()) {
        <p class="fixed bottom-[calc(1.25rem+var(--zb-app-nav-offset,0px))] right-5 z-40 max-w-[16rem] rounded-xl bg-navy px-3 py-2 text-xs text-white shadow-lg" role="status">
          {{ 'Ask for help is hidden. To bring it back: More in the bottom bar on phones, or the footer on computers.' | t }}
        </p>
      }
    } @else if (!open()) {
      <div class="fixed bottom-[calc(1.25rem+var(--zb-app-nav-offset,0px))] right-5 z-40">
      <button
        type="button"
        class="absolute -left-2 -top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow hover:text-navy focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        [attr.aria-label]="'Hide Ask for help' | t"
        [title]="'Hide Ask for help' | t"
        (click)="hideLauncher()"
      >
        <mat-icon class="!flex !h-4 !w-4 items-center justify-center !text-[16px] !leading-4" aria-hidden="true">close</mat-icon>
      </button>
      <button
        type="button"
        class="flex h-14 min-w-14 items-center justify-center gap-2 rounded-full bg-gradient-to-br from-brand to-brand-dark text-white shadow-lg transition-all duration-300 hover:brightness-110 sm:pl-4 sm:pr-5 focus:outline-none focus:ring-4 focus:ring-brand/30"
        [attr.aria-label]="'Open the Zebron help assistant' | t"
        (click)="open.set(true)"
      >
        <app-assistant-icon class="h-9 w-9 sm:h-8 sm:w-8" />
        <span class="hidden font-semibold sm:inline">{{ 'Ask for help' | t }}</span>
      </button>
      </div>
    } @else {
      <section
        class="fixed inset-x-0 bottom-0 z-50 flex h-[85vh] flex-col overflow-hidden rounded-t-2xl border border-gray-200 bg-white shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[36rem] sm:w-[24rem] sm:rounded-2xl"
        role="dialog"
        [attr.aria-label]="'Zebron help assistant' | t"
      >
        <!-- Header -->
        <header class="flex items-center justify-between gap-2 bg-gradient-to-r from-navy to-brand px-4 py-3 text-white">
          <app-assistant-icon class="h-9 w-9" />
          <div class="min-w-0 flex-1">
            <p class="font-semibold">{{ customName() ?? ('Zebron Assistant' | t) }}</p>
            <p class="truncate text-xs text-white/75">
              {{ scopeLabel() | t }}
            </p>
          </div>
          <div class="flex shrink-0 items-center">
            <button mat-icon-button type="button" class="!text-white" [attr.aria-label]="'Start over' | t" [title]="'Start over' | t" (click)="reset()">
              <mat-icon>restart_alt</mat-icon>
            </button>
            <button mat-icon-button type="button" class="!text-white" [attr.aria-label]="'Close assistant' | t" [title]="'Close' | t" (click)="open.set(false)">
              <mat-icon>close</mat-icon>
            </button>
          </div>
        </header>

        <!-- Messages -->
        <div #scroller class="flex-1 space-y-3 overflow-y-auto bg-gray-50 px-4 py-4" aria-live="polite">
          @if (messages().length === 0) {
            <div class="rounded-xl bg-white p-4 text-sm text-gray-700 shadow-sm">
              <p class="font-semibold text-gray-900">{{ 'Hi{0}! How can I help?' | t: [(firstName() ? ' ' + firstName() : '')] }}</p>
              @if (settings().welcomeMessage) {
                <p class="mt-1 whitespace-pre-line text-gray-600">{{ settings().welcomeMessage }}</p>
              } @else {
              <p class="mt-1 text-gray-600">{{ (organizationId() ? 'I can find resources, jobs and training on Zebron, and answer questions about your organization based on what your role can do.' : 'I can find resources, jobs and training near you, and answer questions about Zebron.') | t }}</p>
              }
              <div class="mt-3 flex flex-wrap gap-2">
                @for (suggestion of suggestions(); track suggestion) {
                  <button type="button" class="rounded-full border border-gray-200 px-3 py-1 text-xs text-gray-700 hover:border-brand hover:text-brand" (click)="ask(suggestion)">
                    {{ suggestion | t }}
                  </button>
                }
              </div>
            </div>
          }

          @for (message of messages(); track $index; let messageIndex = $index) {
            @if (message.role === 'user') {
              <div class="flex justify-end">
                <p class="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-brand px-3 py-2 text-sm text-white">{{ message.text }}</p>
              </div>
            } @else {
              <div class="max-w-[95%] rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-sm text-gray-800 shadow-sm">
                <!-- Links: only addresses found in the sources. Zebron pages open in the app (and close the assistant), other sites in a new tab. -->
                <app-formatted-text class="break-words leading-6" [text]="display(message.text)" [markdownLinks]="true" [onlyLinks]="linksOf(message.reply)" (click)="closeForLink($event)" />

                @if (cardsOf(message.reply); as cards) {
                  @if (cards.length) {
                    <ul class="mt-2 space-y-2" [attr.aria-label]="'Suggested places and openings' | t">
                      @for (citation of cards; track citation.id) {
                        <li class="rounded-xl border border-gray-200 bg-gray-50 p-2.5">
                          <a [routerLink]="citation.link" (click)="open.set(false)" class="block text-sm font-semibold leading-snug text-navy hover:text-brand hover:underline">
                            {{ citation.title }}
                          </a>
                          @if (citation.card!.place || citation.card!.badges.length) {
                            <p class="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-gray-500">
                              @if (citation.card!.place) {
                                <span class="inline-flex items-center gap-0.5"><mat-icon class="!h-3.5 !w-3.5 !text-sm" aria-hidden="true">place</mat-icon>{{ citation.card!.place }}</span>
                              }
                              @for (badge of citation.card!.badges; track badge) {
                                <span class="rounded-full bg-brand-soft px-1.5 py-px font-semibold text-brand">{{ badge | t }}</span>
                              }
                            </p>
                          }
                          <div class="mt-2 flex flex-wrap gap-1.5">
                            @if (citation.card!.phone) {
                              <a [href]="'tel:' + citation.card!.phone" class="inline-flex items-center gap-1 rounded-lg bg-brand px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-700">
                                <mat-icon class="!h-4 !w-4 !text-base" aria-hidden="true">call</mat-icon>{{ 'Call' | t }}
                              </a>
                            }
                            @if (citation.card!.mapsQuery) {
                              <a [href]="directions(citation.card!.mapsQuery)" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 rounded-lg border border-brand/30 bg-white px-2.5 py-1 text-xs font-semibold text-brand hover:bg-teal-50">
                                <mat-icon class="!h-4 !w-4 !text-base" aria-hidden="true">directions</mat-icon>{{ 'Directions' | t }}
                              </a>
                            }
                            @if (citation.card!.applyUrl) {
                              <a [href]="citation.card!.applyUrl" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 rounded-lg border border-brand/30 bg-white px-2.5 py-1 text-xs font-semibold text-brand hover:bg-teal-50">
                                <mat-icon class="!h-4 !w-4 !text-base" aria-hidden="true">how_to_reg</mat-icon>{{ 'Apply##for' | t }}
                              </a>
                            } @else if (citation.card!.website) {
                              <a [href]="citation.card!.website" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 rounded-lg border border-brand/30 bg-white px-2.5 py-1 text-xs font-semibold text-brand hover:bg-teal-50">
                                <mat-icon class="!h-4 !w-4 !text-base" aria-hidden="true">language</mat-icon>{{ 'Website' | t }}
                              </a>
                            }
                            <a [routerLink]="citation.link" (click)="open.set(false)" class="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-100">
                              {{ 'Details' | t }}<mat-icon class="!h-4 !w-4 !text-base" aria-hidden="true">arrow_forward</mat-icon>
                            </a>
                          </div>
                        </li>
                      }
                    </ul>
                  }
                }

                @if (message.reply?.citations?.length) {
                  <div class="mt-2 border-t border-gray-100 pt-2">
                    <p class="text-[11px] font-semibold uppercase tracking-wider text-gray-500">{{ 'Sources' | t }}</p>
                    <ul class="mt-1 space-y-1">
                      @for (citation of message.reply!.citations; track citation.id) {
                        <li>
                          <button type="button" class="flex w-full items-start gap-1.5 rounded px-1 py-0.5 text-left text-xs text-brand hover:bg-teal-50"
                            [attr.aria-expanded]="expanded() === messageIndex + ':' + citation.id"
                            (click)="toggle(messageIndex + ':' + citation.id)">
                            <span class="font-semibold">[{{ citation.number }}]</span>
                            <span class="flex-1">{{ citation.title }}</span>
                            <span class="shrink-0 text-gray-600">{{ kindLabel(citation.kind) | t }}</span>
                          </button>
                          @if (expanded() === messageIndex + ':' + citation.id) {
                            <div class="mt-1 max-h-60 overflow-y-auto rounded-lg bg-gray-50 p-2 text-xs leading-5 text-gray-700">
                              <app-formatted-text [text]="citation.content || citation.excerpt" [markdownLinks]="true" [onlyLinks]="linksOf(message.reply)" (click)="closeForLink($event)" />
                              @if (citation.link) {
                                <a [routerLink]="citation.link.split('?')[0]" [queryParams]="queryOf(citation.link)" class="mt-2 inline-flex items-center gap-1 font-semibold text-brand hover:underline" (click)="open.set(false)">
                                  {{ 'Open page' | t }}
                                  <mat-icon class="!h-3.5 !w-3.5 !text-sm">arrow_forward</mat-icon>
                                </a>
                              }
                            </div>
                          }
                        </li>
                      }
                    </ul>
                  </div>
                }

                @if (message.reply?.suggestTicket) {
                  <button type="button" class="mt-2 inline-flex items-center gap-1 rounded-lg border border-brand/30 px-2.5 py-1 text-xs font-semibold text-brand hover:bg-teal-50" (click)="openTicket()">
                    <mat-icon class="!h-4 !w-4 !text-base">confirmation_number</mat-icon>
                    {{ 'Still stuck? Open a support ticket' | t }}
                  </button>
                }

                @if (message.reply?.mode === 'search') {
                  <p class="mt-2 text-[11px] text-gray-600">{{ 'Matched from Zebron.' | t }}</p>
                }
              </div>
            }
          }

          @if (thinking()) {
            <div class="inline-flex items-center gap-1 rounded-2xl bg-white px-3 py-2 shadow-sm" [attr.aria-label]="'Thinking' | t">
              <span class="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:-0.3s]"></span>
              <span class="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:-0.15s]"></span>
              <span class="h-2 w-2 animate-bounce rounded-full bg-gray-400"></span>
            </div>
          }

          @if (error()) {
            <p class="rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-800" role="alert">{{ error() | t }}</p>
          }
        </div>

        <!-- Input -->
        <form class="flex items-end gap-2 border-t border-gray-200 bg-white p-3" (ngSubmit)="ask(draft())">
          <textarea
            #input
            rows="1"
            maxlength="1000"
            class="max-h-28 min-h-10 flex-1 resize-none rounded-xl border border-gray-300 px-3 py-2 text-base focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 sm:text-sm"
            [placeholder]="'Ask a question…' | t"
            [attr.aria-label]="'Your question' | t"
            [ngModel]="draft()"
            (ngModelChange)="draft.set($event)"
            name="question"
            (keydown.enter)="onEnter($event)"
          ></textarea>
          <button mat-icon-button type="submit" class="!bg-brand !text-white" [attr.aria-label]="'Send' | t" [disabled]="thinking() || !draft().trim()">
            <mat-icon>send</mat-icon>
          </button>
        </form>

        <p class="bg-white px-3 pb-2 text-[10px] text-gray-600">
          {{ 'AI answers can be wrong. Check the sources, and open a ticket for anything urgent.' | t }}
        </p>
      </section>
    }
    }
  `,
})
export class SupportAssistantComponent {
  /** Organization from the current page, if any. */
  readonly organizationId = input<string | null>(null);
  readonly firstName = input<string | null>(null);

  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly personalization = inject(PersonalizationService);
  private readonly country = inject(CountryService);
  private readonly i18n = inject(I18nService);
  protected readonly visibility = inject(AssistantVisibilityService);
  /** The note after hiding shows for a few seconds. */
  protected readonly justHidden = signal(false);
  private readonly openWhenShown = effect(() => {
    if (this.visibility.openRequested() > 0) untracked(() => this.open.set(true));
  });

  protected hideLauncher(): void {
    this.visibility.hide();
    this.justHidden.set(true);
    setTimeout(() => this.justHidden.set(false), 8000);
  }
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  private readonly assistantSettings = inject(HelpAssistantSettingsService);

  /** On/off switch, name, welcome text and suggestions from Admin → Configuration → Help assistant. */
  protected readonly settings = this.assistantSettings.settings;

  protected readonly suggestions = computed(() => this.settings().suggestions);

  /** A name set by Zebron admins; the standard name is translated instead. */
  protected readonly customName = computed(() => {
    const name = this.settings().assistantName;
    return name && name !== DEFAULT_HELP_ASSISTANT_SETTINGS.assistantName ? name : null;
  });

  protected readonly open = signal(false);
  protected readonly messages = signal<ChatMessage[]>([]);
  protected readonly thinking = signal(false);
  protected readonly error = signal('');
  protected readonly expanded = signal<string | null>(null);
  protected readonly lastScope = signal<AssistantReply['scope'] | null>(null);

  /** The question being typed; a signal so the box clears as soon as it is sent. */
  protected readonly draft = signal('');

  protected readonly scopeLabel = computed(() => {
    const scope = this.lastScope();

    if (scope?.organizationName) {
      return `${scope.organizationName}${scope.role ? ' · ' + scope.role : ''}`;
    }

    return this.organizationId() ? 'Your organization' : 'Zebron help';
  });

  constructor() {
    // Browser only: settings are public, so this works signed out too.
    if (typeof window !== 'undefined') {
      void this.assistantSettings.load();
    }

    // A separate conversation per organization, kept for this browser tab.
    effect(() => {
      const key = STORAGE_KEY + (this.organizationId() ?? 'none');

      try {
        const saved = sessionStorage.getItem(key);
        this.messages.set(saved ? (JSON.parse(saved) as ChatMessage[]) : []);
      } catch {
        this.messages.set([]);
      }

      this.lastScope.set(null);
    });

    effect(() => {
      const messages = this.messages();
      const key = STORAGE_KEY + (this.organizationId() ?? 'none');

      try {
        sessionStorage.setItem(key, JSON.stringify(messages.slice(-20)));
      } catch {
        // Storage unavailable; the conversation lasts until reload.
      }

      queueMicrotask(() => {
        const element = this.scroller()?.nativeElement;
        if (element) {
          element.scrollTop = element.scrollHeight;
        }
      });
    });
  }

  protected onEnter(event: Event): void {
    const keyboard = event as KeyboardEvent;

    if (!keyboard.shiftKey) {
      keyboard.preventDefault();
      void this.ask(this.draft());
    }
  }

  protected async ask(text: string): Promise<void> {
    const question = text.trim();

    if (!question || this.thinking()) {
      return;
    }

    const history = this.messages().map((message) => ({ role: message.role, text: message.text }));

    this.messages.update((messages) => [...messages, { role: 'user', text: question }]);
    this.draft.set('');
    this.thinking.set(true);
    this.error.set('');

    try {
      const callable = httpsCallable<
        {
          question: string;
          organizationId: string | null;
          history: Array<{ role: string; text: string }>;
          locationId: string | null;
          page: string;
          country: string;
          language: string;
        },
        AssistantReply
      >(firebaseFunctions, 'askSupportAssistant');

      const result = await callable({
        question,
        organizationId: this.organizationId(),
        history,
        // The area chosen in the location picker, to favour nearby results.
        locationId: this.personalization.preferences().locationId ?? null,
        page: this.router.url.split('?')[0].slice(0, 200),
        // Emergency numbers and how Zebron is described follow the country (country profiles).
        country: this.country.country(),
        language: this.i18n.language(),
      });

      this.lastScope.set(result.data.scope);
      this.messages.update((messages) => [...messages, { role: 'assistant', text: result.data.answer, reply: result.data }]);
    } catch (error) {
      const message = error instanceof Error ? error.message : '';

      this.error.set(
        !message || /^internal$/i.test(message)
          ? 'The assistant is not available right now. Try again shortly, or open a support ticket.'
          : message,
      );
    } finally {
      this.thinking.set(false);
    }
  }

  protected reset(): void {
    this.messages.set([]);
    this.error.set('');
    this.expanded.set(null);
  }

  protected toggle(key: string): void {
    this.expanded.set(this.expanded() === key ? null : key);
  }

  /** Light cleanup of model formatting for plain-text display. */
  /** A link to a Zebron page was clicked: the page opens, so the assistant gets out of the way. */
  protected closeForLink(event: MouseEvent): void {
    const link = (event.target as HTMLElement | null)?.closest('a');
    if (link && !link.target && !link.href.startsWith('mailto:') && !link.href.startsWith('tel:')) this.open.set(false);
  }

  protected display(text: string): string {
    return text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^\s*[*-]\s+/gm, '• ').replace(/^#+\s*/gm, '');
  }

  protected kindLabel(kind: Citation['kind']): string {
    const labels: Partial<Record<Citation['kind'], string>> = {
      profile: 'Your account',
      organization_article: 'Your org',
      guide: 'Guide',
      resource: 'Resource',
      program: 'Bootcamp',
      job: 'Job',
      topic: 'Topic',
      blog: 'Blog',
      safety: 'Urgent help',
    };
    return labels[kind] ?? 'Zebron';
  }

  private readonly links = new WeakMap<AssistantReply, { all: ReadonlyMap<string, string>; member: ReadonlyMap<string, string> }>();

  /**
   * The addresses in an answer's sources: anything else the answer writes stays plain text.
   * Pages under /admin are links for Zebron administrators only.
   */
  protected linksOf(reply: AssistantReply | undefined): ReadonlyMap<string, string> {
    if (!reply) return NO_LINKS;
    let links = this.links.get(reply);
    if (!links) {
      const sources = reply.citations ?? [];
      const all = collectLinks(
        sources.map((source) => source.content || source.excerpt),
        sources.flatMap(({ link, card }) => [link, card?.website, card?.applyUrl, card?.phone ? `tel:${card.phone}` : null]),
      );
      links = { all, member: withoutAdminPages(all) };
      this.links.set(reply, links);
    }
    return this.auth.isAdmin ? links.all : links.member;
  }

  /** Resources, programs and jobs the answer points to, shown as action cards. */
  protected cardsOf(reply: AssistantReply | undefined): Citation[] {
    return (reply?.citations ?? []).filter((citation) => !!citation.card && !!citation.link).slice(0, MAX_CARDS);
  }

  protected directions(query: string): string {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

  protected queryOf(link: string): Record<string, string> | null {
    const search = link.split('?')[1];
    return search ? Object.fromEntries(new URLSearchParams(search)) : null;
  }

  /** Opens Help & Support with the conversation as the ticket details. */
  protected openTicket(): void {
    const lastQuestion = [...this.messages()].reverse().find((message) => message.role === 'user')?.text ?? '';
    const transcript = this.messages()
      .slice(-6)
      .map((message) => `${message.role === 'user' ? 'Me' : 'Assistant'}: ${message.text}`)
      .join('\n\n')
      .slice(0, 1500);

    this.open.set(false);

    void this.router.navigate(['/support'], {
      queryParams: {
        ...(this.organizationId() ? { organizationId: this.organizationId() } : {}),
        subject: lastQuestion.slice(0, 140),
        details: `${lastQuestion}\n\n--- Conversation with the assistant ---\n${transcript}`,
        from: typeof window !== 'undefined' ? window.location.pathname : undefined,
      },
    });
  }
}
