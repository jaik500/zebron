import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnDestroy,
  OnInit,
} from '@angular/core';

import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router } from '@angular/router';
import { NewChatService } from '../../services/new-chat.service';
import { CommunityScopeService } from '../../../services/community-scope.service';

import {
  ChatListComponent,
} from '../../components/chat-list/chat-list.component';

import {
  ChatWindowComponent,
} from '../../components/chat-window/chat-window.component';

import {
  ChatStore,
} from '../../store/chat.store';

import {
  ChatCallPanelComponent,
} from '../../components/chat-call-panel/chat-call-panel.component';


@Component({
  selector: 'app-community-chat',
  standalone: true,
  imports: [
    ChatListComponent,
    ChatWindowComponent,
    MatIconModule,
    ChatCallPanelComponent,
  ],
  changeDetection:
    ChangeDetectionStrategy.OnPush,
  template: `
    <main
      class="mx-auto mt-14 flex h-[calc(100dvh-3.5rem)] max-w-7xl flex-col md:h-[calc(100dvh-64px)] md:px-4 md:py-3 lg:px-6"
    >
      <!-- ======================================================
           PAGE HEADER
           ====================================================== -->
      <!-- Phones: no page title, so the whole chat (and the message box) fits the screen. -->
      <header
        class="mb-3 flex items-center gap-3 max-md:hidden"
      >
        <div
          class="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50"
        >
          <mat-icon
            class="text-blue-600"
          >
            forum
          </mat-icon>
        </div>

        <div>
          <h1
            class="text-xl font-semibold text-gray-900"
          >
            Messages
          </h1>

          <p
            class="text-sm text-gray-500 hidden sm:block"
          >
            {{ organizationScope ? 'Connect privately with members of your organization.' : 'Connect privately with members of the Zebron community.' }}
          </p>
        </div>
      </header>

      <!-- ======================================================
           DESKTOP CHAT WORKSPACE

           Desktop keeps the existing two-column layout.
           ====================================================== -->
      <section
        class="hidden min-h-0 flex-1 overflow-hidden rounded-xl border bg-white shadow-sm md:grid md:grid-cols-[300px_minmax(0,1fr)]"
      >
        <aside
          class="min-h-0 border-r"
        >
          <app-chat-list />
        </aside>

        <div
          class="min-h-0"
        >
          <app-chat-window
            class="block h-full min-h-0"
          />
        </div>
      </section>

      <!-- ======================================================
           MOBILE CHAT

           There is intentionally no mobile side drawer here.
           The active chat's forum button opens the conversation
           list as a popup menu over the chat, matching the
           requested Messages/Chats interaction.
           ====================================================== -->
      <section
        class="min-h-0 flex-1 overflow-hidden bg-white md:hidden"
      >
        @if (chatStore.activeConversation()) {
          <app-chat-window
            class="block h-full min-h-0"
          />
        } @else {
          <app-chat-list />
        }
      </section>

      <app-chat-call-panel />
    </main>
  `,
})
export class CommunityChatComponent
  implements OnInit, OnDestroy {

  readonly chatStore =
    inject(ChatStore);

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly newChat = inject(NewChatService);
  protected readonly organizationScope = !!inject(CommunityScopeService).organizationId();

  async ngOnInit(): Promise<void> {
    await this.chatStore
      .loadConversations();

    // /community/chat?to={userId}: a member's Message button.
    const to = this.route.snapshot.queryParamMap.get('to');
    if (to && /^[A-Za-z0-9_-]{1,128}$/.test(to)) {
      await this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
      await this.newChat.withUser(to);
    }
  }

  ngOnDestroy(): void {
    this.chatStore.clear();
  }
}
