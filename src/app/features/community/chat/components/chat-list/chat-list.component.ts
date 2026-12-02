import {
  ChangeDetectionStrategy,
  Component,
  inject,
  output,
} from '@angular/core';

import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import {
  ChatConversation,
} from '../../models/chat-conversation.model';

import {
  ChatStore,
} from '../../store/chat.store';

import { MatDialog } from '@angular/material/dialog';
import { NewChatService } from '../../services/new-chat.service';
import { ChatPrivacyDialogComponent } from '../chat-privacy-dialog/chat-privacy-dialog.component';


@Component({
  selector: 'app-chat-list',
  standalone: true,
  imports: [
    MatButtonModule,
    MatIconModule,
  ],
  changeDetection:
    ChangeDetectionStrategy.OnPush,

  template: `

    <section
      class="flex h-full min-h-0 flex-col bg-white"
    >

      <!-- ======================================================
           HEADER
           ====================================================== -->

      <!-- Same light teal and height as the conversation header beside it
           (h-12 on phones, h-14 from sm), so their bottom lines meet; it stays
           put while the list below scrolls. -->
      <header
        class="flex h-12 sm:h-14 shrink-0 items-center justify-between border-b border-[#007979]/15 bg-[#E8F4F4] px-3 sm:px-4"
      >

        <div>
          <h2
            class="text-base font-semibold text-gray-900"
          >
            Messages
          </h2>

          <p
            class="text-xs text-gray-500"
            aria-live="polite"
          >
            <!-- Background refresh: the list stays; only this line changes. -->
            {{ store.refreshing() ? 'Updating…' : 'Your conversations' }}
          </p>
        </div>

        <div class="flex items-center">
        <button
          mat-icon-button
          type="button"
          aria-label="Message settings"
          title="Message settings"
          (click)="openSettings()"
        >
          <mat-icon>settings</mat-icon>
        </button>
        <button
          mat-icon-button
          type="button"
          aria-label="Start a new conversation"
          matTooltip="New conversation"
          (click)="startNew()"
        >
          <mat-icon>
            edit
          </mat-icon>
        </button>
        </div>

      </header>


      <!-- ======================================================
           LOADING
           ====================================================== -->

      @if (store.loading()) {

        <div
          class="flex flex-1 items-center justify-center px-4"
        >

          <div
            class="text-sm text-gray-500"
          >
            Loading conversations...
          </div>

        </div>

      }


      <!-- ======================================================
           ERROR
           ====================================================== -->

      @else if (store.error()) {

        <div
          class="m-4 rounded-lg border border-red-200 bg-red-50 p-3"
        >

          <div
            class="text-sm text-red-700"
          >
            {{ store.error() }}
          </div>

        </div>

      }


      <!-- ======================================================
           EMPTY
           ====================================================== -->

      @else if (store.isEmpty()) {

        <div
          class="flex flex-1 flex-col items-center justify-center px-6 text-center"
        >

          <mat-icon
            class="mb-3 !h-10 !w-10 !text-[40px] text-gray-400"
          >
            chat_bubble_outline
          </mat-icon>

          <h3
            class="text-sm font-semibold text-gray-800"
          >
            No conversations yet
          </h3>

          <p
            class="mt-1 text-xs text-gray-500"
          >
            Start a conversation with someone
            in the Zebron community.
          </p>

          <button
            mat-stroked-button
            type="button"
            class="mt-4"
            (click)="startNew()"
          >
            <mat-icon>
              add
            </mat-icon>

            New conversation
          </button>

        </div>

      }


      <!-- ======================================================
           CONVERSATIONS
           ====================================================== -->

      @else {

        <div
          class="flex-1 overflow-y-auto"
        >

          @for (
            conversation of store.conversations();
            track conversation.id
          ) {

            <button
              type="button"
              class="flex w-full items-center gap-3 border-b px-4 py-3 text-left transition hover:bg-gray-50"
              [class.bg-gray-100]="
                store.activeConversationId() ===
                conversation.id
              "
              (click)="selectConversation(conversation)"
            >

              <!-- AVATAR -->

              <div
                class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-200"
              >

               @if (
  otherParticipant(conversation).photoUrl
) {

  <img loading="lazy" decoding="async"
    class="h-full w-full object-cover"
    [src]="
      otherParticipant(conversation).photoUrl
    "
    alt=""
  />

} @else {

                  <mat-icon
                    class="text-gray-500"
                  >
                    person
                  </mat-icon>

                }

              </div>


              <!-- CONTENT -->

              <div
                class="min-w-0 flex-1"
              >

                <div
                  class="truncate text-sm font-medium text-gray-900"
                >
                {{
  otherParticipant(conversation)
    .displayName ||
  'Zebron Community Member'
}}
                </div>

                <div
                  class="mt-0.5 truncate text-xs text-gray-500"
                >
                  {{
                    conversation.lastMessage ||
                    'Start a conversation'
                  }}
                </div>

              </div>

            </button>

          }

        </div>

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

  /** The pencil: pick a member and open (or start) the chat with them. */
  startNew(): void {
    this.newConversation.emit();
    void this.newChat.choose();
  }

  openSettings(): void {
    this.dialog.open(ChatPrivacyDialogComponent, { width: '30rem', maxWidth: 'calc(100vw - 2rem)' });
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
