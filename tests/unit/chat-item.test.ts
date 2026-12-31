import { describe, expect, it } from 'vitest';

import { normalizeChatItem } from '../../src/app/features/community/chat/models/chat-message.model';
import { chatItemFrom } from '../../src/app/features/market/market.model';

describe('chat item card', () => {
  const photo = { url: 'https://firebasestorage.googleapis.com/x.webp', path: 'p', width: 1, height: 1 };

  it('copies what the card shows from a Market item', () => {
    expect(chatItemFrom({ id: 'i1', title: 'Sofa', price: 20000, currency: 'XAF', photos: [photo], sellerId: 's1' })).toEqual({
      kind: 'market', id: 'i1', title: 'Sofa', price: 20000, currency: 'XAF', photoUrl: photo.url, sellerId: 's1',
    });
    expect(chatItemFrom({ id: 'i2', title: 'Free chair', price: 0, currency: 'XAF', photos: [], sellerId: 's1' }).photoUrl).toBe('');
  });

  it('reads stored items and drops malformed ones', () => {
    const stored = chatItemFrom({ id: 'i1', title: 'Sofa', price: 20000, currency: 'XAF', photos: [photo], sellerId: 's1' });
    expect(normalizeChatItem(stored)).toEqual(stored);
    expect(normalizeChatItem({ ...stored, kind: 'service' })?.kind).toBe('service');
    expect(normalizeChatItem(undefined)).toBeNull();
    expect(normalizeChatItem('x')).toBeNull();
    expect(normalizeChatItem({ ...stored, kind: 'job' })).toBeNull();
    expect(normalizeChatItem({ ...stored, id: '../x' })).toBeNull();
    expect(normalizeChatItem({ ...stored, title: '' })).toBeNull();
    expect(normalizeChatItem({ ...stored, photoUrl: 'javascript:alert(1)' })?.photoUrl).toBe('');
    expect(normalizeChatItem({ ...stored, price: -5 })?.price).toBe(0);
  });
});
