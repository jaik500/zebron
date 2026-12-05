import { ChangeDetectionStrategy, Component, computed, inject, input, model, output, signal } from '@angular/core';

import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions } from '../../../../../core/services/firebase-config';
import { I18nService } from '../../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../../core/i18n/translate.pipe';

/**
 * Shared mailbox popups for the admin Inbox (contact-mailbox) and Sent
 * (sent-email) pages, so both look and behave exactly the same:
 *
 * - <app-mail-reader>: read one email (toolbar, subject, sender, body,
 *   footer actions, print).
 * - <app-mail-composer>: write a new email, reply or forward.
 *
 * Both are presentational: the page owns the data and the actions.
 * They are also used by the organization mailbox, which turns on the
 * optional extras (formatted HTML, mark unread, Cc, projected content).
 */

export type MailBadgeTone = 'new' | 'read' | 'archived' | 'neutral';

const BADGE_CLASSES: Record<MailBadgeTone, string> = {
  new: 'bg-blue-50 text-blue-700',
  read: 'bg-emerald-50 text-emerald-700',
  archived: 'bg-slate-100 text-slate-600',
  neutral: 'bg-slate-100 text-slate-600',
};

// =====================================================================
// READER
// =====================================================================

/** One file of a received email (stored by receiveInboundEmail). */
export interface MailAttachment {
  id?: string;
  filename?: string;
  content_type?: string;
  size?: number;
}

/**
 * The files attached to a received email. Clicking one asks
 * getMailAttachmentUrl (functions/src/mail-attachments.ts) for a fresh link
 * and opens it in a new tab: the browser shows it (PDF, images, text) or
 * downloads it.
 */
@Component({
  selector: 'app-mail-attachments',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, TranslatePipe],
  template: `
    @if (files().length) {
      <div class="mt-5 border-t border-slate-100 pt-4">
        <p class="text-xs font-medium text-slate-500">{{ 'Attachments' | t }} ({{ files().length }})</p>
        <ul class="mt-2 flex flex-wrap gap-2">
          @for (file of files(); track $index) {
            <li>
              <button
                type="button"
                (click)="open(file)"
                [disabled]="!file.id || opening() === file.id"
                class="inline-flex max-w-72 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-left text-xs text-slate-700 transition hover:border-[#007979] hover:text-[#007979] disabled:opacity-60"
                [title]="'Open or download {0}' | t: [file.filename || 'attachment']"
              >
                <mat-icon class="!h-4 !w-4 shrink-0 !text-base">{{ opening() === file.id ? 'hourglass_top' : icon(file) }}</mat-icon>
                <span class="truncate">{{ file.filename || ('Attachment' | t) }}</span>
                @if (file.size) {
                  <span class="shrink-0 text-slate-400">{{ size(file.size) }}</span>
                }
              </button>
            </li>
          }
        </ul>
        @if (error()) {
          <p class="mt-2 text-xs text-red-600" role="alert">{{ error()! | t }}</p>
        }
      </div>
    }
  `,
})
export class MailAttachmentsComponent {
  readonly attachments = input<unknown>([]);
  readonly messageId = input.required<string>();
  /** Organization mailbox only; empty for the platform mailbox. */
  readonly organizationId = input('');
  readonly mailboxId = input('main');

  protected readonly opening = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  protected readonly files = computed<MailAttachment[]>(() => {
    const value = this.attachments();
    if (Array.isArray(value)) return value;
    const data = (value as { data?: unknown } | null)?.data;
    return Array.isArray(data) ? data : [];
  });

  protected icon(file: MailAttachment): string {
    const type = file.content_type ?? '';
    if (type.startsWith('image/')) return 'image';
    if (type === 'application/pdf') return 'picture_as_pdf';
    return 'attach_file';
  }

  protected size(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  async open(file: MailAttachment): Promise<void> {
    if (!file.id || typeof window === 'undefined') return;
    this.error.set(null);
    this.opening.set(file.id);
    // Open the tab now, while the click still counts, then point it at the file.
    const tab = window.open('', '_blank');
    try {
      const call = httpsCallable<
        { messageId: string; attachmentId: string; organizationId?: string; mailboxId?: string },
        { url: string }
      >(firebaseFunctions, 'getMailAttachmentUrl');
      const { url } = (
        await call({
          messageId: this.messageId(),
          attachmentId: file.id,
          ...(this.organizationId() ? { organizationId: this.organizationId(), mailboxId: this.mailboxId() } : {}),
        })
      ).data;
      if (tab) {
        tab.opener = null;
        tab.location.href = url;
      } else {
        window.location.assign(url);
      }
    } catch (error) {
      tab?.close();
      console.error('[MailAttachments] Opening failed:', error);
      const message = (error as { message?: string })?.message;
      this.error.set(message && !message.startsWith('internal') ? message : 'The attachment could not be opened. Please try again.');
    } finally {
      this.opening.set(null);
    }
  }
}

/** A message body that is HTML rather than text. */
const LOOKS_LIKE_HTML = /<(html|body|div|p|br|a|b|strong|em|table|span)\b[^>]*>/i;

/**
 * The HTML to show for an email: its html field, or the body when the body is
 * itself HTML (emails with only an HTML part store it as the message).
 */
export function emailHtml(html: string | undefined, body: string | undefined): string {
  const h = (html ?? '').trim();
  if (h) return h;
  const text = (body ?? '').trim();
  return LOOKS_LIKE_HTML.test(text) ? text : '';
}

/** The document for the sandboxed email frame: readable styles, links open in a new tab. */
export function emailFrameDocument(html: string): string {
  return (
    '<base target="_blank"><style>body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:15px;line-height:1.6;color:#1e293b;margin:12px;word-wrap:break-word}a{color:#007979}img{max-width:100%;height:auto}</style>' +
    html
  );
}

/** A body as text: unchanged when it is text, the text of the HTML when it is HTML. */
export function emailPlainText(body: string | undefined): string {
  const value = body ?? '';
  if (!LOOKS_LIKE_HTML.test(value) || typeof DOMParser === 'undefined') return value;
  const text = new DOMParser().parseFromString(
    value.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|tr|h[1-6]|li)>/gi, '$&\n'),
    'text/html',
  ).body.textContent;
  return (text ?? value).replace(/\n{3,}/g, '\n\n').trim();
}

@Component({
  selector: 'app-mail-reader',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'closed.emit()' },
  imports: [MatIconModule, TranslatePipe],
  template: `
    <div
      [class]="'fixed inset-0 z-50 flex items-stretch justify-center bg-slate-900/60 backdrop-blur-[2px] ' + (maximized() ? '' : 'sm:items-center sm:p-6')"
      (click)="closed.emit()"
    >
      <section
        [class]="'flex h-[100dvh] w-full flex-col overflow-hidden bg-white shadow-2xl ' + (maximized() ? '' : 'max-w-4xl sm:h-[88vh] sm:rounded-2xl')"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mail-reader-subject"
        (click)="$event.stopPropagation()"
      >
        <!-- Toolbar -->
        <div class="flex shrink-0 items-center gap-1 bg-gradient-to-r from-[#007979] via-[#00706f] to-[#2a835f] px-3 py-2 sm:px-5">
          <button type="button" (click)="closed.emit()" class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60" [attr.aria-label]="'Back' | t" [title]="'Back' | t">
            <mat-icon class="!m-0 !h-[18px] !w-[18px] !text-[18px]">arrow_back</mat-icon>
          </button>

          @if (showArchive() || showDelete() || showMarkUnread()) {
            <span class="mx-1 h-5 w-px bg-white/30" aria-hidden="true"></span>
          }

          @if (showArchive()) {
            @if (archived()) {
              <button type="button" (click)="unarchive.emit()" class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60" [attr.aria-label]="'Move to inbox' | t" [title]="'Move to inbox' | t">
                <mat-icon class="!m-0 !h-[18px] !w-[18px] !text-[18px]">unarchive</mat-icon>
              </button>
            } @else {
              <button type="button" (click)="archive.emit()" class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60" [attr.aria-label]="'Archive' | t" [title]="'Archive' | t">
                <mat-icon class="!m-0 !h-[18px] !w-[18px] !text-[18px]">archive</mat-icon>
              </button>
            }
          }

          @if (showMarkUnread()) {
            <button type="button" (click)="markUnread.emit()" class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60" [attr.aria-label]="'Mark as unread' | t" [title]="'Mark as unread' | t">
              <mat-icon class="!m-0 !h-[18px] !w-[18px] !text-[18px]">mark_email_unread</mat-icon>
            </button>
          }

          @if (showDelete()) {
            <button type="button" (click)="delete.emit()" class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60" [attr.aria-label]="'Delete' | t" [title]="'Delete' | t">
              <mat-icon class="!m-0 !h-[18px] !w-[18px] !text-[18px]">delete</mat-icon>
            </button>
          }

          <div class="ml-auto flex items-center gap-1">
            @if (showStar()) {
              <button type="button" (click)="star.emit(!starred())" [attr.aria-pressed]="starred()" class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60" [attr.aria-label]="(starred() ? 'Remove from Important' : 'Mark as important') | t" [title]="(starred() ? 'Remove from Important' : 'Mark as important') | t">
                <mat-icon [class]="'!m-0 !h-[18px] !w-[18px] !text-[18px] ' + (starred() ? '!text-amber-300' : '')">{{ starred() ? 'star' : 'star_border' }}</mat-icon>
              </button>
            }
            <button type="button" (click)="maximized.set(!maximized())" [attr.aria-pressed]="maximized()" class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60" [attr.aria-label]="(maximized() ? 'Exit full screen' : 'Full screen') | t" [title]="(maximized() ? 'Exit full screen' : 'Full screen') | t">
              <mat-icon class="!m-0 !h-[18px] !w-[18px] !text-[18px]">{{ maximized() ? 'close_fullscreen' : 'open_in_full' }}</mat-icon>
            </button>
            <button type="button" (click)="print()" class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60" [attr.aria-label]="'Print' | t" [title]="'Print' | t">
              <mat-icon class="!m-0 !h-[18px] !w-[18px] !text-[18px]">print</mat-icon>
            </button>
            <button type="button" (click)="closed.emit()" class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60" [attr.aria-label]="'Close' | t" [title]="'Close' | t">
              <mat-icon class="!m-0 !h-[18px] !w-[18px] !text-[18px]">close</mat-icon>
            </button>
          </div>
        </div>

        <!-- Message -->
        <div class="min-h-0 flex-1 overflow-y-auto">
          <div [class]="'px-5 pb-8 pt-6 sm:px-10 ' + (maximized() ? 'mx-auto max-w-6xl' : '')">
            <div class="flex flex-wrap items-start gap-x-3 gap-y-2">
              <h2 id="mail-reader-subject" class="min-w-0 flex-1 break-words text-xl font-semibold leading-snug text-slate-900 sm:text-2xl">
                {{ subject() || ('(No subject)' | t) }}
              </h2>
              @if (badge()) {
                <span [class]="'mt-1 shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ' + badgeClass()">
                  {{ badge()! | t }}
                </span>
              }
            </div>

            <div class="mt-6 flex items-start gap-3">
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#007979] text-base font-semibold text-white" aria-hidden="true">
                {{ initial() }}
              </span>
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                  <p class="min-w-0 truncate text-sm text-slate-900">
                    <span class="font-semibold">{{ fromName() || fromEmail() }}</span>
                    @if (fromName() && fromEmail() && fromName() !== fromEmail()) {
                      <span class="text-slate-500">&lt;{{ fromEmail() }}&gt;</span>
                    }
                  </p>
                  <p class="shrink-0 text-xs text-slate-500">{{ date() }}</p>
                </div>
                <p class="mt-0.5 truncate text-xs text-slate-500">{{ 'to {0}' | t: [to()] }}</p>
              </div>
            </div>

            @if (htmlContent()) {
              <div class="mt-5 flex gap-1 sm:pl-[52px]" role="group" [attr.aria-label]="'Message format' | t">
                <button type="button" (click)="formatted.set(true)" [attr.aria-pressed]="formatted()" [class]="formatted() ? 'h-7 rounded-md bg-slate-100 px-2.5 text-xs font-semibold text-slate-900' : 'h-7 rounded-md px-2.5 text-xs font-medium text-slate-500 hover:bg-slate-50'">{{ 'Formatted' | t }}</button>
                <button type="button" (click)="formatted.set(false)" [attr.aria-pressed]="!formatted()" [class]="formatted() ? 'h-7 rounded-md px-2.5 text-xs font-medium text-slate-500 hover:bg-slate-50' : 'h-7 rounded-md bg-slate-100 px-2.5 text-xs font-semibold text-slate-900'">{{ 'Plain text' | t }}</button>
              </div>
            }

            @if (htmlContent() && formatted()) {
              <!-- Sandboxed: no scripts and no access to this app; links open in a new tab. -->
              <iframe
                [title]="'Email content' | t"
                sandbox="allow-popups allow-popups-to-escape-sandbox"
                referrerpolicy="no-referrer"
                [class]="'mt-3 w-full rounded-lg border border-slate-200 bg-white sm:ml-[52px] sm:w-[calc(100%-52px)] ' + (maximized() ? 'h-[calc(100dvh-16rem)]' : 'h-[55vh]')"
                [srcdoc]="frameDocument()"
              ></iframe>
            } @else {
              <div class="mt-6 whitespace-pre-wrap break-words text-[15px] leading-7 text-slate-800 sm:pl-[52px]">{{ plainBody() }}</div>
            }

            <!-- Extras from the page: attachments, reply status... -->
            <div class="sm:pl-[52px]"><ng-content /></div>
          </div>
        </div>

        <!-- Footer actions -->
        <div class="flex shrink-0 items-center gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
          @if (showReply()) {
            <button type="button" (click)="reply.emit()" class="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#007979] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#006666]">
              <mat-icon class="!m-0 !h-[18px] !w-[18px] !text-[18px]">reply</mat-icon>
              {{ 'Reply' | t }}
            </button>
          }
          @if (showForward()) {
          <button
            type="button"
            (click)="forward.emit()"
            [class]="showReply()
              ? 'inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50'
              : 'inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#007979] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#006666]'"
          >
            <mat-icon class="!m-0 !h-[18px] !w-[18px] !text-[18px]">{{ forwardIcon() }}</mat-icon>
            {{ forwardLabel() | t }}
          </button>
          }
          <button type="button" (click)="closed.emit()" class="ml-auto inline-flex h-9 items-center rounded-lg px-4 text-sm font-semibold text-slate-600 transition hover:bg-slate-100">
            {{ 'Close' | t }}
          </button>
        </div>
      </section>
    </div>
  `,
})
export class MailReaderComponent {
  readonly subject = input('');
  readonly fromName = input('');
  readonly fromEmail = input('');
  readonly to = input('Zebron');
  readonly date = input('');
  readonly body = input('');

  /** Small label beside the subject (status or type). */
  readonly badge = input<string | null>(null);
  readonly badgeTone = input<MailBadgeTone>('neutral');

  /** Label for the print page band, e.g. "Contact message". */
  readonly printLabel = input('Email');

  readonly showReply = input(false);
  readonly showArchive = input(false);
  readonly archived = input(false);
  readonly showDelete = input(true);
  readonly showMarkUnread = input(false);
  readonly showForward = input(true);
  readonly forwardLabel = input('Forward');
  readonly forwardIcon = input('forward');

  /** Optional HTML version, shown sandboxed with a Formatted / Plain text switch. */
  readonly html = input('');

  /** Star (Important) button in the toolbar. */
  readonly showStar = input(false);
  readonly starred = input(false);

  readonly closed = output<void>();
  readonly star = output<boolean>();
  readonly reply = output<void>();
  readonly forward = output<void>();
  readonly archive = output<void>();
  readonly unarchive = output<void>();
  readonly delete = output<void>();
  readonly markUnread = output<void>();

  private readonly i18n = inject(I18nService);

  /** Formatted (HTML) view first when the email has one. */
  protected readonly formatted = signal(true);

  /** Full-window view (toolbar button). */
  protected readonly maximized = signal(false);

  protected readonly htmlContent = computed(() => emailHtml(this.html(), this.body()));

  /** The email in the sandboxed frame, with links opening in a new tab. */
  protected readonly frameDocument = computed(() => emailFrameDocument(this.htmlContent()));

  /** Text view: the body, or the HTML's text when the body is HTML. */
  protected readonly plainBody = computed(() => emailPlainText(this.body()));

  protected readonly badgeClass = computed(() => BADGE_CLASSES[this.badgeTone()]);

  protected readonly initial = computed(() => (this.fromName() || this.fromEmail() || 'Z').charAt(0).toUpperCase());

  /** Print just this email, laid out as a clean page in a hidden frame. */
  print(): void {
    if (typeof document === 'undefined') {
      return;
    }

    const escape = (value: string | null | undefined) =>
      String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const from =
      this.fromName() && this.fromEmail() && this.fromName() !== this.fromEmail()
        ? `${this.fromName()} <${this.fromEmail()}>`
        : this.fromName() || this.fromEmail();
    const t = (text: string, params?: Array<string | number>) => this.i18n.t(text, params);
    const rows = [
      [t('From'), from],
      [t('To'), this.to()],
      [t('Date'), this.date()],
      ...(this.badge() ? [[t('Status'), t(this.badge()!)]] : []),
    ]
      .map(([label, value]) => `<tr><th>${label}</th><td>${escape(value)}</td></tr>`)
      .join('');
    const printed = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date());

    const html = `<!doctype html>
<html lang="${this.i18n.language()}">
<head>
<meta charset="utf-8" />
<title>${escape(this.subject() || t('Email'))}</title>
<style>
  @page { margin: 16mm; }
  body { margin: 0; font-family: Roboto, Arial, sans-serif; color: #0f172a; font-size: 12pt; }
  .band { display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; border-radius: 6px;
          background: linear-gradient(90deg, #007979, #00706f, #2a835f); color: #fff;
          -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .band strong { font-size: 13pt; letter-spacing: .02em; }
  .band span { font-size: 9pt; opacity: .9; }
  h1 { margin: 18px 0 10px; font-size: 17pt; line-height: 1.3; }
  table { border-collapse: collapse; width: 100%; margin-bottom: 14px; }
  th { width: 70px; padding: 3px 10px 3px 0; text-align: left; vertical-align: top; color: #64748b; font-weight: 600; font-size: 10pt; }
  td { padding: 3px 0; font-size: 10.5pt; }
  .body { border-top: 1px solid #e2e8f0; padding-top: 14px; white-space: pre-wrap; word-wrap: break-word; line-height: 1.6; }
  footer { margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 6px; color: #94a3b8; font-size: 8.5pt; }
</style>
</head>
<body>
  <div class="band"><strong>ZEBRON</strong><span>${escape(t(this.printLabel()))}</span></div>
  <h1>${escape(this.subject() || t('(No subject)'))}</h1>
  <table>${rows}</table>
  <div class="body">${escape(this.plainBody())}</div>
  <footer>${escape(t('Printed {0} from the Zebron Mailbox', [printed]))}</footer>
</body>
</html>`;

    const frame = document.createElement('iframe');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
    document.body.appendChild(frame);

    const frameDocument = frame.contentDocument;
    const frameWindow = frame.contentWindow;
    if (!frameDocument || !frameWindow) {
      frame.remove();
      return;
    }

    frameDocument.open();
    frameDocument.write(html);
    frameDocument.close();

    frameWindow.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 500), { once: true });
    setTimeout(() => {
      frameWindow.focus();
      frameWindow.print();
      // Fallback for browsers that don't fire afterprint on frames.
      setTimeout(() => frame.isConnected && frame.remove(), 60_000);
    }, 50);
  }
}

// =====================================================================
// COMPOSER
// =====================================================================

export interface MailDraft {
  to: string;
  cc?: string;
  subject: string;
  message: string;
}

@Component({
  selector: 'app-mail-composer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'cancel()' },
  imports: [MatIconModule, MatButtonModule, MatFormFieldModule, MatInputModule, TranslatePipe],
  template: `
    <div
      class="fixed inset-0 z-[60] flex items-stretch justify-center bg-slate-900/60 backdrop-blur-[2px] sm:items-center sm:p-6"
      (click)="cancel()"
    >
      <section
        class="flex h-[100dvh] w-full max-w-4xl flex-col overflow-hidden bg-white shadow-2xl sm:h-[88vh] sm:rounded-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mail-composer-title"
        (click)="$event.stopPropagation()"
      >
        <header class="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-[#007979] via-[#00706f] to-[#2a835f] px-4 py-3 sm:px-6">
          <div class="min-w-0">
            <h2 id="mail-composer-title" class="truncate text-lg font-semibold text-white">{{ heading() | t }}</h2>
            <p class="truncate text-xs text-white/80">{{ subtitle() | t }}</p>
          </div>
          <button
            type="button"
            (click)="cancel()"
            [disabled]="sending()"
            class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 disabled:opacity-50"
            [attr.aria-label]="'Close' | t"
            [title]="'Close' | t"
          >
            <mat-icon class="!m-0 !h-5 !w-5 !text-[20px]">close</mat-icon>
          </button>
        </header>

        <form class="flex min-h-0 flex-1 flex-col" (submit)="$event.preventDefault(); submit()">
          <!-- Fields (scroll only on very short screens) -->
          <div class="min-h-0 flex-1 overflow-y-auto px-4 pt-4 sm:px-6">
            @if (error()) {
              <div class="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                {{ error() | t }}
              </div>
            }

            <ng-content select="[mailComposerNote]" />

            <mat-form-field appearance="outline" class="zb-field">
              <mat-label>{{ 'To' | t }}</mat-label>
              <input
                matInput
                type="email"
                multiple
                [value]="to()"
                (input)="to.set($any($event.target).value)"
                [placeholder]="'recipient@example.com' | t"
                autocomplete="email"
                required
                [disabled]="sending()"
              />
            </mat-form-field>

            <ng-content select="[mailComposerRecipients]" />

            @if (showCc()) {
              <mat-form-field appearance="outline" class="zb-field">
                <mat-label>{{ 'Cc' | t }}</mat-label>
                <input
                  matInput
                  type="email"
                  multiple
                  [value]="cc()"
                  (input)="cc.set($any($event.target).value)"
                  autocomplete="off"
                  [disabled]="sending()"
                />
              </mat-form-field>
            }

            <mat-form-field appearance="outline" class="zb-field">
              <mat-label>{{ 'Subject' | t }}</mat-label>
              <input
                matInput
                type="text"
                [value]="subject()"
                (input)="subject.set($any($event.target).value)"
                [placeholder]="'Message subject' | t"
                required
                [disabled]="sending()"
              />
            </mat-form-field>

            <mat-form-field appearance="outline" class="zb-field">
              <mat-label>{{ 'Message' | t }}</mat-label>
              <textarea
                matInput
                rows="10"
                [value]="message()"
                (input)="message.set($any($event.target).value)"
                [placeholder]="'Write your message...' | t"
                required
                [disabled]="sending()"
              ></textarea>
            </mat-form-field>
          </div>

          <!-- Actions: always visible -->
          <div class="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
            <button
              type="button"
              (click)="cancel()"
              [disabled]="sending()"
              class="h-9 rounded-lg px-4 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            >
              {{ 'Cancel' | t }}
            </button>
            <button
              type="submit"
              [disabled]="sending()"
              class="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#007979] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#006666] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <mat-icon class="!m-0 !h-[18px] !w-[18px] !text-[18px]" [class.animate-spin]="sending()">{{ sending() ? 'refresh' : 'send' }}</mat-icon>
              {{ (sending() ? 'Sending...' : submitLabel()) | t }}
            </button>
          </div>
        </form>
      </section>
    </div>
  `,
})
export class MailComposerComponent {
  readonly heading = input('New email');
  readonly submitLabel = input('Send');
  readonly sending = input(false);
  readonly error = input<string | null>(null);
  readonly subtitle = input('Send an email from Zebron.');
  readonly showCc = input(false);

  /** Two-way bound fields: [(to)], [(cc)], [(subject)], [(message)]. */
  readonly to = model('');
  readonly cc = model('');
  readonly subject = model('');
  readonly message = model('');

  readonly send = output<MailDraft>();
  readonly cancelled = output<void>();

  submit(): void {
    if (this.sending()) {
      return;
    }
    this.send.emit({ to: this.to().trim(), cc: this.cc().trim(), subject: this.subject().trim(), message: this.message().trim() });
  }

  cancel(): void {
    if (!this.sending()) {
      this.cancelled.emit();
    }
  }
}
