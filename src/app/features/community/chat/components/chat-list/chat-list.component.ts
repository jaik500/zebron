import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  output,
  signal,
} from '@angular/core';

import { MatIconModule } from '@angular/material/icon';

import { I18nService } from '../../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../../core/i18n/translate.pipe';

import {
  ChatConversation,
} from '../../models/chat-conversation.model';

import {
  ChatStore,
} from '../../store/chat.store';

import { MatDialog } from '@angular/material/dialog';
import { plainMessage } from '../../../../../shared/text-format/text-format';
import { NewChatService } from '../../services/new-chat.service';
import { NetworkBadgesService } from '../../../../../core/services/network-badges.service';
import { ChatPrivacyDialogComponent } from '../chat-privacy-dialog/chat-privacy-dialog.component';


@Component({
  selector: 'app-chat-list',
  standalone: true,
  imports: [
    MatIconModule,
    TranslatePipe,
  ],
  changeDetection:
    ChangeDetectionStrategy.OnPush,

  template: `
    <section class="flex h-full min-h-0 flex-col bg-white">

      <!-- HEADER: same light teal and height as the conversation header
           beside it (h-12 on phones, h-14 from sm), so their bottom lines
           meet. Settings is a quiet icon; New message is the one teal action. -->
      <header class="flex h-12 shrink-0 items-center gap-2 border-b border-[#007979]/15 bg-[#E8F4F4] px-3 sm:h-14 sm:px-4">
        <div class="min-w-0 flex-1">
          <h2 class="text-base font-semibold leading-5 text-[#032D42]">{{ 'Messages' | t }}</h2>
          <p class="truncate text-[11px] leading-4 text-gray-500" aria-live="polite">
            <!-- Background refresh: the list stays; only this line changes. -->
            @if (store.refreshing()) {
              {{ 'Updating…' | t }}
            } @else if (unreadTotal() > 0) {
              {{ (unreadTotal() === 1 ? '1 unread conversation' : '{count} unread conversations') | t: { count: unreadTotal() } }}
            } @else {
              {{ 'Your conversations' | t }}
            }
          </p>
        </div>
        <button
          type="button"
          class="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#476A76] transition hover:bg-white hover:text-[#007979] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#007979]/40"
          [attr.aria-label]="'Message settings' | t"
          [title]="'Message settings' | t"
          (click)="openSettings()"
        >
          <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">tune</mat-icon>
        </button>
        <button
          type="button"
          class="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#007979] px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#006464] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#007979]/40"
          [attr.aria-label]="'New message' | t"
          [title]="'New message' | t"
          (click)="startNew()"
        >
          <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">edit_square</mat-icon>
          <span class="hidden sm:inline">{{ 'New' | t }}</span>
        </button>
      </header>

      @if (store.loading()) {
        <!-- LOADING: three placeholder rows, the shape of the list. -->
        <div class="flex-1 py-0.5" aria-busy="true" [attr.aria-label]="'Loading conversations…' | t">
          @for (row of [1, 2, 3]; track row) {
            <div class="flex items-center gap-3 px-3 py-2 sm:px-4">
              <div class="h-11 w-11 shrink-0 animate-pulse rounded-full bg-gray-100"></div>
              <div class="min-w-0 flex-1 space-y-2">
                <div class="h-3 w-2/5 animate-pulse rounded bg-gray-100"></div>
                <div class="h-3 w-3/4 animate-pulse rounded bg-gray-100"></div>
              </div>
            </div>
          }
        </div>
      } @else if (store.error()) {
        <div class="m-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{{ store.error() }}</div>
      } @else if (store.isEmpty()) {
        <!-- EMPTY -->
        <div class="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div class="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F4F4]">
            <mat-icon class="!h-7 !w-7 !text-[28px] text-[#007979]" aria-hidden="true">forum</mat-icon>
          </div>
          <h3 class="text-sm font-semibold text-[#032D42]">{{ 'No conversations yet' | t }}</h3>
          <p class="mt-1 max-w-xs text-xs text-gray-500">{{ 'Start a conversation with someone in the Zebron community.' | t }}</p>
          <button
            type="button"
            class="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#007979] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#006464]"
            (click)="startNew()"
          >
            <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">edit_square</mat-icon>
            {{ 'New message' | t }}
          </button>
        </div>
      } @else {
        <!-- SEARCH: filters the loaded conversations by name or message. -->
        @if (store.conversations().length > 4) {
          <div class="shrink-0 px-3 pb-1 pt-2 sm:px-4">
            <label class="flex h-9 items-center gap-2 rounded-full bg-gray-100 px-3 text-sm text-gray-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#007979]/30">
              <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">search</mat-icon>
              <input
                type="search"
                class="min-w-0 flex-1 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-500"
                [placeholder]="'Search conversations' | t"
                [attr.aria-label]="'Search conversations' | t"
                [value]="search()"
                (input)="search.set($any($event.target).value)"
              />
            </label>
          </div>
        }

        <!-- CONVERSATIONS -->
        <!-- Edge to edge: rows span the whole width; a thin divider, inset
             after the avatar, separates them. -->
        <ul class="flex-1 overflow-y-auto py-0.5" role="list">
          @for (conversation of shown(); track conversation.id) {
            @let other = otherParticipant(conversation);
            @let unread = unreadFor(conversation);
            @let active = store.activeConversationId() === conversation.id;
            <li>
              <button
                type="button"
                class="group flex w-full items-center gap-3 px-3 text-left transition hover:bg-[#F3FAFA] focus:outline-none focus-visible:bg-[#F3FAFA] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#007979]/40 sm:px-4"
                [class.bg-[#E8F4F4]]="active"
                [attr.aria-current]="active ? 'true' : null"
                (click)="selectConversation(conversation)"
              >
                <!-- AVATAR: photo, or initials on a colour from the name. -->
                <span class="relative shrink-0 py-2">
                  @if (other?.photoUrl) {
                    <img loading="lazy" decoding="async" class="h-11 w-11 rounded-full object-cover" [src]="other?.photoUrl" alt="" />
                  } @else {
                    <span
                      class="flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold text-white"
                      [style.background-color]="avatarColour(other?.displayName ?? '')"
                      aria-hidden="true"
                    >{{ initials(other?.displayName ?? '') }}</span>
                  }
                  <!-- The Market item the conversation is about. -->
                  @if (conversation.item?.photoUrl) {
                    <img
                      loading="lazy"
                      decoding="async"
                      class="absolute bottom-1 -right-1 h-6 w-6 rounded-md border-2 border-white object-cover"
                      [src]="conversation.item?.photoUrl"
                      alt=""
                    />
                  }
                </span>

                <span class="flex min-w-0 flex-1 flex-col justify-center self-stretch border-b border-gray-100 py-2.5" [class.border-b-0]="$last">
                  <span class="flex items-baseline gap-2">
                    <span class="min-w-0 flex-1 truncate text-sm text-[#032D42]" [class.font-semibold]="unread > 0" [class.font-medium]="unread === 0">
                      {{ other?.displayName || ('Zebron Community Member' | t) }}
                    </span>
                    <span class="shrink-0 text-[11px]" [class.font-semibold]="unread > 0" [class.text-[#007979]]="unread > 0" [class.text-gray-400]="unread === 0">
                      {{ when(conversation) }}
                    </span>
                  </span>
                  @if (conversation.item; as item) {
                    <span class="mt-0.5 flex min-w-0 items-center gap-1 text-[11px] text-[#007979]">
                      <mat-icon class="!h-3.5 !w-3.5 shrink-0 !text-[14px] !leading-none" aria-hidden="true">storefront</mat-icon>
                      <span class="truncate">{{ item.title }}</span>
                    </span>
                  }
                  <span class="mt-0.5 flex items-center gap-2">
                    <span class="min-w-0 flex-1 truncate text-xs" [class.text-gray-900]="unread > 0" [class.text-gray-500]="unread === 0">
                      @if (conversation.lastMessage && conversation.lastMessageSenderId === store.currentUser()?.id) {
                        <span class="text-gray-400">{{ 'You:' | t }}</span>
                      }
                      {{ preview(conversation.lastMessage) || ('Start a conversation' | t) }}
                    </span>
                    @if (unread > 0) {
                      <span class="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#007979] px-1.5 text-[11px] font-semibold text-white">
                        {{ unread > 99 ? '99+' : unread }}
                      </span>
                    }
                  </span>
                </span>
              </button>
            </li>
          } @empty {
            <li class="px-4 py-8 text-center text-sm text-gray-500">{{ 'No conversation matches.' | t }}</li>
          }
        </ul>
      }
    </section>
  `,

})
export class ChatListComponent {

  readonly store =
    inject(ChatStore);


  readonly newConversation =
    output<void>();

  private readonly newChat = inject(NewChatService);
  private readonly dialog = inject(MatDialog);
  private readonly i18n = inject(I18nService);

  /** What is typed in Search conversations. */
  readonly search = signal('');

  /** The conversations matching the search (name or last message). */
  readonly shown = computed(() => {
    const words = this.search().trim().toLowerCase();
    const all = this.store.conversations();
    if (!words) return all;
    return all.filter((conversation) =>
      `${this.otherParticipant(conversation)?.displayName ?? ''} ${conversation.lastMessage ?? ''} ${conversation.item?.title ?? ''}`
        .toLowerCase()
        .includes(words));
  });

  /** How many conversations have unread messages for you. */
  readonly unreadTotal = computed(() =>
    this.store.conversations().filter((conversation) => this.unreadFor(conversation) > 0).length);

  /** The phone network bar shows the same number on Messages (RondConnect only, not organization chats). */
  private readonly badges = inject(NetworkBadgesService);
  private readonly syncBadge = effect(() => {
    const key = this.store.conversationsKey();
    if (key?.endsWith('|public')) this.badges.unreadMessages.set(this.unreadTotal());
  });

  unreadFor(conversation: ChatConversation): number {
    const id = this.store.currentUser()?.id;
    return (id && conversation.unreadCounts?.[id]) || 0;
  }

  /** "14:05" today, "Yesterday", the weekday this week, else "12 Mar". */
  when(conversation: ChatConversation): string {
    const stamp = conversation.lastMessageAt ?? conversation.updatedAt;
    if (!stamp) return '';
    const date = stamp.toDate();
    const now = new Date();
    const locale = this.i18n.language() === 'fr' ? 'fr-FR' : 'en-US';
    const days = Math.floor(
      (new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() -
        new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()) / 86_400_000,
    );
    if (days <= 0) return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    if (days === 1) return this.i18n.t('Yesterday');
    if (days < 7) return date.toLocaleDateString(locale, { weekday: 'short' });
    return date.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  }

  initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
  }

  /** A steady colour per name, from Zebron's teal and blue family. */
  avatarColour(name: string): string {
    const colours = ['#007979', '#2a835f', '#0F6E8C', '#476A76', '#5B6FB5', '#8A5A9E', '#B26A00'];
    let hash = 0;
    for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return colours[hash % colours.length];
  }

  /** The pencil: pick a member and open (or start) the chat with them. */
  startNew(): void {
    this.newConversation.emit();
    void this.newChat.choose();
  }

  openSettings(): void {
    this.dialog.open(ChatPrivacyDialogComponent, { width: '30rem', maxWidth: 'calc(100vw - 2rem)' });
  }


  /** The latest message without formatting marks. */
  protected preview(message: string | null | undefined): string {
    return message ? plainMessage(message.slice(0, 200)) : '';
  }

  otherParticipant(
    conversation: ChatConversation,
  ) {

    const user =
      this.store.currentUser();


    return (
      conversation.participantInfo
        ?.find(
          (participant) =>
            participant.userId !==
            user?.id,
        ) ??
      conversation.participantInfo?.[0] ??
      null
    );
  }


  selectConversation(
    conversation: ChatConversation,
  ): void {

    void this.store
      .openConversation(
        conversation.id,
      );
  }
}
