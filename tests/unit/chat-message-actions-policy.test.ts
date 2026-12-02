import { describe, expect, it } from 'vitest';

import {
  DELETED_PREVIEW,
  MAX_FORWARD_TARGETS,
  attachmentBelongsTo,
  forwardTargets,
  messagePreview,
  messageType,
  safeFileName,
  unreadAfterDelete,
  unreadAfterSend,
} from '../../functions/src/chat-message-actions-policy';

describe('Messages actions policy (delete and forward)', () => {
  describe('forwardTargets', () => {
    it('keeps distinct valid ids', () => {
      expect(forwardTargets(['a1', 'b2', 'a1'])).toEqual(['a1', 'b2']);
    });

    it('drops invalid ids and refuses an empty choice', () => {
      expect(() => forwardTargets(['../x', 7, ''])).toThrow('Choose at least one conversation.');
      expect(() => forwardTargets('a1')).toThrow('Choose at least one conversation.');
    });

    it(`refuses more than ${MAX_FORWARD_TARGETS} conversations`, () => {
      const ids = Array.from({ length: MAX_FORWARD_TARGETS + 1 }, (_, index) => `c${index}`);
      expect(() => forwardTargets(ids)).toThrow(`up to ${MAX_FORWARD_TARGETS}`);
      expect(forwardTargets(ids.slice(0, MAX_FORWARD_TARGETS))).toHaveLength(MAX_FORWARD_TARGETS);
    });
  });

  describe('attachmentBelongsTo', () => {
    it('accepts a file in the conversation\'s own folder', () => {
      expect(attachmentBelongsTo('communityChat/c1/attachments/uuid-photo.png', 'c1')).toBe(true);
    });

    it('refuses other folders, nested paths and traversal', () => {
      expect(attachmentBelongsTo('communityChat/c2/attachments/uuid-photo.png', 'c1')).toBe(false);
      expect(attachmentBelongsTo('communityChat/c1/attachments/', 'c1')).toBe(false);
      expect(attachmentBelongsTo('communityChat/c1/attachments/a/b.png', 'c1')).toBe(false);
      expect(attachmentBelongsTo('communityChat/c1/attachments/..', 'c1')).toBe(false);
      expect(attachmentBelongsTo('users/u1/avatar/me.png', 'c1')).toBe(false);
      expect(attachmentBelongsTo(undefined, 'c1')).toBe(false);
    });
  });

  describe('unread counts', () => {
    it('deleting an unread message lowers the other person\'s count by one, never below zero', () => {
      expect(unreadAfterDelete({ me: 0, you: 3 }, ['me', 'you'], 'me', ['me'])).toEqual({ me: 0, you: 2 });
      expect(unreadAfterDelete({ me: 0, you: 0 }, ['me', 'you'], 'me', ['me'])).toEqual({ me: 0, you: 0 });
    });

    it('deleting a message already read leaves the counts alone', () => {
      expect(unreadAfterDelete({ me: 1, you: 3 }, ['me', 'you'], 'me', ['me', 'you'])).toEqual({ me: 1, you: 3 });
    });

    it('forwarding adds one unread for everyone but the sender', () => {
      expect(unreadAfterSend({ me: 2 }, ['me', 'you'], 'me')).toEqual({ me: 2, you: 1 });
    });
  });

  describe('previews and names', () => {
    it('matches the website\'s conversation previews', () => {
      expect(messagePreview('  hello ', 'text')).toBe('hello');
      expect(messagePreview('', 'image')).toBe('📷 Photo');
      expect(messagePreview('', 'file', 'cv.pdf')).toBe('📎 cv.pdf');
      expect(messagePreview('', 'file')).toBe('📎 File');
      expect(DELETED_PREVIEW).toBe('Message deleted');
    });

    it('treats unknown types as text', () => {
      expect(messageType('video')).toBe('video');
      expect(messageType('script')).toBe('text');
    });

    it('makes safe Storage file names', () => {
      expect(safeFileName('my cv/../x.pdf')).toBe('my_cv___x.pdf');
      expect(safeFileName('')).toBe('attachment');
      expect(safeFileName('a'.repeat(300))).toHaveLength(180);
    });
  });
});
