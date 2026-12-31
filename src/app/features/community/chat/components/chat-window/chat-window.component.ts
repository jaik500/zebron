import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  effect,
  HostListener,
  inject,
  Injector,
  OnDestroy,
  output,
  signal,
  untracked,
  ViewChild,
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { formatMoney } from '../../../../../core/country/money';
import { I18nService } from '../../../../../core/i18n/i18n.service';

import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

import { ChatCallService } from '../../services/chat-call.service';

import {
  ChatMessage,
  ChatMessageType,
  ChatItemRef,
} from '../../models/chat-message.model';

import {
  ChatStore,
} from '../../store/chat.store';

import {
  ChatConversation,
} from '../../models/chat-conversation.model';

import {
  ChatParticipant,
} from '../../models/chat-participant.model';


import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialog } from '@angular/material/dialog';
import { HotToastService } from '@ngxpert/hot-toast';
import { ChatPrivacyService } from '../../services/chat-privacy.service';
import { ChatTranslationService } from '../../services/chat-translation.service';
import { NewChatService } from '../../services/new-chat.service';
import { ChatItemHandoffService } from '../../services/chat-item-handoff.service';
import { MessageTextComponent } from '../message-text/message-text.component';
import { hasWords, toggleMark } from '../../../../../shared/text-format/text-format';
import { ChatPrivacyDialogComponent } from '../chat-privacy-dialog/chat-privacy-dialog.component';
import { MatMenuTrigger } from '@angular/material/menu';
import {
  ForwardMessageDialogComponent,
  ForwardMessageDialogData,
} from '../forward-message-dialog/forward-message-dialog.component';
import { TranslatePipe } from '../../../../../core/i18n/translate.pipe';
@Component({
  selector: 'app-chat-window',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    MessageTextComponent,
    MatButtonModule,
    MatIconModule,
    MatMenuModule, MatFormFieldModule, MatInputModule, TranslatePipe],
  changeDetection:
    ChangeDetectionStrategy.OnPush,

  template: `
    @if (!store.activeConversation()) {
      <section
        class="flex h-full items-center justify-center bg-gray-50 px-6"
      >
        <div class="max-w-md text-center">
          <div
            class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand-soft"
          >
            <mat-icon
              class="!h-8 !w-8 !text-3xl text-brand"
            >
              chat
            </mat-icon>
          </div>

          <h2
            class="text-xl font-semibold text-gray-900"
          >
            {{ 'Select a conversation' | t }}
          </h2>

          <p
            class="mt-2 text-sm text-gray-600"
          >
            {{ 'Choose a conversation from the list to start chatting.' | t }}
          </p>
        </div>
      </section>
    } @else {
      <section
        class="relative flex h-full min-h-0 flex-col bg-gray-50"
      >

        <!-- =====================================================
             HEADER
             ===================================================== -->

        <header
          class="relative z-50 flex h-12 sm:h-14 shrink-0 items-center gap-2 border-b border-brand/15 bg-brand-soft px-2 sm:gap-3 sm:px-4"
        >

          <!-- =====================================================
               MOBILE CONVERSATIONS BUTTON
               ===================================================== -->

          <button
            mat-icon-button
            type="button"
            class="relative z-50 shrink-0 md:hidden"
            [matMenuTriggerFor]="conversationMenu"
            [attr.aria-label]="'Open conversations' | t"
            [title]="'Open conversations' | t"
          >
            <mat-icon>
              menu
            </mat-icon>
          </button>

          <div
            class="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white sm:h-10 sm:w-10"
          >
            @if (otherParticipant()?.photoUrl) {
              <img loading="lazy" decoding="async"
                [src]="otherParticipant()?.photoUrl"
                [alt]="
                  (otherParticipant()?.displayName ||
                  'Community member') | t"
                class="h-full w-full object-cover"
              />
            } @else {
              <mat-icon class="text-gray-600">
                person
              </mat-icon>
            }
          </div>

          <div class="min-w-0 flex-1">
            <h2
              class="truncate text-sm font-semibold text-gray-900"
            >
              {{ (otherParticipant()?.displayName ||
                  'Zebron Community Member') | t }}
            </h2>

            <p
              class="truncate text-xs text-gray-600"
            >
              {{ 'Private conversation' | t }}
            </p>
          </div>

          <button
            mat-icon-button
            type="button"
            [attr.aria-label]="'Start voice call' | t"
            [title]="'Start voice call' | t"
            [disabled]="callService.state() !== 'idle' || !otherParticipant()?.userId"
            class="shrink-0 !text-gray-700 hover:!bg-gray-100"
            (click)="startVoiceCall()"
          >
            <mat-icon>call</mat-icon>
          </button>

          <button
  mat-icon-button
  type="button"
  [attr.aria-label]="'Start video call' | t"
  [title]="'Start video call' | t"
  [disabled]="
    callService.state() !== 'idle' ||
    !otherParticipant()?.userId
  "
  class="shrink-0 !text-gray-700 hover:!bg-gray-100"
  (click)="startVideoCall()"
>
  <mat-icon>videocam</mat-icon>
</button>

          <!-- More: block this person, message settings -->
          <button
            mat-icon-button
            type="button"
            [attr.aria-label]="'More options' | t"
            [title]="'More options' | t"
            class="shrink-0 !text-gray-700 hover:!bg-gray-100"
            [matMenuTriggerFor]="chatOptionsMenu"
          >
            <mat-icon>more_vert</mat-icon>
          </button>
          <mat-menu #chatOptionsMenu="matMenu" xPosition="before">
            @if (otherParticipant()?.userId; as otherId) {
              <button mat-menu-item type="button" (click)="toggleBlock(otherId, otherParticipant()?.displayName ?? 'this person')">
                <mat-icon [class.text-rose-600]="!privacy.isBlocked(otherId)">{{ privacy.isBlocked(otherId) ? 'lock_open' : 'block' }}</mat-icon>
                <span [class.text-rose-700]="!privacy.isBlocked(otherId)">
                  {{ (privacy.isBlocked(otherId) ? 'Unblock' : 'Block') | t }} {{ (otherParticipant()?.displayName || 'this person') | t }}
                </span>
              </button>
            }
            <button mat-menu-item type="button" (click)="openMessageSettings()">
              <mat-icon>settings</mat-icon>
              <span>{{ 'Message settings' | t }}</span>
            </button>
            <button mat-menu-item type="button" (click)="startNewChat()">
              <mat-icon>edit_square</mat-icon>
              <span>{{ 'New message' | t }}</span>
            </button>
          </mat-menu>
        </header>

        <!-- About this item: the Market item of the latest message sent from an item. -->
        @if (store.activeConversation()?.item; as item) {
          <div class="flex shrink-0 items-center gap-3 border-b border-brand/15 bg-white px-3 py-2 sm:px-4">
            <a [routerLink]="[itemPath(item), item.id]" class="flex min-w-0 flex-1 items-center gap-3 no-underline">
              @if (item.photoUrl) {
                <img [src]="item.photoUrl" alt="" class="h-10 w-10 shrink-0 rounded-md object-cover" />
              } @else {
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-500">
                  <mat-icon aria-hidden="true">{{ item.kind === 'service' ? 'handyman' : 'storefront' }}</mat-icon>
                </span>
              }
              <span class="min-w-0">
                <span class="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">{{ (item.kind === 'service' ? 'About this service' : 'About this item') | t }}</span>
                <span class="block truncate text-sm font-semibold text-slate-900">{{ item.title }}</span>
                @if (itemPrice(item); as price) {
                  <span class="block text-xs text-brand">{{ price }}@if (item.kind === 'market' && itemState() === 'sold') { · <span class="font-semibold text-emerald-800">{{ 'Sold' | t }}</span> }</span>
                } @else if (item.kind === 'market' && itemState() === 'sold') {
                  <span class="block text-xs font-semibold text-emerald-800">{{ 'Sold' | t }}</span>
                }
              </span>
            </a>
            @if (item.kind === 'service') {
              <a mat-stroked-button [routerLink]="['/services', item.id]" class="!shrink-0 !rounded-full !text-xs">{{ 'View service' | t }}</a>
            } @else if (itemState() === 'sold' && !isCurrentUser(item.sellerId)) {
              <!-- The buyer's turn: the server checks that they dealt with the seller. -->
              <a mat-stroked-button [routerLink]="sellerShop()" fragment="reviews-place" class="!shrink-0 !rounded-full !text-xs" data-testid="chat-review-seller">{{ 'Review the seller' | t }}</a>
            } @else if (itemState() === 'sold') {
              <span class="flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800" data-testid="chat-item-sold">
                <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">check_circle</mat-icon>
                {{ 'Sold' | t }}
              </span>
            } @else if (itemState() === 'gone') {
              <span class="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{{ 'No longer available' | t }}</span>
            } @else if (itemState() === 'loading') {
              <!-- Nothing to press until the item's state is known. -->
            } @else if (isCurrentUser(item.sellerId)) {
              <button mat-stroked-button type="button" class="!shrink-0 !rounded-full !text-xs" [disabled]="markingSold()" (click)="markItemSold(item)">
                {{ 'Mark as sold' | t }}
              </button>
            } @else {
              <a mat-stroked-button [routerLink]="['/market', item.id]" class="!shrink-0 !rounded-full !text-xs">{{ 'View item' | t }}</a>
            }
          </div>
        }


        <!-- =====================================================
             MOBILE CONVERSATIONS MATERIAL MENU
             ===================================================== -->

        <mat-menu
          #conversationMenu="matMenu"
          xPosition="after"
          yPosition="below"
          panelClass="chat-conversations-menu !w-[300px] !max-w-[calc(100vw-24px)] !min-w-0 !overflow-hidden !rounded-lg !bg-white !p-0 !shadow-xl md:!hidden"
          (menuOpened)="onConversationMenuOpened()"
        >

          <!-- HEADER -->
          <div
            class="flex items-center gap-2 border-b border-gray-200 bg-gray-50 px-3 py-3"
          >
            <mat-icon class="!text-gray-700">forum</mat-icon>

            <span
              class="text-sm font-semibold text-gray-900"
            >
              {{ 'Chats' | t }}
            </span>
          </div>

          <!-- EMPTY STATE -->
          @if (conversationsWithMessages().length === 0) {
            <div
              class="px-4 py-7 text-center"
            >
              <mat-icon
                class="!text-gray-300"
              >
                chat_bubble_outline
              </mat-icon>

              <p
                class="mt-2 text-xs text-gray-600"
              >
                {{ 'No conversations yet' | t }}
              </p>
            </div>
          } @else {

            <!-- CONVERSATIONS -->
            @for (
              conversation of conversationsWithMessages();
              track conversation.id
            ) {
              <button
                mat-menu-item
                type="button"
                class="!h-auto !min-h-0 !w-full !px-3 !py-3 !leading-normal"
                [class.!bg-brand-soft]="
                  conversation.id ===
                  store.activeConversationId()
                "
                (click)="
                  selectConversationFromPopup(
                    conversation.id
                  )
                "
              >
                <div
                  class="flex w-full min-w-0 items-center gap-3"
                >
                  <!-- AVATAR -->
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100"
                  >
                    @if (
                      getParticipant(conversation)?.photoUrl
                    ) {
                      <img loading="lazy" decoding="async"
                        [src]="
                          getParticipant(conversation)
                            ?.photoUrl
                        "
                        [alt]="
                          (getParticipant(conversation)
                            ?.displayName ||
                          'Community member') | t"
                        class="h-full w-full object-cover"
                      />
                    } @else {
                      <span
                        class="text-[10px] font-bold text-gray-600"
                      >
                        {{
                          getInitials(
                            getParticipant(conversation)
                              ?.displayName
                          )
                        }}
                      </span>
                    }
                  </div>

                  <!-- MESSAGE CONTENT -->
                  <div
                    class="min-w-0 flex-1"
                  >
                    <div
                      class="flex min-w-0 items-center gap-2"
                    >
                      <span
                        class="min-w-0 flex-1 truncate text-xs text-gray-900"
                        [class.font-bold]="
                          getUnreadCount(conversation) > 0
                        "
                        [class.font-semibold]="
                          getUnreadCount(conversation) === 0
                        "
                      >
                        {{ (getParticipant(conversation)
                            ?.displayName ||
                          'Community Member') | t }}
                      </span>

                      @if (
                        getUnreadCount(conversation) > 0
                      ) {
                        <span
                          class="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold leading-none text-white"
                        >
                          {{
                            getUnreadCount(conversation) > 99
                              ? '99+'
                              : getUnreadCount(conversation)
                          }}
                        </span>
                      }
                    </div>

                    <div
                      class="mt-0.5 flex min-w-0 items-center gap-2"
                    >
                      <span
                        class="min-w-0 flex-1 truncate text-[10px] leading-4 text-gray-600"
                      >
                        {{
                          latestMessage(conversation)
                        }}
                      </span>

                      <span
                        class="shrink-0 whitespace-nowrap text-[9px] leading-4 text-gray-600"
                      >
                        {{
                          formatConversationTime(
                            conversation.lastMessageAt
                          )
                        }}
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            }
          }

        </mat-menu>


        <!-- =====================================================
             MESSAGES
             ===================================================== -->

        <div
          #messageContainer
          data-chat-message-container
          class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2 sm:px-4 sm:py-3"
        >
          @if (store.messagesLoading()) {
            <div
              class="flex h-full items-center justify-center"
            >
              <div class="text-center">
                <mat-icon
                  class="animate-spin text-brand"
                >
                  refresh
                </mat-icon>

                <p
                  class="mt-2 text-sm text-gray-600"
                >
                  {{ 'Loading messages...' | t }}
                </p>
              </div>
            </div>
          }

          @else if (store.messagesError()) {
            <div
              class="flex h-full items-center justify-center"
            >
              <div
                class="max-w-sm text-center"
              >
                <mat-icon
                  class="!h-10 !w-10 !text-4xl text-red-500"
                >
                  error_outline
                </mat-icon>

                <p
                  class="mt-3 text-sm font-medium text-gray-900"
                >
                  {{ 'Unable to load messages' | t }}
                </p>

                <p
                  class="mt-1 text-xs text-gray-600"
                >
                  {{ store.messagesError() }}
                </p>
              </div>
            </div>
          }

          @else if (
            store.visibleMessages().length === 0
          ) {
            <div
              class="flex h-full items-center justify-center"
            >
              <div
                class="max-w-sm text-center"
              >
                <mat-icon
                  class="!h-10 !w-10 !text-4xl text-gray-600"
                >
                  forum
                </mat-icon>

                <p
                  class="mt-3 text-sm font-medium text-gray-900"
                >
                  {{ 'No messages yet' | t }}
                </p>

                <p
                  class="mt-1 text-xs text-gray-600"
                >
                  {{ 'Send the first message to start the conversation.' | t }}
                </p>
              </div>
            </div>
          }

          @else {
            <div
              class="mx-auto flex max-w-3xl flex-col gap-1.5"
            >
              @for (
                message of store.visibleMessages();
                track message.id
              ) {
                <div
                  class="group flex items-center gap-1"
                  [class.justify-end]="
                    isCurrentUser(
                      message.senderId
                    )
                  "
                  [class.justify-start]="
                    !isCurrentUser(
                      message.senderId
                    )
                  "
                  (mouseenter)="
                    markAsRead(message.id)
                  "
                >
                  <!-- Message menu (Copy, Forward, Delete): on hover with a mouse,
                       always on touch screens; right-click or long-press also opens it. -->
                  <button
                    type="button"
                    mat-icon-button
                    class="!h-7 !w-7 shrink-0 !p-0 text-slate-500 opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-60"
                    [class.order-last]="!isCurrentUser(message.senderId)"
                    [matMenuTriggerFor]="messageMenu"
                    [matMenuTriggerData]="{ message: message }"
                    #messageMenuTrigger="matMenuTrigger"
                    [attr.aria-label]="'Message options' | t"
                  >
                    <mat-icon class="!h-5 !w-5 !text-[20px]">more_vert</mat-icon>
                  </button>

                  <div
                    class="max-w-[85%] rounded-2xl px-3 py-1.5 shadow-sm sm:max-w-[75%]"
                    (contextmenu)="openMessageMenu($event, messageMenuTrigger)"
                    [class.rounded-br-md]="
                      isCurrentUser(
                        message.senderId
                      )
                    "
                    [class.rounded-bl-md]="
                      !isCurrentUser(
                        message.senderId
                      )
                    "
                    [class.bg-brand]="
                      isCurrentUser(
                        message.senderId
                      )
                    "
                    [class.text-white]="
                      isCurrentUser(
                        message.senderId
                      )
                    "
                    [class.bg-white]="
                      !isCurrentUser(
                        message.senderId
                      )
                    "
                    [class.text-gray-900]="
                      !isCurrentUser(
                        message.senderId
                      )
                    "
                  >

                    @if (message.status === 'deleted') {
                      <p class="flex items-center gap-1 !text-[14px] !leading-5 italic opacity-80">
                        <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">block</mat-icon>
                        {{ (isCurrentUser(message.senderId) ? 'You deleted this message' : 'This message was deleted') | t }}
                      </p>
                    }

                    @if (message.forwarded && message.status !== 'deleted') {
                      <p class="mb-0.5 flex items-center gap-1 text-[11px] italic opacity-75">
                        <mat-icon class="!h-3.5 !w-3.5 !text-[14px]" aria-hidden="true">shortcut</mat-icon>
                        {{ 'Forwarded' | t }}
                      </p>
                    }

                    <!-- =================================================
                         ATTACHMENT
                         ================================================= -->

                    @if (
                      message.status !== 'deleted' &&
                      message.attachment &&
                      message.type !== 'text'
                    ) {
                      <div class="mb-2">

                        <!-- IMAGE -->

                        @if (
                          message.type ===
                          'image'
                        ) {
                          <button
                            type="button"
                            class="block max-w-full overflow-hidden rounded-xl"
                            [attr.aria-label]="
                              'Open image {0}' | t: [message.attachment.name]
                            "
                            (click)="
                              openAttachment(
                                message
                              )
                            "
                          >
                            <img
                              [src]="
                                message.attachment.url
                              "
                              [alt]="
                                message.attachment.name
                              "
                              class="max-h-[360px] max-w-full rounded-xl object-contain"
                              loading="lazy"
                            />
                          </button>
                        }

                        <!-- VIDEO -->

                        @else if (
                          message.type ===
                          'video'
                        ) {
                          <video
                            class="max-h-[360px] max-w-full rounded-xl"
                            controls
                            preload="metadata"
                            [src]="
                              message.attachment.url
                            "
                          >
                            {{ 'Your browser does not support video playback.' | t }}
                          </video>
                        }

                        <!-- AUDIO / VOICE NOTE -->

                        @else if (
                          message.type ===
                          'audio'
                        ) {
                          <div
                            class="min-w-[240px] rounded-xl bg-black/5 p-2"
                          >
                            <div
                              class="mb-1 flex items-center gap-2"
                            >
                              <mat-icon
                                class="!h-5 !w-5 !text-[20px]"
                              >
                                mic
                              </mat-icon>

                              <span
                                class="max-w-[180px] truncate text-xs font-medium"
                              >
                                {{
                                  message.attachment.name
                                }}
                              </span>
                            </div>

                            <audio
                              class="w-full"
                              controls
                              preload="metadata"
                              [src]="
                                message.attachment.url
                              "
                            >
                              {{ 'Your browser does not support audio playback.' | t }}
                            </audio>
                          </div>
                        }

                        <!-- GENERIC FILE -->

                        @else {
                          <a
                            class="flex items-center gap-3 rounded-xl border border-current/10 bg-black/5 px-3 py-3 transition hover:bg-black/10"
                            [href]="
                              message.attachment.url
                            "
                            target="_blank"
                            rel="noopener noreferrer"
                            [download]="
                              message.attachment.name
                            "
                          >
                            <div
                              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-black/10"
                            >
                              <mat-icon>
                                insert_drive_file
                              </mat-icon>
                            </div>

                            <div class="min-w-0">
                              <p
                                class="truncate text-sm font-medium"
                              >
                                {{
                                  message.attachment.name
                                }}
                              </p>

                              <p
                                class="text-[10px] opacity-70"
                              >
                                {{
                                  formatFileSize(
                                    message.attachment.size
                                  )
                                }}
                              </p>
                            </div>

                            <mat-icon
                              class="ml-auto shrink-0"
                            >
                              download
                            </mat-icon>
                          </a>
                        }
                      </div>
                    }


                    <!-- The Market item the message is about. -->
                    @if (message.item && message.status !== 'deleted') {
                      <a
                        [routerLink]="[itemPath(message.item), message.item.id]"
                        class="mb-1.5 flex max-w-[260px] items-center gap-2 rounded-lg bg-white/90 p-1.5 text-slate-900 no-underline ring-1 ring-black/10 hover:bg-white"
                        [attr.aria-label]="(message.item.kind === 'service' ? 'Service: {0}' : 'Market item: {0}') | t: [message.item.title]"
                      >
                        @if (message.item.photoUrl) {
                          <img [src]="message.item.photoUrl" alt="" loading="lazy" class="h-12 w-12 shrink-0 rounded-md object-cover" />
                        } @else {
                          <span class="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-500">
                            <mat-icon aria-hidden="true">storefront</mat-icon>
                          </span>
                        }
                        <span class="min-w-0">
                          <span class="block truncate text-[13px] font-semibold leading-4">{{ message.item.title }}</span>
                          @if (itemPrice(message.item); as price) {
                            <span class="block text-xs text-brand">{{ price }}</span>
                          }
                          <span class="block text-[11px] text-slate-500">{{ (message.item.kind === 'service' ? 'Services · View service' : 'Market · View item') | t }}</span>
                        </span>
                      </a>
                    }

                    <!-- =================================================
                         TEXT CONTENT
                         ================================================= -->

                    @if (
                      message.content &&
                      message.status !== 'deleted'
                    ) {
                      <!-- Compact: 14px on every screen (the phone text size would make it 15px). -->
                      <app-message-text [text]="message.content" [mine]="isCurrentUser(message.senderId)" />
                    }

                    @if (translations.of(message); as translation) {
                      <div
                        class="mt-1.5 border-t pt-1.5"
                        [class]="isCurrentUser(message.senderId) ? 'border-white/30' : 'border-brand/20'"
                        role="status"
                        data-testid="message-translation"
                      >
                        @switch (translation.state) {
                          @case ('loading') {
                            <p class="!m-0 !text-[12px] !leading-4 opacity-80">{{ i18n.t('Translating…') }}</p>
                          }
                          @case ('done') {
                            <app-message-text [text]="translation.text" [mine]="isCurrentUser(message.senderId)" [attr.lang]="translation.target" />
                          }
                          @case ('same') {
                            <p class="!m-0 !text-[12px] !leading-4 opacity-80">{{ i18n.t(translation.target === 'fr' ? 'This message is already in French.' : 'This message is already in English.') }}</p>
                          }
                          @default {
                            <p class="!m-0 !text-[12px] !leading-4 opacity-80">{{ i18n.t(translation.text) }}</p>
                          }
                        }
                        @if (translation.state !== 'loading') {
                          <p class="!m-0 mt-1 flex flex-wrap items-center gap-x-2 !text-[11px] !leading-4 opacity-80">
                            @if (translation.state === 'done') {
                              <span>{{ i18n.t('Translated by Google') }}</span>
                            }
                            <button type="button" class="py-1 underline underline-offset-2" (click)="translations.hide(message)">
                              {{ i18n.t(translation.state === 'done' ? 'Hide translation' : 'Hide') }}
                            </button>
                          </p>
                        }
                      </div>
                    }


                    <!-- =================================================
                         MESSAGE META
                         ================================================= -->

                    <div
                      class="mt-0.5 flex items-center justify-end gap-1"
                    >
                      <span
                        class="text-[10px]"
                        [class.text-white]="
                          isCurrentUser(
                            message.senderId
                          )
                        "
                        [class.text-gray-600]="
                          !isCurrentUser(
                            message.senderId
                          )
                        "
                      >
                        {{
                          formatMessageTime(
                            message.createdAt
                          )
                        }}
                      </span>

                      @if (
                        isCurrentUser(
                          message.senderId
                        ) &&
                        message.status !== 'deleted'
                      ) {
                        <mat-icon
                          class="!h-3 !w-3 !text-[12px]"
                          [class.text-white]="
                            message.status !==
                            'read'
                          "
                          [class.text-white]="
                            message.status ===
                            'read'
                          "
                        >
                          {{
                            message.status ===
                            'read'
                              ? 'done_all'
                              : 'done'
                          }}
                        </mat-icon>
                      }
                    </div>
                  </div>
                </div>
              }
            </div>
          }
        </div>


        <mat-menu #messageMenu="matMenu">
          <ng-template matMenuContent let-message="message">
            @if (message.status !== 'deleted') {
              @if (message.content) {
                <button mat-menu-item type="button" (click)="copyMessage(message)">
                  <mat-icon>content_copy</mat-icon>
                  <span>{{ 'Copy text' | t }}</span>
                </button>
                @if (hasWords(message.content)) {
                  @if (translations.of(message)?.state === 'done') {
                    <button mat-menu-item type="button" (click)="translations.hide(message)">
                      <mat-icon>translate</mat-icon>
                      <span>{{ i18n.t('Hide translation') }}</span>
                    </button>
                  } @else {
                    <button mat-menu-item type="button" (click)="translations.translate(message)">
                      <mat-icon>translate</mat-icon>
                      <span>{{ i18n.t(translations.target() === 'fr' ? 'Translate to French' : 'Translate to English') }}</span>
                    </button>
                  }
                }
              }
              <button mat-menu-item type="button" (click)="forwardMessage(message)">
                <mat-icon>shortcut</mat-icon>
                <span>{{ 'Forward' | t }}</span>
              </button>
            }
            <button mat-menu-item type="button" (click)="deleteMessage(message, false)">
              <mat-icon>delete_outline</mat-icon>
              <span>{{ 'Delete for me' | t }}</span>
            </button>
            @if (isCurrentUser(message.senderId) && message.status !== 'deleted') {
              <button mat-menu-item type="button" class="!text-red-700" (click)="deleteMessage(message, true)">
                <mat-icon class="!text-red-700">delete_forever</mat-icon>
                <span>{{ 'Delete for everyone' | t }}</span>
              </button>
            }
          </ng-template>
        </mat-menu>

        <!-- =====================================================
             MESSAGE COMPOSER
             ===================================================== -->

        <form
          class="shrink-0 border-t border-brand/15 bg-brand-soft px-2 py-2 sm:p-3"
          (submit)="sendMessage($event)"
        >

          @if (draftItem(); as item) {
            <div class="mx-auto mb-2 flex max-w-3xl items-center gap-2 rounded-lg bg-white px-2 py-1.5 text-xs text-slate-700 ring-1 ring-brand/20">
              <mat-icon class="!h-4 !w-4 !text-[16px] text-brand" aria-hidden="true">storefront</mat-icon>
              <span class="min-w-0 flex-1 truncate">{{ 'About:' | t }} <strong>{{ item.title }}</strong></span>
              <button type="button" class="flex h-6 w-6 items-center justify-center rounded-full hover:bg-slate-100" [attr.aria-label]="'Don\\'t attach the item' | t" (click)="draftItem.set(null)">
                <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">close</mat-icon>
              </button>
            </div>
          }

          @if (
            store.messagesError()
          ) {
            <div
              class="mx-auto mb-2 max-w-3xl rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {{ store.messagesError() }}
            </div>
          }


          <!-- ===================================================
               UPLOAD PROGRESS
               =================================================== -->

          @if (
            store.uploading()
          ) {
            <div
              class="mx-auto mb-3 max-w-3xl"
            >
              <div
                class="mb-1 flex items-center justify-between text-xs text-gray-600"
              >
                <span>
                  {{ 'Uploading attachment...' | t }}
                </span>

                <span>
                  {{ store.uploadProgress() }}%
                </span>
              </div>

              <div
                class="h-1.5 overflow-hidden rounded-full bg-gray-200"
              >
                <div
                  class="h-full rounded-full bg-brand transition-all"
                  [style.width.%]="
                    store.uploadProgress()
                  "
                ></div>
              </div>
            </div>
          }


          <!-- ===================================================
               SELECTED ATTACHMENTS
               =================================================== -->

          @if (
            selectedFiles().length > 0
          ) {
            <div
              class="mx-auto mb-3 max-w-3xl"
            >
              <div
                class="flex gap-2 overflow-x-auto pb-1"
              >
                @for (
                  file of selectedFiles();
                  track fileKey(file, $index);
                  let index = $index
                ) {
                  <div
                    class="relative w-28 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-gray-50"
                  >

                    @if (
                      file.type.startsWith(
                        'image/'
                      )
                    ) {
                      <img loading="lazy" decoding="async"
                        [src]="
                          getPreviewUrl(
                            file,
                            index
                          )
                        "
                        [alt]="file.name"
                        class="h-24 w-full object-cover"
                      />
                    }

                    @else if (
                      file.type.startsWith(
                        'video/'
                      )
                    ) {
                      <div
                        class="flex h-24 items-center justify-center bg-gray-900 text-white"
                      >
                        <mat-icon
                          class="!h-8 !w-8 !text-3xl"
                        >
                          videocam
                        </mat-icon>
                      </div>
                    }

                    @else if (
                      file.type.startsWith(
                        'audio/'
                      )
                    ) {
                      <div
                        class="flex h-24 items-center justify-center bg-gray-100"
                      >
                        <mat-icon
                          class="!h-8 !w-8 !text-3xl text-brand"
                        >
                          audio_file
                        </mat-icon>
                      </div>
                    }

                    @else {
                      <div
                        class="flex h-24 items-center justify-center bg-gray-100"
                      >
                        <mat-icon
                          class="!h-8 !w-8 !text-3xl text-gray-600"
                        >
                          insert_drive_file
                        </mat-icon>
                      </div>
                    }

                    <div
                      class="px-2 py-1.5"
                    >
                      <p
                        class="truncate text-[10px] font-medium text-gray-700"
                      >
                        {{ file.name }}
                      </p>

                      <p
                        class="text-[9px] text-gray-600"
                      >
                        {{
                          formatFileSize(
                            file.size
                          )
                        }}
                      </p>
                    </div>

                    <button
                      mat-icon-button
                      type="button"
                      class="!absolute right-0.5 top-0.5 !h-7 !w-7 !bg-black/60 !text-white"
                      [attr.aria-label]="'Remove attachment' | t"
                      [disabled]="
                        store.isBusy()
                      "
                      (click)="
                        removeFile(index)
                      "
                    >
                      <mat-icon
                        class="!text-[17px]"
                      >
                        close
                      </mat-icon>
                    </button>
                  </div>
                }
              </div>
            </div>
          }


          <!-- ===================================================
               COMPOSER ROW
               =================================================== -->

          <div
            class="relative mx-auto flex max-w-3xl items-end gap-1"
          >

            <!-- =================================================
                 EMOJI PICKER
                 ================================================= -->

            @if (
              showEmojiPicker()
            ) {
              <div
                class="absolute bottom-14 left-0 z-50 w-[300px] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl"
              >
                <div
                  class="flex items-center justify-between border-b border-gray-200 px-3 py-2"
                >
                  <span
                    class="text-xs font-semibold text-gray-700"
                  >
                    {{ 'Emojis' | t }}
                  </span>

                  <button
                    mat-icon-button
                    type="button"
                    class="!h-7 !w-7"
                    [attr.aria-label]="'Close emoji picker' | t"
                    (click)="
                      closeEmojiPicker()
                    "
                  >
                    <mat-icon
                      class="!text-[18px]"
                    >
                      close
                    </mat-icon>
                  </button>
                </div>

                <!-- Formatting, for phones too: marks go around the selected words. -->
                <div class="flex items-center gap-1 border-b border-gray-200 px-2 py-1" role="group" [attr.aria-label]="'Text format' | t">
                  @for (format of formats; track format.mark) {
                    <button
                      type="button"
                      class="flex h-9 w-9 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100"
                      [attr.aria-label]="format.label"
                      [attr.title]="format.label"
                      (mousedown)="preventEmojiBlur($event)"
                      (click)="applyFormat(format.mark)"
                    >
                      <mat-icon aria-hidden="true">{{ format.icon }}</mat-icon>
                    </button>
                  }
                  <span class="ml-auto pr-1 text-[11px] text-gray-600">{{ '*bold* _italic_' | t }}</span>
                </div>

                <div
                  class="max-h-[240px] overflow-y-auto p-2"
                >
                  @for (
                    emoji of emojis;
                    track emoji
                  ) {
                    <button
                      type="button"
                      class="inline-flex h-10 w-10 items-center justify-center rounded-lg text-2xl transition hover:bg-gray-100 active:bg-gray-200"
                      [attr.aria-label]="
                        'Insert {0}' | t: [emoji]
                      "
                      [attr.title]="emoji"
                      (mousedown)="
                        preventEmojiBlur($event)
                      "
                      (click)="
                        insertEmoji(emoji)
                      "
                    >
                      {{ emoji }}
                    </button>
                  }
                </div>
              </div>
            }


            <!-- =================================================
                 ATTACHMENT MENU
                 ================================================= -->

            <div
              class="relative"
            >
              <button
                mat-icon-button
                type="button"
                [attr.aria-label]="'Attach file' | t"
                [attr.aria-expanded]="
                  showAttachmentMenu()
                "
                [disabled]="
                  store.isBusy()
                "
                (click)="
                  toggleAttachmentMenu(
                    $event
                  )
                "
              >
                <mat-icon>
                  attach_file
                </mat-icon>
              </button>

              @if (
                showAttachmentMenu()
              ) {
                <div
                  class="absolute bottom-12 left-0 z-50 w-52 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-xl"
                >

                  <button
                    type="button"
                    class="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50"
                    (click)="
                      choosePhotos()
                    "
                  >
                    <mat-icon class="text-brand">
                      image
                    </mat-icon>

                    <span>
                      Photos
                    </span>
                  </button>

                  <button
                    type="button"
                    class="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50"
                    (click)="
                      chooseVideos()
                    "
                  >
                    <mat-icon class="text-purple-600">
                      videocam
                    </mat-icon>

                    <span>
                      {{ 'Videos' | t }}
                    </span>
                  </button>

                  <button
                    type="button"
                    class="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50"
                    (click)="
                      chooseFiles()
                    "
                  >
                    <mat-icon class="text-gray-600">
                      folder
                    </mat-icon>

                    <span>
                      {{ 'Files' | t }}
                    </span>
                  </button>
                </div>
              }
            </div>


            <!-- =================================================
                 HIDDEN FILE INPUTS
                 ================================================= -->

            <input
              #photoInput
              type="file"
              accept="image/*"
              multiple
              class="hidden"
              (change)="
                onFilesSelected(
                  $event
                )
              "
            />

            <input
              #videoInput
              type="file"
              accept="video/*"
              multiple
              class="hidden"
              (change)="
                onFilesSelected(
                  $event
                )
              "
            />

            <input
              #fileInput
              type="file"
              multiple
              class="hidden"
              (change)="
                onFilesSelected(
                  $event
                )
              "
            />


            <!-- =================================================
                 EMOJI BUTTON
                 ================================================= -->

            <button
              mat-icon-button
              type="button"
              [attr.aria-label]="'Add emoji or format text' | t"
              [attr.aria-expanded]="
                showEmojiPicker()
              "
              [disabled]="
                store.isBusy()
              "
              (click)="
                toggleEmojiPicker(
                  $event
                )
              "
            >
              <mat-icon>
                sentiment_satisfied_alt
              </mat-icon>
            </button>


            <!-- =================================================
                 MESSAGE INPUT
                 ================================================= -->

            <mat-form-field appearance="outline" subscriptSizing="dynamic"
              class="zb-field zb-field--flush zb-field--grow zb-field--dense zb-field--on-teal">
              <textarea
                matInput
                #messageInput
                aria-label="Message"
                name="message"
                rows="1"
                maxlength="5000"
                [placeholder]="'Write a message...' | t"
                [(ngModel)]="messageContent"
                [disabled]="
                  store.isBusy()
                "
                (focus)="
                  rememberCursorPosition()
                "
                (click)="
                  rememberCursorPosition()
                "
                (keyup)="
                  rememberCursorPosition()
                "
                (select)="
                  rememberCursorPosition()
                "
                (keydown)="
                  onKeyDown($event)
                "
              ></textarea>
            </mat-form-field>


            <!-- =================================================
                 VOICE NOTE BUTTON
                 ================================================= -->

            @if (
              !messageContent().trim() &&
              selectedFiles().length === 0
            ) {
              <button
                mat-icon-button
                type="button"
                [attr.aria-label]="'Record voice note' | t"
                [disabled]="
                  store.isBusy()
                "
                [class.!text-red-600]="
                  isRecording()
                "
                (click)="
                  toggleRecording()
                "
              >
                <mat-icon>
                  {{
                    isRecording()
                      ? 'stop'
                      : 'mic'
                  }}
                </mat-icon>
              </button>
            }


            <!-- =================================================
                 SEND BUTTON
                 ================================================= -->

            @if (
              messageContent().trim() ||
              selectedFiles().length > 0
            ) {
              <button
                mat-icon-button
                type="submit"
                [attr.aria-label]="'Send message' | t"
                [disabled]="
                  store.isBusy()
                "
              >
                @if (
                  store.isBusy()
                ) {
                  <mat-icon
                    class="animate-spin"
                  >
                    refresh
                  </mat-icon>
                } @else {
                  <mat-icon>
                    send
                  </mat-icon>
                }
              </button>
            }
          </div>
        </form>
      </section>
    }
  `,
})
export class ChatWindowComponent
  implements OnDestroy {

  readonly store =
    inject(ChatStore);

  readonly callService =
    inject(ChatCallService);

  /**
   * Opens the mobile conversation drawer.
   *
   * The parent CommunityChatComponent owns the drawer state.
   */
  readonly openConversations =
    output<void>();


  @ViewChild('messageInput')
  private messageInput?: ElementRef<HTMLTextAreaElement>;


  @ViewChild('messageContainer')
  private messageContainer?: ElementRef<HTMLDivElement>;


  @ViewChild('photoInput')
  private photoInput?: ElementRef<HTMLInputElement>;


  @ViewChild('videoInput')
  private videoInput?: ElementRef<HTMLInputElement>;


  @ViewChild('fileInput')
  private fileInput?: ElementRef<HTMLInputElement>;


  readonly messageContent =
    signal('');

  /** The Market item the next message from the box is about (Market's Message). */
  readonly draftItem =
    signal<ChatItemRef | null>(null);


  readonly showEmojiPicker =
    signal(false);


  readonly showAttachmentMenu =
    signal(false);


  readonly selectedFiles =
    signal<File[]>([]);


  readonly isRecording =
    signal(false);


  private mediaRecorder:
    MediaRecorder | null = null;


  private mediaStream:
    MediaStream | null = null;


  private recordedChunks:
    Blob[] = [];


  private cursorStart = 0;


  private cursorEnd = 0;


  private previewUrls =
    new Map<string, string>();


  readonly emojis:
    readonly string[] = [
      '😀',
      '😃',
      '😄',
      '😁',
      '😆',
      '😅',
      '😂',
      '🤣',
      '😊',
      '🙂',
      '🙃',
      '😉',
      '😌',
      '😍',
      '🥰',
      '😘',
      '😎',
      '🤩',
      '🥳',
      '🤔',
      '🤗',

      '😢',
      '😭',
      '😮',
      '😲',
      '😡',
      '😤',
      '😱',
      '😴',
      '🤐',
      '🤨',

      '🙏',
      '👏',
      '🙌',
      '👍',
      '👎',
      '👌',
      '✌️',
      '🤝',
      '💪',
      '👋',
      '☝️',

      '❤️',
      '🧡',
      '💛',
      '💚',
      '💙',
      '💜',
      '🖤',
      '🤍',
      '💯',
      '🔥',
      '🎉',
      '✨',
      '⭐',
      '🌟',

      '🌍',
      '🌎',
      '🌏',
      '✈️',
      '🏠',
      '🏡',
      '💼',
      '🎓',
      '☕',
      '🍕',
      '🍔',
      '🎵',
      '🎶',
      '⚽',
      '🏀',

      '🚀',
      '💰',
      '🎯',
      '💡',
      '✅',
      '❌',
      '❗',
      '❓',
      '💬',
      '📱',
      '💻',
    ];


  constructor() {
    // A first message prepared by /community/chat?text= (service Contact),
    // or sent at once with &send=1 (Market's Is this still available?).
    effect(() => {
      const draft = this.newChat.pendingDraft();
      if (!draft || !this.store.activeConversationId()) return;
      untracked(() => {
        const send = this.newChat.pendingSend();
        const item = this.itemHandoff.pendingItem();
        this.newChat.pendingDraft.set('');
        this.newChat.pendingSend.set(false);
        this.itemHandoff.pendingItem.set(null);
        if (send) {
          void this.store.sendMessage(draft, item);
        } else if (!this.messageContent().trim()) {
          this.messageContent.set(draft);
          // Market's Message: the item goes with the first message sent from the box.
          this.draftItem.set(item);
        }
      });
    });

    effect(() => {
      this.store.messages();

      queueMicrotask(() => {
        this.scrollToBottom();
      });
    });
  }


  // ============================================================
  // MOBILE CONVERSATION MENU
  // ============================================================

  onConversationMenuOpened(): void {
    this.closeEmojiPicker();
    this.closeAttachmentMenu();
  }

  async selectConversationFromPopup(
    conversationId: string,
  ): Promise<void> {
    await this.store.openConversation(
      conversationId,
    );
  }

  conversationsWithMessages(): ChatConversation[] {
    return this.store
      .conversations()
      .filter(
        (conversation) =>
          !!conversation.lastMessage ||
          !!conversation.lastMessageAt,
      );
  }

  getParticipant(
    conversation: ChatConversation,
  ): ChatParticipant | null {
    const currentUserId =
      this.store.currentUser()?.id;

    return (
      conversation.participantInfo.find(
        (participant) =>
          participant.userId !== currentUserId,
      ) ?? null
    );
  }

  getUnreadCount(
    conversation: ChatConversation,
  ): number {
    const userId =
      this.store.currentUser()?.id;

    if (!userId) {
      return 0;
    }

    return conversation.unreadCounts?.[userId] ?? 0;
  }

  latestMessage(
    conversation: ChatConversation,
  ): string {
    const message =
      conversation.lastMessage?.trim();

    if (!message) {
      return 'No messages yet';
    }

    const userId =
      this.store.currentUser()?.id;

    return conversation.lastMessageSenderId === userId
      ? `You: ${message}`
      : message;
  }

  getInitials(
    displayName: string | null | undefined,
  ): string {
    if (!displayName?.trim()) {
      return '?';
    }

    const parts = displayName
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (parts.length === 1) {
      return parts[0].substring(0, 2).toUpperCase();
    }

    return (
      parts[0][0] +
      parts[parts.length - 1][0]
    ).toUpperCase();
  }

  formatConversationTime(value: unknown): string {
    if (!value) {
      return '';
    }

    let date: Date | null = null;

    if (
      typeof value === 'object' &&
      value !== null &&
      'toDate' in value &&
      typeof (value as { toDate?: unknown }).toDate === 'function'
    ) {
      date = (value as { toDate: () => Date }).toDate();
    } else if (value instanceof Date) {
      date = value;
    }

    if (!date) {
      return '';
    }

    const now = new Date();
    const difference = now.getTime() - date.getTime();
    const minute = 60 * 1000;
    const hour = 60 * minute;
    const day = 24 * hour;

    if (difference < minute) {
      return 'now';
    }

    if (difference < hour) {
      return `${Math.floor(difference / minute)}m`;
    }

    if (difference < day) {
      return `${Math.floor(difference / hour)}h`;
    }

    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      });
    }

    return date.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
    });
  }


  // ==============================================================
  // PARTICIPANT
  // ==============================================================

  // ==============================================================
  // BLOCK, MESSAGE SETTINGS, NEW MESSAGE
  // ==============================================================

  protected readonly privacy = inject(ChatPrivacyService);
  private readonly newChat = inject(NewChatService);
  private readonly itemHandoff = inject(ChatItemHandoffService);
  protected readonly i18n = inject(I18nService);
  protected readonly translations = inject(ChatTranslationService);
  protected readonly hasWords = hasWords;
  private readonly injector = inject(Injector);

  /** The seller pressed Mark as sold in the "About this item" bar. */
  readonly markingSold = signal(false);

  protected itemPath(item: ChatItemRef): string {
    return item.kind === 'service' ? '/services' : '/market';
  }

  /** Where the seller of the sold item is reviewed. */
  protected readonly sellerShop = signal<string[]>(['/market']);

  private readonly barItemId = computed(() => {
    const item = this.store.activeConversation()?.item;
    return item?.kind === 'market' ? item.id : '';
  });
  private readonly itemStates = signal<Partial<Record<string, 'open' | 'sold' | 'gone'>>>({});

  /**
   * The item of the "About this item" bar: open, sold, gone (deleted, or no
   * longer public) or loading. One read each time a conversation opens.
   */
  protected readonly itemState = computed(() => this.itemStates()[this.barItemId()] ?? 'loading');

  private readonly watchBarItem = effect(() => {
    this.store.activeConversationId();
    const id = this.barItemId();
    if (id) untracked(() => void this.loadItemState(id));
  });

  private async loadItemState(id: string): Promise<void> {
    let state: 'open' | 'sold' | 'gone' = 'open';
    try {
      const [{ MarketService }, { shopRoute }] = await Promise.all([import('../../../../market/market.service'), import('../../../../market/market.model')]);
      const item = await this.injector.get(MarketService).get(id);
      if (item === null) state = 'gone';
      else if (item?.status === 'sold') {
        state = 'sold';
        this.sellerShop.set(shopRoute(item));
      }
    } catch {
      // Offline: the bar works as before; the server still checks.
    }
    this.itemStates.update((states) => ({ ...states, [id]: state }));
  }

  /** "FCFA 15,000", or '' with no price. */
  itemPrice(item: ChatItemRef): string {
    return item.price > 0 && item.currency ? formatMoney(item.price, item.currency, this.i18n.language()) : '';
  }

  /** The seller closes the deal from the chat (Market loads only when used). */
  async markItemSold(item: ChatItemRef): Promise<void> {
    if (this.markingSold()) return;
    this.markingSold.set(true);
    try {
      const { MarketService } = await import('../../../../market/market.service');
      await this.injector.get(MarketService).setStatus(item.id, 'sold');
      this.itemStates.update((states) => ({ ...states, [item.id]: 'sold' }));
      this.toaster.success('Marked as sold.');
      const { MarketBuyerService } = await import('../../../../market/market-buyer.service');
      void this.injector.get(MarketBuyerService).ask(item.id, item.title);
    } catch {
      this.toaster.error('The item could not be marked as sold. Open it and try again.');
    } finally {
      this.markingSold.set(false);
    }
  }
  private readonly settingsDialog = inject(MatDialog);
  private readonly toaster = inject(HotToastService);
  private readonly loadPrivacy = void this.privacy.load();

  async toggleBlock(userId: string, name: string): Promise<void> {
    try {
      if (this.privacy.isBlocked(userId)) {
        await this.privacy.unblock(userId);
        this.toaster.success(`${name} can message you again.`);
      } else {
        await this.privacy.block(userId);
        this.toaster.success(`${name} is blocked. They can't send you messages.`);
      }
    } catch (error) {
      this.toaster.error(error instanceof Error ? error.message : 'Could not change the block.');
    }
  }

  openMessageSettings(): void {
    this.settingsDialog.open(ChatPrivacyDialogComponent, { width: '30rem', maxWidth: 'calc(100vw - 2rem)' });
  }

  startNewChat(): void {
    void this.newChat.choose();
  }


  // ==============================================================
  // ONE MESSAGE: COPY, FORWARD, DELETE
  // ==============================================================

  /** Right-click (or long-press on phones) opens the same menu as the ⋮ button. */
  openMessageMenu(event: Event, trigger: MatMenuTrigger): void {
    event.preventDefault();
    trigger.openMenu();
  }

  async copyMessage(message: ChatMessage): Promise<void> {
    try {
      await navigator.clipboard.writeText(message.content);
      this.toaster.success('Message copied.');
    } catch {
      this.toaster.error('Your browser did not allow copying. Select the text and copy it instead.');
    }
  }

  forwardMessage(message: ChatMessage): void {
    const uid = this.store.currentUser()?.id;
    if (!uid) return;
    const data: ForwardMessageDialogData = {
      conversations: this.store.conversations().filter((item) => item.id !== message.conversationId),
      currentUserId: uid,
      preview:
        message.content ||
        (message.attachment ? `📎 ${message.attachment.name}` : ''),
    };
    this.settingsDialog
      .open<ForwardMessageDialogComponent, ForwardMessageDialogData, string[]>(ForwardMessageDialogComponent, {
        data,
        width: '30rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .subscribe((ids) => {
        if (ids?.length) void this.sendForward(message, ids);
      });
  }

  private async sendForward(message: ChatMessage, ids: string[]): Promise<void> {
    try {
      const result = await this.store.forwardMessage(message, ids);
      const skipped = result.results.filter((item) => item.skipped);
      if (result.forwarded) {
        this.toaster.success(result.forwarded === 1 ? 'Message forwarded.' : `Message forwarded to ${result.forwarded} conversations.`);
      }
      if (skipped.length) {
        this.toaster.error(
          `${skipped.length === 1 ? 'One conversation was' : `${skipped.length} conversations were`} skipped: ${skipped[0].skipped}`,
        );
      }
      void this.store.loadConversations();
    } catch (error) {
      this.toaster.error(error instanceof Error ? error.message : 'The message could not be forwarded.');
    }
  }

  async deleteMessage(message: ChatMessage, forEveryone: boolean): Promise<void> {
    const question = forEveryone
      ? 'Delete this message for everyone? Both of you will see "This message was deleted", and any attachment is removed. This can\'t be undone.'
      : 'Delete this message for you? The other person still sees it.';
    if (!confirm(question)) return;
    try {
      await this.store.deleteMessage(message, forEveryone);
      this.toaster.success(forEveryone ? 'Message deleted for everyone.' : 'Message deleted for you.');
    } catch (error) {
      this.toaster.error(error instanceof Error ? error.message : 'The message could not be deleted.');
    }
  }

  otherParticipant() {
    const conversation =
      this.store.activeConversation();

    if (!conversation) {
      return null;
    }

    const currentUserId =
      this.store.currentUser()?.id;

    return (
      conversation.participantInfo.find(
        (participant) =>
          participant.userId !==
          currentUserId,
      ) ?? null
    );
  }


  // ==============================================================
  // CURRENT USER
  // ==============================================================

  isCurrentUser(
    senderId: string,
  ): boolean {
    return (
      senderId ===
      this.store.currentUser()?.id
    );
  }


  // ==============================================================
  // MESSAGE TIME
  // ==============================================================

  formatMessageTime(
    timestamp: {
      toDate: () => Date;
    } | null,
  ): string {
    if (!timestamp) {
      return '';
    }

    const date =
      timestamp.toDate();

    return date.toLocaleTimeString(
      [],
      {
        hour: 'numeric',
        minute: '2-digit',
      },
    );
  }


  // ==============================================================
  // FILE SIZE
  // ==============================================================

  formatFileSize(
    size: number,
  ): string {
    if (
      !Number.isFinite(size) ||
      size <= 0
    ) {
      return '0 B';
    }

    const units = [
      'B',
      'KB',
      'MB',
      'GB',
    ];

    let value = size;

    let unitIndex = 0;

    while (
      value >= 1024 &&
      unitIndex <
        units.length - 1
    ) {
      value /= 1024;

      unitIndex++;
    }

    return `${value.toFixed(
      value >= 10 ||
        unitIndex === 0
        ? 0
        : 1,
    )} ${units[unitIndex]}`;
  }


  // ==============================================================
  // VOICE CALL
  // ==============================================================

  async startVoiceCall(): Promise<void> {
    const conversation = this.store.activeConversation();
    const participant = this.otherParticipant();

    if (!conversation || !participant?.userId) {
      return;
    }

    try {
      await this.callService.startVoiceCall(
        conversation.id,
        participant.userId,
      );
    } catch (error) {
      // ChatCallService logs the technical error.
      this.callRefused(error, participant.displayName);
    }
  }

  async startVideoCall(): Promise<void> {
  const conversation =
    this.store.activeConversation();

  const participant =
    this.otherParticipant();

  if (
    !conversation ||
    !participant?.userId
  ) {
    return;
  }

  try {
    await this.callService.startVideoCall(
      conversation.id,
      participant.userId,
    );
  } catch (error) {
    // ChatCallService logs the technical error.
    this.callRefused(error, participant.displayName);
  }
}

  /** A call Firestore refused (the other person blocked you), or another failure. */
  private callRefused(error: unknown, name: string): void {
    const message = error instanceof Error ? error.message : String(error);
    this.toaster.error(
      /permission|insufficient/i.test(message)
        ? `${name || 'This person'} isn't accepting calls from you.`
        : 'The call could not be started. Check your microphone or camera permission and try again.',
    );
  }


  // ==============================================================
  // SEND MESSAGE
  // ==============================================================

  async sendMessage(
    event: SubmitEvent,
  ): Promise<void> {
    event.preventDefault();

    this.closeEmojiPicker();

    this.closeAttachmentMenu();

    const content =
      this.messageContent().trim();

    const files =
      this.selectedFiles();

    if (
      !content &&
      files.length === 0
    ) {
      return;
    }

    if (
      this.store.isBusy()
    ) {
      return;
    }

    /*
     * Attachment messages are sent one attachment
     * per ChatMessage because the existing model uses
     * `attachment?: ChatAttachment | null`.
     */
    if (
      files.length > 0
    ) {
      const messageIds =
        await this.store.sendAttachments(
          files,
          content,
        );

      if (
        messageIds.length > 0
      ) {
        this.clearSelectedFiles();

        this.messageContent.set('');

        this.resetCursor();
      }

      return;
    }

    const messageId =
      await this.store.sendMessage(
        content,
        this.draftItem(),
      );

    if (messageId) {
      this.messageContent.set('');
      this.draftItem.set(null);

      this.resetCursor();
    }
  }


  // ==============================================================
  // KEYBOARD
  // ==============================================================

  onKeyDown(
    event: KeyboardEvent,
  ): void {
    const mark = { b: '*', i: '_' }[event.key.toLowerCase()];
    if (mark && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey) {
      event.preventDefault();
      this.rememberCursorPosition();
      this.applyFormat(mark);
      return;
    }

    if (
      event.key !==
      'Enter'
    ) {
      return;
    }

    if (
      event.shiftKey
    ) {
      return;
    }

    event.preventDefault();

    void this.sendMessage(
      new SubmitEvent('submit'),
    );
  }


  // ==============================================================
  // ATTACHMENT MENU
  // ==============================================================

  toggleAttachmentMenu(
    event: MouseEvent,
  ): void {
    event.stopPropagation();

    this.closeEmojiPicker();

    this.showAttachmentMenu.update(
      (visible) => !visible,
    );
  }


  closeAttachmentMenu(): void {
    this.showAttachmentMenu.set(
      false,
    );
  }


  choosePhotos(): void {
    this.closeAttachmentMenu();

    this.photoInput?.nativeElement.click();
  }


  chooseVideos(): void {
    this.closeAttachmentMenu();

    this.videoInput?.nativeElement.click();
  }


  chooseFiles(): void {
    this.closeAttachmentMenu();

    this.fileInput?.nativeElement.click();
  }


  // ==============================================================
  // FILE SELECTION
  // ==============================================================

  onFilesSelected(
    event: Event,
  ): void {
    const input =
      event.target as HTMLInputElement;

    const files =
      Array.from(
        input.files ?? [],
      );

    /*
     * Reset the input so selecting the same
     * file again still fires change.
     */
    input.value = '';

    if (
      files.length === 0
    ) {
      return;
    }

    this.addSelectedFiles(
      files,
    );
  }


  private addSelectedFiles(
    files: File[],
  ): void {
    const current =
      this.selectedFiles();

    const merged = [
      ...current,
      ...files,
    ];

    this.selectedFiles.set(
      merged,
    );
  }


  removeFile(
    index: number,
  ): void {
    const files =
      this.selectedFiles();

    if (
      index < 0 ||
      index >= files.length
    ) {
      return;
    }

    const file =
      files[index];

    this.revokePreviewUrl(
      file,
    );

    this.selectedFiles.set(
      files.filter(
        (_, itemIndex) =>
          itemIndex !== index,
      ),
    );
  }


  clearSelectedFiles(): void {
    for (
      const file of this.selectedFiles()
    ) {
      this.revokePreviewUrl(
        file,
      );
    }

    this.selectedFiles.set([]);
  }


  // ==============================================================
  // FILE PREVIEWS
  // ==============================================================

  fileKey(
    file: File,
    index: number,
  ): string {
    return [
      file.name,
      file.size,
      file.lastModified,
      index,
    ].join(':');
  }


  getPreviewUrl(
    file: File,
    _index: number,
  ): string {
    const existing =
      this.previewUrls.get(
        this.fileKey(
          file,
          0,
        ),
      );

    if (existing) {
      return existing;
    }

    const url =
      URL.createObjectURL(
        file,
      );

    this.previewUrls.set(
      this.fileKey(
        file,
        0,
      ),
      url,
    );

    return url;
  }


  private revokePreviewUrl(
    file: File,
  ): void {
    const key =
      this.fileKey(
        file,
        0,
      );

    const url =
      this.previewUrls.get(
        key,
      );

    if (!url) {
      return;
    }

    URL.revokeObjectURL(
      url,
    );

    this.previewUrls.delete(
      key,
    );
  }


  // ==============================================================
  // OPEN ATTACHMENT
  // ==============================================================

  openAttachment(
    message: ChatMessage,
  ): void {
    const attachment =
      message.attachment;

    if (!attachment) {
      return;
    }

    window.open(
      attachment.url,
      '_blank',
      'noopener,noreferrer',
    );
  }


  // ==============================================================
  // EMOJI PICKER
  // ==============================================================

  toggleEmojiPicker(
    event: MouseEvent,
  ): void {
    event.stopPropagation();

    this.closeAttachmentMenu();

    this.rememberCursorPosition();

    this.showEmojiPicker.update(
      (visible) => !visible,
    );
  }


  closeEmojiPicker(): void {
    this.showEmojiPicker.set(
      false,
    );
  }


  preventEmojiBlur(
    event: MouseEvent,
  ): void {
    event.preventDefault();
  }


  rememberCursorPosition(): void {
    const textarea =
      this.messageInput
        ?.nativeElement;

    if (!textarea) {
      return;
    }

    this.cursorStart =
      textarea.selectionStart ??
      0;

    this.cursorEnd =
      textarea.selectionEnd ??
      this.cursorStart;
  }


  protected readonly formats = [
    { mark: '*', icon: 'format_bold', label: 'Bold' },
    { mark: '_', icon: 'format_italic', label: 'Italic' },
    { mark: '~', icon: 'strikethrough_s', label: 'Crossed out' },
    { mark: '`', icon: 'code', label: 'Code' },
  ];

  /** Puts *, _, ~ or ` around the selected words (Ctrl+B, Ctrl+I). */
  applyFormat(mark: string): void {
    const content = this.messageContent();
    const start = Math.min(this.cursorStart, content.length);
    const end = Math.max(start, Math.min(this.cursorEnd, content.length));
    const result = toggleMark(content, start, end, mark);
    if (result.text.length > 5000) return;
    this.messageContent.set(result.text);
    this.cursorStart = result.start;
    this.cursorEnd = result.end;
    this.showEmojiPicker.set(false);
    // Set here as well as through ngModel (a moment later, same text, which
    // keeps the selection), so the words stay selected.
    const textarea = this.messageInput?.nativeElement;
    if (!textarea) return;
    textarea.value = result.text;
    textarea.focus();
    textarea.setSelectionRange(result.start, result.end);
  }


  insertEmoji(
    emoji: string,
  ): void {
    const content =
      this.messageContent();

    const start =
      Math.max(
        0,
        Math.min(
          this.cursorStart,
          content.length,
        ),
      );

    const end =
      Math.max(
        start,
        Math.min(
          this.cursorEnd,
          content.length,
        ),
      );

    const updatedContent =
      content.slice(
        0,
        start,
      ) +
      emoji +
      content.slice(
        end,
      );

    this.messageContent.set(
      updatedContent,
    );

    const newCursorPosition =
      start + emoji.length;

    this.cursorStart =
      newCursorPosition;

    this.cursorEnd =
      newCursorPosition;

    this.showEmojiPicker.set(
      false,
    );

    requestAnimationFrame(
      () => {
        const textarea =
          this.messageInput
            ?.nativeElement;

        if (!textarea) {
          return;
        }

        textarea.focus();

        textarea.setSelectionRange(
          newCursorPosition,
          newCursorPosition,
        );
      },
    );
  }


  // ==============================================================
  // VOICE RECORDING
  // ==============================================================

  async toggleRecording(): Promise<void> {
    if (
      this.isRecording()
    ) {
      this.stopRecording();

      return;
    }

    await this.startRecording();
  }


  private async startRecording(): Promise<void> {
    if (
      typeof MediaRecorder ===
      'undefined'
    ) {
      return;
    }

    try {
      this.mediaStream =
        await navigator.mediaDevices.getUserMedia(
          {
            audio: true,
          },
        );

      this.recordedChunks = [];

      const mimeType =
        this.getSupportedAudioMimeType();

      this.mediaRecorder =
        mimeType
          ? new MediaRecorder(
              this.mediaStream,
              {
                mimeType,
              },
            )
          : new MediaRecorder(
              this.mediaStream,
            );

      this.mediaRecorder.ondataavailable =
        (event: BlobEvent) => {
          if (
            event.data.size > 0
          ) {
            this.recordedChunks.push(
              event.data,
            );
          }
        };

      this.mediaRecorder.onstop =
        () => {
          void this.handleRecordingComplete();
        };

      this.mediaRecorder.start();

      this.isRecording.set(
        true,
      );
    } catch {
      this.cleanupRecording();

      this.isRecording.set(
        false,
      );
    }
  }


  private stopRecording(): void {
    const recorder =
      this.mediaRecorder;

    if (!recorder) {
      this.cleanupRecording();

      this.isRecording.set(
        false,
      );

      return;
    }

    if (
      recorder.state !==
      'inactive'
    ) {
      recorder.stop();
    }

    this.isRecording.set(
      false,
    );
  }


  private async handleRecordingComplete(): Promise<void> {
    const chunks =
      this.recordedChunks;

    if (
      chunks.length === 0
    ) {
      this.cleanupRecording();

      return;
    }

    const mimeType =
      this.mediaRecorder?.mimeType ||
      'audio/webm';

    const blob =
      new Blob(
        chunks,
        {
          type: mimeType,
        },
      );

    const extension =
      this.getAudioExtension(
        mimeType,
      );

    const file =
      new File(
        [
          blob,
        ],
        `voice-note-${Date.now()}.${extension}`,
        {
          type: mimeType,
          lastModified:
            Date.now(),
        },
      );

    this.cleanupRecording();

    /*
     * A voice note is immediately sent as an audio
     * ChatMessage using the same attachment pipeline.
     */
    if (
      !this.store.activeConversation()
    ) {
      return;
    }

 await this.store.sendMessageWithAttachment(
  '',
  file,
);
  }


  private getSupportedAudioMimeType(): string {
    const supportedTypes = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/mp4',
    ];

    for (
      const type of supportedTypes
    ) {
      if (
        MediaRecorder.isTypeSupported(
          type,
        )
      ) {
        return type;
      }
    }

    return '';
  }


  private getAudioExtension(
    mimeType: string,
  ): string {
    const normalized =
      mimeType.toLowerCase();

    if (
      normalized.includes(
        'mp4',
      )
    ) {
      return 'm4a';
    }

    if (
      normalized.includes(
        'ogg',
      )
    ) {
      return 'ogg';
    }

    return 'webm';
  }


  private cleanupRecording(): void {
    if (
      this.mediaStream
    ) {
      for (
        const track of this.mediaStream.getTracks()
      ) {
        track.stop();
      }
    }

    this.mediaStream =
      null;

    this.mediaRecorder =
      null;

    this.recordedChunks = [];
  }


  // ==============================================================
  // ESCAPE
  // ==============================================================

  @HostListener(
    'document:keydown.escape',
  )
  onEscape(): void {
    if (
      this.showEmojiPicker()
    ) {
      this.closeEmojiPicker();
    }

    if (
      this.showAttachmentMenu()
    ) {
      this.closeAttachmentMenu();
    }
  }


  // ==============================================================
  // MARK AS READ
  // ==============================================================

  markAsRead(
    messageId: string,
  ): void {
    const message =
      this.store
        .messages()
        .find(
          (item) =>
            item.id ===
            messageId,
        );

    if (!message) {
      return;
    }

    void this.store.markMessageAsRead(
      message,
    );
  }


  // ==============================================================
  // RESET CURSOR
  // ==============================================================

  private resetCursor(): void {
    this.cursorStart = 0;

    this.cursorEnd = 0;
  }


  // ==============================================================
  // SCROLL
  // ==============================================================

  private scrollToBottom(): void {
    const container =
      this.messageContainer
        ?.nativeElement;

    if (!container) {
      return;
    }

    container.scrollTop =
      container.scrollHeight;
  }


  // ==============================================================
  // DESTROY
  // ==============================================================

  ngOnDestroy(): void {
    this.cleanupRecording();

    this.clearSelectedFiles();

    for (
      const url of this.previewUrls.values()
    ) {
      URL.revokeObjectURL(
        url,
      );
    }

    this.previewUrls.clear();
  }
}