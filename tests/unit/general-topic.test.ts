import { describe, expect, it } from 'vitest';

import { GENERAL_TOPIC, defaultTopicId, withGeneralTopic } from '../../src/app/features/community/general-topic';
import type { CommunityTopic } from '../../src/app/features/community/models/community-topic.model';

/** "General", the topic new RondConnect posts start with. */
const topic = (id: string, name: string, slug = name.toLowerCase()): CommunityTopic => ({ id, name, slug, active: true, sortOrder: 1 });

describe('General topic', () => {
  it('is added first when nobody created it, and chosen for new posts', () => {
    const topics = withGeneralTopic([topic('t1', 'Health'), topic('t2', 'Jobs')]);
    expect(topics.map((item) => item.id)).toEqual(['general', 't1', 't2']);
    expect(defaultTopicId(topics)).toBe('general');
    expect(defaultTopicId(withGeneralTopic([]))).toBe(GENERAL_TOPIC.id);
  });

  it('uses a General topic that already exists, never a second one', () => {
    const topics = [topic('t1', 'Health'), topic('abc', 'General')];
    expect(withGeneralTopic(topics)).toBe(topics);
    expect(defaultTopicId(topics)).toBe('abc');
    expect(defaultTopicId([topic('x', ' GENERAL ', 'general-talk')])).toBe('x');
  });

  it('has an emoji as its icon: the topic lists show it as text', () => {
    expect(GENERAL_TOPIC.icon).toMatch(/^\p{Extended_Pictographic}/u);
  });

  it('chooses nothing until the topics are loaded', () => {
    expect(defaultTopicId([])).toBe('');
  });
});
