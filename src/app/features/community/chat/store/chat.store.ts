import {
  computed,
  inject,
} from '@angular/core';

import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';

import type { Unsubscribe } from 'firebase/firestore';

import { AuthService } from '../../../../core/services/auth.service';
import { LoggerService } from '../../../../core/services/logger.service';
import { CommunityScopeService } from '../../services/community-scope.service';
import { CommunityUserService } from '../../services/community-user.service';

import {
  ChatConversation,
} from '../models/chat-conversation.model';

import {
  ChatAttachment,
  ChatMessage,
  ChatMessageType,
  ChatItemRef,
} from '../models/chat-message.model';

import {
  ChatParticipant,
} from '../models/chat-participant.model';

import {
  ChatService,
  type ForwardMessageResult,
} from '../services/chat.service';


// ================================================================
// STATE
// ================================================================

interface ChatState {
  conversations: ChatConversation[];
  activeConversation: ChatConversation | null;
  messages: ChatMessage[];

  loading: boolean;
  /** Reloading in the background while the conversations already shown stay. */
  refreshing: boolean;
  /** Whose conversations, in which community (uid|organizationId), are in `conversations`. */
  conversationsKey: string | null;
  messagesLoading: boolean;
  sending: boolean;
  uploading: boolean;
  uploadProgress: number;

  error: string | null;
  messagesError: string | null;
  activeConversationId: string | null;
}


// ================================================================
// INITIAL STATE
// ================================================================

const initialState: ChatState = {
  conversations: [],
  activeConversation: null,
  messages: [],

  loading: false,
  refreshing: false,
  conversationsKey: null,
  messagesLoading: false,
  sending: false,
  uploading: false,
  uploadProgress: 0,

  error: null,
  messagesError: null,
  activeConversationId: null,
};


// ================================================================
// STORE
// ================================================================

export const ChatStore = signalStore(
  {
    providedIn: 'root',
  },

  withState(initialState),

  withComputed((store) => {
    const authService = inject(AuthService);

    return {
      currentUser: computed(() => authService.user()),

      unreadMessageCount: computed(() => {
        const user = authService.user();

        if (!user) {
          return 0;
        }

        return store.messages().filter((message) => {
          if (message.senderId === user.id) {
            return false;
          }

          return !message.readBy.includes(user.id);
        }).length;
      }),

      /** The open conversation without the messages you deleted for yourself. */
      visibleMessages: computed(() => {
        const uid = authService.user()?.id;
        return store.messages().filter((message) => !uid || !message.hiddenFor?.includes(uid));
      }),

      hasActiveConversation: computed(
        () => !!store.activeConversation(),
      ),

      hasMessages: computed(
        () => store.messages().length > 0,
      ),

      isEmpty: computed(
        () =>
          !store.loading() &&
          store.conversations().length === 0,
      ),

      activeParticipants: computed(
        () => store.activeConversation()?.participantInfo ?? [],
      ),

      isBusy: computed(
        () => store.sending() || store.uploading(),
      ),
    };
  }),

  withMethods((store) => {
    const chatService = inject(ChatService);
    const authService = inject(AuthService);
    const logger = inject(LoggerService);
    const scope = inject(CommunityScopeService);
    const communityUsers = inject(CommunityUserService);

    let messageSubscription: Unsubscribe | null = null;

    /**
     * Last messages seen per conversation (this tab only, cleared on sign-out
     * and with clear()), so reopening a conversation shows them at once while
     * the live listener catches up. Kept for the most recent conversations only.
     */
    const MESSAGE_CACHE_LIMIT = 20;
    const messageCache = new Map<string, ChatMessage[]>();
    let cacheOwner: string | null = null;

    function cacheMessages(conversationId: string, messages: ChatMessage[]): void {
      messageCache.delete(conversationId);
      messageCache.set(conversationId, messages);
      while (messageCache.size > MESSAGE_CACHE_LIMIT) {
        messageCache.delete(messageCache.keys().next().value as string);
      }
    }

    /** A different person signed in (or signed out): forget everything cached. */
    function forgetOtherUsers(uid: string | null): void {
      if (cacheOwner === uid) return;
      cacheOwner = uid;
      messageCache.clear();
      if (store.conversationsKey() && !store.conversationsKey()!.startsWith((uid ?? '') + '|')) {
        stopMessageSubscription();
        patchState(store, initialState);
      }
    }

    function stopMessageSubscription(): void {
      if (messageSubscription) {
        messageSubscription();
        messageSubscription = null;
      }
    }

    function getErrorMessage(
      error: unknown,
      fallback: string,
    ): string {
      return error instanceof Error
        ? error.message
        : fallback;
    }

    function replaceConversation(
      conversation: ChatConversation,
    ): void {
      patchState(store, {
        conversations: store.conversations().some(
          (item) => item.id === conversation.id,
        )
          ? store.conversations().map((item) =>
              item.id === conversation.id
                ? conversation
                : item,
            )
          : [conversation, ...store.conversations()],
      });
    }

    function updateLocalUnreadCount(
      conversationId: string,
      userId: string,
      count: number,
    ): void {
      const update = (
        conversation: ChatConversation,
      ): ChatConversation => ({
        ...conversation,
        unreadCounts: {
          ...(conversation.unreadCounts ?? {}),
          [userId]: Math.max(0, count),
        },
      });

      patchState(store, {
        conversations: store.conversations().map((conversation) =>
          conversation.id === conversationId
            ? update(conversation)
            : conversation,
        ),
        activeConversation:
          store.activeConversation()?.id === conversationId
            ? update(store.activeConversation()!)
            : store.activeConversation(),
      });
    }

    return {
      // ============================================================
      // LOAD CONVERSATIONS
      // ============================================================

     async loadConversations(): Promise<void> {
  const firebaseUid = authService.firebaseUser()?.uid;

  forgetOtherUsers(firebaseUid ?? null);

  if (!firebaseUid) {
    patchState(store, {
      conversations: [],
      conversationsKey: null,
      loading: false,
      refreshing: false,
      error: 'You must be signed in to view your conversations.',
    });

    return;
  }

  // Same person and community as last time: keep showing the conversations
  // already loaded and refresh them in the background.
  const key = firebaseUid + '|' + (scope.organizationId() ?? 'public');
  const inBackground =
    store.conversationsKey() === key && store.conversations().length > 0;

  patchState(store, inBackground
    ? { refreshing: true, error: null }
    : { conversations: [], conversationsKey: null, loading: true, refreshing: false, error: null });

  try {
    // Use the Firebase Authentication UID because Firestore
    // rules validate access using request.auth.uid.
    let conversations =
      await chatService.getConversations(firebaseUid);

    // Restricted Network: a restricted member does not see conversations
    // with other restricted members (public RondConnect only).
    if (!scope.organizationId()) {
      const others = conversations.flatMap((conversation) =>
        conversation.participantIds.filter((id) => id !== firebaseUid));
      const unreachable = await communityUsers.unreachableIds(others).catch(() => new Set<string>());
      if (unreachable.size) {
        conversations = conversations.filter((conversation) =>
          !conversation.participantIds.some((id) => unreachable.has(id)));
      }
    }

    patchState(store, {
      conversations,
      conversationsKey: key,
      loading: false,
      refreshing: false,
      error: null,
    });

    logger.info(
      'ChatStore',
      'Community chat conversations loaded.',
      {
        userId: firebaseUid,
        conversationCount: conversations.length,
      },
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Unable to load conversations.';

    logger.error(
      'ChatStore',
      'Failed to load community chat conversations.',
      {
        userId: firebaseUid,
        error: message,
      },
    );

    // A failed background refresh keeps what is on screen.
    patchState(store, inBackground
      ? { refreshing: false }
      : { conversations: [], loading: false, refreshing: false, error: message });
  }
},


      // ============================================================
      // OPEN CONVERSATION
      // ============================================================

      // ============================================================
      // OPEN CONVERSATION
      // ============================================================

      openConversation: openConversationInternal,

      // ============================================================
      // MARK CONVERSATION AS READ
      // ============================================================

      async markConversationAsRead(
        conversationId: string,
      ): Promise<void> {
        const user = authService.user();
        const id = conversationId.trim();

        if (!user || !id) {
          return;
        }

        // Clear the UI immediately so the Messages menu updates instantly.
        updateLocalUnreadCount(id, user.id, 0);

        try {
          await chatService.markConversationAsRead(
            id,
            user.id,
          );

          logger.debug(
            'ChatStore',
            'Community chat conversation marked as read.',
            {
              conversationId: id,
              userId: user.id,
            },
          );
        } catch (error) {
          logger.error(
            'ChatStore',
            'Failed to mark community chat conversation as read.',
            {
              conversationId: id,
              userId: user.id,
              error: getErrorMessage(
                error,
                'Unable to mark conversation as read.',
              ),
            },
          );
        }
      },


      // ============================================================
      // START DIRECT CONVERSATION
      // ============================================================

     async startDirectConversation(
  otherUser: ChatParticipant,
): Promise<string | null> {
  const firebaseUid = authService.firebaseUser()?.uid;
  const user = authService.user();

  if (!firebaseUid || !user) {
    patchState(store, {
      error: 'You must be signed in to start a conversation.',
    });

    return null;
  }

  const otherUserId = otherUser.userId.trim();

  if (!otherUserId) {
    patchState(store, {
      error: 'Other user ID is required.',
    });

    return null;
  }

  if (otherUserId === firebaseUid) {
    patchState(store, {
      error: 'You cannot start a conversation with yourself.',
    });

    return null;
  }

  patchState(store, {
    error: null,
  });

  try {
    const currentUser: ChatParticipant = {
      userId: firebaseUid,
      displayName:
        user.displayName || 'Zebron Community Member',
      ...(user.photoUrl
        ? { photoUrl: user.photoUrl }
        : {}),
    };

    const conversation =
      await chatService.createDirectConversation({
        currentUser,
        otherUser,
      });

    replaceConversation(conversation);

    await openConversationInternal(conversation.id);

    return conversation.id;
  } catch (error) {
    const message = getErrorMessage(
      error,
      'Unable to start conversation.',
    );

    patchState(store, {
      error: message,
    });

    return null;
  }
},

      /** Clears the list's error after it was shown another way (e.g. a toast). */
      clearError(): void {
        patchState(store, { error: null });
      },


      // ============================================================
      // SEND TEXT MESSAGE
      // ============================================================

      async sendMessage(
        content: string,
        item: ChatItemRef | null = null,
      ): Promise<string | null> {
        const user = authService.user();
        const conversation = store.activeConversation();
        const text = content.trim();

        if (!user) {
          patchState(store, {
            messagesError: 'You must be signed in to send a message.',
          });
          return null;
        }

        if (!conversation) {
          patchState(store, {
            messagesError: 'Open a conversation before sending a message.',
          });
          return null;
        }

        if (!text || store.sending() || store.uploading()) {
          return null;
        }

        patchState(store, {
          sending: true,
          messagesError: null,
        });

        try {
          const messageId = await chatService.sendMessage({
            conversationId: conversation.id,
            senderId: user.id,
            content: text,
            type: 'text',
            attachment: null,
            item,
          });

          patchState(store, {
            sending: false,
            // The "About this item" bar shows it at once (the list is read once).
            ...(item
              ? {
                  conversations: store.conversations().map((c) =>
                    c.id === conversation.id ? { ...c, item } : c,
                  ),
                  activeConversation: store.activeConversation()?.id === conversation.id
                    ? { ...conversation, item }
                    : store.activeConversation(),
                }
              : {}),
          });

          logger.info(
            'ChatStore',
            'Community chat text message sent.',
            {
              conversationId: conversation.id,
              messageId,
              senderId: user.id,
            },
          );

          return messageId;
        } catch (error) {
          const message = getErrorMessage(
            error,
            'Unable to send message.',
          );

          logger.error(
            'ChatStore',
            'Failed to send community chat text message.',
            {
              conversationId: conversation.id,
              senderId: user.id,
              error: message,
            },
          );

          patchState(store, {
            sending: false,
            messagesError: message,
          });

          return null;
        }
      },


      // ============================================================
      // SEND MESSAGE WITH ATTACHMENT
      // ============================================================

      async sendMessageWithAttachment(
        content: string,
        file: File,
      ): Promise<string | null> {
        const user = authService.user();
        const conversation = store.activeConversation();
        const text = content.trim();

        if (!user) {
          patchState(store, {
            messagesError: 'You must be signed in to send a message.',
          });
          return null;
        }

        if (!conversation || !file) {
          return null;
        }

        if (store.sending() || store.uploading()) {
          return null;
        }

        patchState(store, {
          uploading: true,
          uploadProgress: 0,
          messagesError: null,
        });

        try {
          const attachment =
            await chatService.uploadAttachment(
              conversation.id,
              file,
              (progress) => {
                patchState(store, {
                  uploadProgress: progress,
                });
              },
            );

          const type: ChatMessageType =
            getMessageType(file.type);

          const messageId =
            await chatService.sendMessage({
              conversationId: conversation.id,
              senderId: user.id,
              content: text,
              type,
              attachment,
            });

          patchState(store, {
            uploading: false,
            uploadProgress: 100,
          });

          logger.info(
            'ChatStore',
            'Community chat attachment message sent.',
            {
              conversationId: conversation.id,
              messageId,
              senderId: user.id,
              type,
              fileName: file.name,
              size: file.size,
            },
          );

          return messageId;
        } catch (error) {
          const message = getErrorMessage(
            error,
            'Unable to send attachment.',
          );

          logger.error(
            'ChatStore',
            'Failed to send community chat attachment message.',
            {
              conversationId: conversation.id,
              senderId: user.id,
              fileName: file.name,
              error: message,
            },
          );

          patchState(store, {
            uploading: false,
            uploadProgress: 0,
            messagesError: message,
          });

          return null;
        }
      },


      // ============================================================
      // SEND MULTIPLE ATTACHMENTS
      // ============================================================

      async sendAttachments(
        files: File[] | FileList,
        content = '',
      ): Promise<string[]> {
        const selectedFiles = Array.from(files);
        const sentMessageIds: string[] = [];

        for (const file of selectedFiles) {
          const messageId =
            await sendAttachmentMessage(
              content,
              file,
            );

          if (messageId) {
            sentMessageIds.push(messageId);
          }
        }

        return sentMessageIds;
      },


      // ============================================================
      // MARK MESSAGE AS READ
      // ============================================================

      async markMessageAsRead(
        messageOrConversationId: ChatMessage | string,
        messageId?: string,
      ): Promise<void> {
        const user = authService.user();

        if (!user) {
          return;
        }

        let message: ChatMessage | undefined;

        if (typeof messageOrConversationId === 'string') {
          message = store.messages().find(
            (item) =>
              item.id === messageId &&
              item.conversationId === messageOrConversationId,
          );
        } else {
          message = messageOrConversationId;
        }

        if (!message) {
          return;
        }

        if (message.senderId === user.id) {
          return;
        }

        if (message.readBy.includes(user.id)) {
          return;
        }

        try {
          await chatService.markMessageAsRead(
            message.conversationId,
            message.id,
            user.id,
          );

          patchState(store, {
            messages: store.messages().map((item) =>
              item.id === message!.id
                ? {
                    ...item,
                    status: 'read',
                    readBy: item.readBy.includes(user.id)
                      ? item.readBy
                      : [...item.readBy, user.id],
                  }
                : item,
            ),
          });
        } catch (error) {
          logger.error(
            'ChatStore',
            'Failed to mark community chat message as read.',
            {
              conversationId: message.conversationId,
              messageId: message.id,
              userId: user.id,
              error: getErrorMessage(
                error,
                'Unable to mark message as read.',
              ),
            },
          );
        }
      },


      // ============================================================
      // MARK MESSAGE AS READ BY ID
      // ============================================================

      async markMessageAsReadById(
        conversationId: string,
        messageId: string,
      ): Promise<void> {
        await markMessageAsReadInternal(
          conversationId,
          messageId,
        );
      },


      // ============================================================
      // DELETE AND FORWARD ONE MESSAGE
      // ============================================================

      /**
       * Delete for everyone (your own messages) or for you only. The screen
       * changes at once; the live listener then confirms it. Throws with a
       * readable message when the function refuses.
       */
      async deleteMessage(
        message: ChatMessage,
        forEveryone: boolean,
      ): Promise<void> {
        const uid = authService.user()?.id;
        if (!uid) return;
        const before = store.messages();
        patchState(store, {
          messages: before.map((item) =>
            item.id !== message.id
              ? item
              : forEveryone
                ? { ...item, status: 'deleted', content: '', attachment: null, type: 'text' }
                : { ...item, hiddenFor: [...(item.hiddenFor ?? []), uid] },
          ),
        });
        try {
          await chatService.deleteMessage(message.conversationId, message.id, forEveryone);
        } catch (error) {
          patchState(store, { messages: before });
          throw new Error(getErrorMessage(error, 'The message could not be deleted.').replace(/^[a-z-]+:\s*/i, ''));
        }
      },

      async forwardMessage(
        message: ChatMessage,
        toConversationIds: string[],
      ): Promise<ForwardMessageResult> {
        try {
          return await chatService.forwardMessage(message.conversationId, message.id, toConversationIds);
        } catch (error) {
          throw new Error(getErrorMessage(error, 'The message could not be forwarded.').replace(/^[a-z-]+:\s*/i, ''));
        }
      },


      // ============================================================
      // CLOSE CONVERSATION
      // ============================================================

      closeConversation(): void {
        stopMessageSubscription();

        patchState(store, {
          activeConversationId: null,
          activeConversation: null,
          messages: [],
          messagesLoading: false,
          messagesError: null,
          sending: false,
          uploading: false,
          uploadProgress: 0,
        });
      },


      // ============================================================
      // CLEAR
      // ============================================================

      clear(): void {
        stopMessageSubscription();
        messageCache.clear();
        patchState(store, initialState);
      },

      /**
       * Leaving the Messages page: stop listening and close the open
       * conversation, but keep the conversation list and recent messages so
       * coming back shows them at once while they refresh.
       */
      leave(): void {
        const id = store.activeConversationId();
        if (id && store.messages().length) cacheMessages(id, store.messages());
        stopMessageSubscription();
        patchState(store, {
          activeConversationId: null,
          activeConversation: null,
          messages: [],
          messagesLoading: false,
          messagesError: null,
          sending: false,
          uploading: false,
          uploadProgress: 0,
        });
      },


      // ============================================================
      // DESTROY
      // ============================================================

      destroy(): void {
        stopMessageSubscription();
        patchState(store, initialState);
      },


      // ============================================================
      // STOP MESSAGE SUBSCRIPTION
      // ============================================================

      stopMessageSubscription,
    };

    async function sendAttachmentMessage(
      content: string,
      file: File,
    ): Promise<string | null> {
      const user = authService.user();
      const conversation = store.activeConversation();
      const text = content.trim();

      if (!user || !conversation || !file) {
        return null;
      }

      if (store.sending() || store.uploading()) {
        return null;
      }

      patchState(store, {
        uploading: true,
        uploadProgress: 0,
        messagesError: null,
      });

      try {
        const attachment = await chatService.uploadAttachment(
          conversation.id,
          file,
          (progress) => {
            patchState(store, { uploadProgress: progress });
          },
        );

        const type = getMessageType(file.type);
        const messageId = await chatService.sendMessage({
          conversationId: conversation.id,
          senderId: user.id,
          content: text,
          type,
          attachment,
        });

        patchState(store, {
          uploading: false,
          uploadProgress: 100,
        });

        logger.info(
          'ChatStore',
          'Community chat attachment message sent.',
          {
            conversationId: conversation.id,
            messageId,
            senderId: user.id,
            type,
            fileName: file.name,
            size: file.size,
          },
        );

        return messageId;
      } catch (error) {
        const message = getErrorMessage(
          error,
          'Unable to send attachment.',
        );

        logger.error(
          'ChatStore',
          'Failed to send community chat attachment message.',
          {
            conversationId: conversation.id,
            senderId: user.id,
            fileName: file.name,
            error: message,
          },
        );

        patchState(store, {
          uploading: false,
          uploadProgress: 0,
          messagesError: message,
        });

        return null;
      }
    }


async function openConversationInternal(
    conversationId: string,
  ): Promise<void> {
    const id = conversationId.trim();

    if (!id) {
      patchState(store, {
        error: 'Conversation ID is required.',
      });
      return;
    }

    stopMessageSubscription();

    // Show what we already have (the list entry and recent messages) at once;
    // the server read and the live listener then update it in place.
    const cached = messageCache.get(id);
    patchState(store, {
      activeConversationId: id,
      activeConversation:
        store.conversations().find((item) => item.id === id) ?? null,
      messages: cached ?? [],
      messagesLoading: !cached,
      messagesError: null,
      error: null,
    });

    try {
      const conversation =
        await chatService.getConversation(id);

      if (!conversation) {
        patchState(store, {
          activeConversationId: null,
          activeConversation: null,
          messages: [],
          messagesLoading: false,
          messagesError: 'Conversation could not be found.',
        });
        return;
      }

      patchState(store, {
        activeConversation: conversation,
      });

      // Opening a conversation means the notification has been seen.
      const authenticatedUid =
  authService.firebaseUser()?.uid;

if (!authenticatedUid) {
  throw new Error(
    'You must be signed in to open this conversation.',
  );
}

await chatService.markConversationAsRead(
  id,
  authenticatedUid,
);

      const userId = authService.user()?.id;

      if (userId) {
        updateLocalUnreadCount(id, userId, 0);
      }

      messageSubscription = chatService.subscribeToMessages(
        id,
        (messages) => {
          if (store.activeConversationId() !== id) return;
          cacheMessages(id, messages);
          patchState(store, {
            messages,
            messagesLoading: false,
            messagesError: null,
          });
        },
        (error) => {
          logger.error(
            'ChatStore',
            'Community chat message listener failed.',
            {
              conversationId: id,
              error: error.message,
            },
          );

          patchState(store, {
            messagesLoading: false,
            messagesError: error.message,
          });
        },
      );

      logger.info(
        'ChatStore',
        'Community chat conversation opened.',
        {
          conversationId: id,
        },
      );
    } catch (error) {
      const message = getErrorMessage(
        error,
        'Unable to open conversation.',
      );

      logger.error(
        'ChatStore',
        'Failed to open community chat conversation.',
        {
          conversationId: id,
          error: message,
        },
      );

      patchState(store, {
        activeConversationId: null,
        activeConversation: null,
        messages: [],
        messagesLoading: false,
        messagesError: message,
      });
    }
  }

    async function markMessageAsReadInternal(
      messageOrConversationId: ChatMessage | string,
      messageId?: string,
    ): Promise<void> {
      const user = authService.user();

      if (!user) {
        return;
      }

      const message =
        typeof messageOrConversationId === 'string'
          ? store.messages().find(
              (item) =>
                item.id === messageId &&
                item.conversationId === messageOrConversationId,
            )
          : messageOrConversationId;

      if (!message || message.senderId === user.id) {
        return;
      }

      if (message.readBy.includes(user.id)) {
        return;
      }

      try {
        await chatService.markMessageAsRead(
          message.conversationId,
          message.id,
          user.id,
        );

        patchState(store, {
          messages: store.messages().map((item) =>
            item.id === message!.id
              ? {
                  ...item,
                  status: 'read',
                  readBy: item.readBy.includes(user.id)
                    ? item.readBy
                    : [...item.readBy, user.id],
                }
              : item,
          ),
        });
      } catch (error) {
        logger.error(
          'ChatStore',
          'Failed to mark community chat message as read.',
          {
            conversationId: message.conversationId,
            messageId: message.id,
            userId: user.id,
            error: getErrorMessage(
              error,
              'Unable to mark message as read.',
            ),
          },
        );
      }
    }


    function getMessageType(
      contentType: string,
    ): ChatMessageType {
      const normalized = contentType.toLowerCase();

      if (normalized.startsWith('image/')) {
        return 'image';
      }

      if (normalized.startsWith('video/')) {
        return 'video';
      }

      if (normalized.startsWith('audio/')) {
        return 'audio';
      }

      return 'file';
    }
  }),
);
