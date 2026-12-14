import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { HotToastService } from '@ngxpert/hot-toast';
import { firstValueFrom } from 'rxjs';

import { CommunityScopeService } from '../../services/community-scope.service';
import { CommunityUserService } from '../../services/community-user.service';
import { NewMessageDialogComponent, NewMessageDialogData } from '../components/new-message-dialog/new-message-dialog.component';
import { ChatParticipant } from '../models/chat-participant.model';
import { ChatStore } from '../store/chat.store';
import { OrganizationMessagingService, callableMessage } from './organization-messaging.service';

/**
 * Starting a chat from anywhere:
 *   - choose()      the New message box (pencil on Messages)
 *   - withUser(id)  a member's Message button (profile, Members page),
 *                   usually through /community/chat?to={userId}
 *
 * Public Community: the browser creates the conversation (firestore.rules
 * check the other person's message settings).
 * Organization Messages (/partner/org/{id}/community/chat): the
 * startOrganizationConversation function checks the organization's
 * setting and membership and creates it.
 * Either way an existing conversation with that person opens instead.
 */
@Injectable({ providedIn: 'root' })
export class NewChatService {
  /**
   * Text to put in the message box of the next conversation opened (not
   * sent): /community/chat?to=…&text=… from a service listing's Contact.
   * The chat window takes it once and clears it.
   */
  readonly pendingDraft = signal('');
  /**
   * Send pendingDraft at once instead of leaving it in the box
   * (/community/chat?…&send=1: Market's "Is this still available?" and
   * "Make an offer", which the buyer tapped on purpose).
   */
  readonly pendingSend = signal(false);

  private readonly dialog = inject(MatDialog);
  private readonly store = inject(ChatStore);
  private readonly router = inject(Router);
  private readonly toast = inject(HotToastService);
  private readonly users = inject(CommunityUserService);
  private readonly scope = inject(CommunityScopeService);
  private readonly organizationMessaging = inject(OrganizationMessagingService);

  /** The Messages page of the current Community. */
  chatRoute(): string[] {
    return [...this.scope.homeRoute(), 'chat'];
  }

  async choose(): Promise<void> {
    const data: NewMessageDialogData = { organizationId: this.scope.organizationId() };
    const ref = this.dialog.open(NewMessageDialogComponent, {
      data,
      width: '30rem',
      maxWidth: 'calc(100vw - 2rem)',
      autoFocus: 'first-tabbable',
    });
    const person = await firstValueFrom(ref.afterClosed());
    if (person) {
      await this.start(person);
    }
  }

  async withUser(userId: string): Promise<void> {
    if (this.scope.organizationId()) {
      await this.start({ userId, displayName: 'this member' });
      return;
    }
    const profile = await this.users.getUserById(userId).catch(() => null);
    if (!profile) {
      this.toast.error('That member could not be found.');
      return;
    }
    await this.start({
      userId: profile.id,
      displayName: profile.displayName || 'Community member',
      ...(profile.photoUrl ? { photoUrl: profile.photoUrl } : {}),
    });
  }

  private async start(person: ChatParticipant): Promise<void> {
    const organizationId = this.scope.organizationId();
    if (organizationId) {
      try {
        const conversationId = await this.organizationMessaging.start(organizationId, person.userId);
        await this.store.loadConversations();
        await this.store.openConversation(conversationId);
        await this.goToMessages();
      } catch (error) {
        this.toast.error(callableMessage(error, 'The conversation could not be started.'));
      }
      return;
    }

    // Restricted Network: restricted members do not message each other.
    const unreachable = await this.users.unreachableIds([person.userId]).catch(() => new Set<string>());
    if (unreachable.has(person.userId)) {
      this.toast.error('That member could not be found.');
      return;
    }

    const conversationId = await this.store.startDirectConversation(person);
    if (conversationId) {
      await this.goToMessages();
      return;
    }
    const error = this.store.error() ?? '';
    this.toast.error(
      /permission|insufficient/i.test(error)
        ? `${person.displayName} isn't accepting new messages from you.`
        : error || 'The conversation could not be started.',
    );
    this.store.clearError();
  }

  private async goToMessages(): Promise<void> {
    const path = this.chatRoute().join('/').replace(/^\/+/, '/');
    if (!this.router.url.startsWith(path)) {
      await this.router.navigate(this.chatRoute());
    }
  }
}
