import { Injectable, signal } from '@angular/core';

import { ChatItemRef } from '../models/chat-message.model';

/**
 * The Market item a buyer is writing about, handed from the item page
 * (Is this still available?, Message, Make an offer) to Messages, which
 * attaches it to the first message as a card. Kept apart from
 * NewChatService so Market does not load the chat code.
 */
@Injectable({ providedIn: 'root' })
export class ChatItemHandoffService {
  readonly pendingItem = signal<ChatItemRef | null>(null);
}
