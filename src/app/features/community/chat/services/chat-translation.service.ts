import { Injectable, inject, signal } from '@angular/core';
import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions } from '../../../../core/services/firebase-config';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { ChatMessage } from '../models/chat-message.model';

interface ChatTranslation {
  text: string;
  source: string;
  target: 'en' | 'fr';
  same: boolean;
}

/** What shows under a message: working on it, its translation, or why not. */
export interface ShownTranslation {
  state: 'loading' | 'done' | 'same' | 'error';
  text: string;
  target: 'en' | 'fr';
}

const NOTICE_KEY = 'zebron:chat-translation-notice';

/**
 * Translations people asked for in Messages (translateChatMessage). Only on
 * request, into the language Zebron is shown in. Kept in this tab, so
 * showing one again asks the server nothing.
 */
@Injectable({ providedIn: 'root' })
export class ChatTranslationService {
  private readonly i18n = inject(I18nService);
  private readonly shown = signal<Readonly<Record<string, ShownTranslation>>>({});
  private readonly fetched = new Map<string, ShownTranslation>();

  target(): 'en' | 'fr' {
    return this.i18n.language() === 'fr' ? 'fr' : 'en';
  }

  /** The translation showing under this message, if any. */
  of(message: ChatMessage): ShownTranslation | undefined {
    return message.status === 'deleted' ? undefined : this.shown()[message.id];
  }

  hide(message: ChatMessage): void {
    this.put(message.id, undefined);
  }

  async translate(message: ChatMessage): Promise<void> {
    const target = this.target();
    const key = `${message.id}_${target}`;
    const known = this.fetched.get(key);
    if (known) {
      this.put(message.id, known);
      return;
    }
    if (this.shown()[message.id]?.state === 'loading' || !this.acceptNotice()) return;

    this.put(message.id, { state: 'loading', text: '', target });
    try {
      const call = httpsCallable<{ conversationId: string; messageId: string; target: string }, ChatTranslation>(
        firebaseFunctions,
        'translateChatMessage',
      );
      const { data } = await call({ conversationId: message.conversationId, messageId: message.id, target });
      const done: ShownTranslation = { state: data.same ? 'same' : 'done', text: data.text, target };
      this.fetched.set(key, done);
      this.put(message.id, done);
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      // Our own sentences for these; anything else is a connection or server problem.
      const ours = /resource-exhausted|failed-precondition|not-found|permission-denied|unavailable/.test(code);
      const text = ours && error instanceof Error && error.message.includes(' ')
        ? error.message.replace(/\s*\[\d{3}\]$/, '') // Firebase adds the HTTP status.
        : 'Translation is not available right now. Please try again later.';
      this.put(message.id, { state: 'error', text, target });
    }
  }

  /** Once per device: say that the text goes to Google. */
  private acceptNotice(): boolean {
    try {
      if (localStorage.getItem(NOTICE_KEY)) return true;
    } catch {
      // Storage is blocked: ask every time.
    }
    const accepted = confirm(
      this.i18n.t('To translate a message, Zebron sends its text to Google. Only messages you choose to translate are sent. Continue?'),
    );
    if (accepted) {
      try {
        localStorage.setItem(NOTICE_KEY, '1');
      } catch {
        // Same as above.
      }
    }
    return accepted;
  }

  private put(id: string, value: ShownTranslation | undefined): void {
    this.shown.update((all) => {
      const next = { ...all };
      if (value) next[id] = value;
      else delete next[id];
      return next;
    });
  }
}
