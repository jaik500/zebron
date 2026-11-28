import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { HotToastService } from '@ngxpert/hot-toast';
import { firstValueFrom } from 'rxjs';

import { CommunityUserService } from '../../services/community-user.service';
import { NewMessageDialogComponent } from '../components/new-message-dialog/new-message-dialog.component';
import { ChatParticipant } from '../models/chat-participant.model';
import { ChatStore } from '../store/chat.store';

/**
 * Starting a chat from anywhere:
 *   - choose()      the New message box (pencil on Messages)
 *   - withUser(id)  a member's Message button (profile, Members page),
 *                   usually through /community/chat?to={userId}
 *
 * Opens the existing conversation with that person when there is one.
 * When their chat settings don't allow it (blocked, people they follow
 * only, nobody new), Firestore refuses and a short message explains.
 */
@Injectable({ providedIn: 'root' })
export class NewChatService {
  private readonly dialog = inject(MatDialog);
  private readonly store = inject(ChatStore);
  private readonly router = inject(Router);
  private readonly toast = inject(HotToastService);
  private readonly users = inject(CommunityUserService);

  async choose(): Promise<void> {
    const ref = this.dialog.open(NewMessageDialogComponent, {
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
    const conversationId = await this.store.startDirectConversation(person);
    if (conversationId) {
      if (!this.router.url.startsWith('/community/chat')) {
        await this.router.navigate(['/community/chat']);
      }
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
}
