import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { MessagePart, cutBlocks, formatMessage, pathInZebron } from './text-format';

/**
 * Text with working links (web, email, phone) and simple formatting
 * (text-format.ts), for chat messages and RondConnect posts. Links to this
 * Zebron site open in the app; others open in a new tab. Text is bound as
 * text, never as HTML. Size, line height and colour come from the element
 * around it.
 *
 * The inline template is on one line on purpose: spaces between pieces are
 * shown (whitespace-pre-wrap).
 */
@Component({
  selector: 'app-formatted-text',
  standalone: true,
  imports: [NgTemplateOutlet, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  styles: `
    .line { white-space: pre-wrap; overflow-wrap: anywhere; margin: 0; font-size: inherit; line-height: inherit; }
    a { color: inherit; text-decoration: underline; text-underline-offset: 2px; }
    a.theirs { color: var(--text-color-brand); }
    /* Taller to tap, without moving the lines. */
    a.named { padding-block: 5px; }
    .away { display: inline-block; width: 0.75em; height: 0.75em; margin-left: 0.2em; vertical-align: baseline; }
    a:hover { text-decoration-thickness: 2px; }
    a:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; border-radius: 2px; }
    code, pre { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13px; background: color-mix(in srgb, currentColor 10%, transparent); border-radius: 4px; }
    .mine code, .mine pre { background: rgb(0 0 0 / 0.22); }
    code { padding: 1px 4px; }
    pre { white-space: pre-wrap; overflow-wrap: anywhere; padding: 6px 8px; margin: 4px 0; }
    .quote { border-left: 3px solid currentColor; padding-left: 8px; opacity: 0.85; }
    .item { display: flex; gap: 6px; }
    .item > span:first-child { flex: none; }
    .item > span:last-child { min-width: 0; }
  `,
  template: `
    <div [class.mine]="onColour()">
      @for (block of blocks(); track $index) {
        @switch (block.kind) {
          @case ('code') {
            <pre>{{ block.parts[0].text }}</pre>
          }
          @case ('quote') {
            <p class="line quote"><ng-container [ngTemplateOutlet]="pieces" [ngTemplateOutletContext]="{ $implicit: block.parts }" /></p>
          }
          @case ('text') {
            <p class="line">@if (block.parts.length) {<ng-container [ngTemplateOutlet]="pieces" [ngTemplateOutletContext]="{ $implicit: block.parts }" />} @else {<br />}</p>
          }
          @default {
            <p class="line item"><span>{{ block.marker ?? '•' }}</span><span><ng-container [ngTemplateOutlet]="pieces" [ngTemplateOutletContext]="{ $implicit: block.parts }" /></span></p>
          }
        }
      }
    </div>
    <ng-template #pieces let-parts>@for (part of parts; track $index) {@if (part.href) {<a [href]="part.href" [class.theirs]="!onColour()" [class.named]="markdownLinks()" [class.font-bold]="part.bold" [class.italic]="part.italic" [attr.title]="part.href" [attr.target]="newTab(part.href) ? '_blank' : null" rel="noopener noreferrer nofollow ugc" (click)="open($event, part.href)">{{ part.text }}@if (markdownLinks() && newTab(part.href)) {<svg class="away" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4.5 2H2v8h8V7.5M7 1.5h3.5V5M10.2 1.8 5.5 6.5" /></svg><span class="sr-only"> ({{ 'opens in a new tab' | t }})</span>}</a>} @else if (part.code) {<code>{{ part.text }}</code>} @else {<span [class.font-bold]="part.bold" [class.italic]="part.italic" [style.text-decoration-line]="decoration(part)">{{ part.text }}</span>}}</ng-template>
  `,
})
export class FormattedTextComponent {
  private readonly router = inject(Router);

  readonly text = input.required<string>();
  /** White text on a coloured background: links keep the text's colour. */
  readonly onColour = input(false);
  /** Read ++text++ as underlined (posts). */
  readonly underline = input(false);
  /** Read [label](address) and Zebron pages (/resources) as links, and mark other sites (the help assistant). */
  readonly markdownLinks = input(false);
  /** Only these addresses become links (collectLinks()); null: any safe address. */
  readonly onlyLinks = input<ReadonlyMap<string, string> | null>(null);
  /** Cut after this many visible characters (the feed's preview); 0 shows all. */
  readonly maxLength = input(0);

  protected readonly blocks = computed(() => {
    const blocks = formatMessage(this.text(), { underline: this.underline(), markdownLinks: this.markdownLinks(), onlyLinks: this.onlyLinks() });
    return this.maxLength() > 0 ? cutBlocks(blocks, this.maxLength()) : blocks;
  });

  protected decoration(part: MessagePart): string | null {
    return [part.underline ? 'underline' : '', part.strike ? 'line-through' : ''].filter(Boolean).join(' ') || null;
  }

  protected newTab(href: string): boolean {
    return href.startsWith('http') && pathInZebron(href, location.origin) === null;
  }

  protected open(event: MouseEvent, href: string): void {
    const path = href.startsWith('/') ? href : pathInZebron(href, location.origin);
    if (path === null || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void this.router.navigateByUrl(path);
  }
}
