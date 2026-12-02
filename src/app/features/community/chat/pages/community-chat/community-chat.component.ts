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
    <!-- Pinned between Zebron's top bar (64px, 56px from lg) and the bottom of
         the screen, so the page itself never scrolls: only the messages scroll,
         and the conversation header and message box always stay visible.
         Phones and tablets: while the bottom app bar (Back, Home…) shows, the chat
         gets shorter by its height (--zb-app-nav-offset, 0 when hidden or on computers),
         so the message box sits just above it instead of under it. -->
    <main
      class="fixed inset-x-0 bottom-0 top-16 z-10 mx-auto flex max-w-7xl flex-col bg-[var(--mat-sys-surface)] pb-[var(--zb-app-nav-offset,0px)] transition-[padding] duration-300 ease-out motion-reduce:transition-none md:px-4 md:pt-3 md:pb-[calc(0.75rem+var(--zb-app-nav-offset,0px))] lg:top-14 lg:px-6"
    >
      <!-- ======================================================
           PAGE HEADER
           ====================================================== -->
      <!-- Phones: no page title, so the whole chat (and the message box) fits the screen. -->
      <!-- Larger screens: a compact light-teal title bar. -->
      <header
        class="mb-2 flex items-center gap-3 rounded-xl border border-[#007979]/15 bg-[#E8F4F4] px-3 py-2 max-md:hidden"
      >
        <div
          class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#007979]"
          aria-hidden="true"
        >
          <mat-icon class="!h-5 !w-5 !text-[20px]">
            forum
          </mat-icon>
        </div>

        <div class="flex min-w-0 items-baseline gap-3">
          <h1
            class="text-lg font-semibold text-[#032D42]"
          >
            Messages
          </h1>

          <p
            class="truncate text-sm text-slate-600"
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
          <app-chat-list class="block h-full min-h-0" />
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
          <app-chat-list class="block h-full min-h-0" />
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
    this.chatStore.leave();
  }
}
