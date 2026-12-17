import { CommunityTopic } from './models/community-topic.model';

/**
 * "General": the topic new posts start with. It is always offered, even
 * when nobody has created it: posts keep the fixed id `general`, and a
 * topic created with the slug `general` in Topics gets that same id
 * (CommunityTopicService.createTopic), so its posts stay together.
 */
export const GENERAL_TOPIC: CommunityTopic = {
  id: 'general',
  name: 'General',
  slug: 'general',
  icon: '💬', // an emoji, like every topic: the lists show it as text
  active: true,
  sortOrder: 0,
};

const isGeneral = (topic: CommunityTopic) =>
  topic.slug?.trim().toLowerCase() === GENERAL_TOPIC.slug || topic.name?.trim().toLowerCase() === GENERAL_TOPIC.slug;

/** The topics, with General first when none of them is it. */
export function withGeneralTopic(topics: CommunityTopic[]): CommunityTopic[] {
  return topics.some(isGeneral) ? topics : [{ ...GENERAL_TOPIC }, ...topics];
}

/** The topic a new post starts with: General, or '' while topics are loading. */
export function defaultTopicId(topics: CommunityTopic[]): string {
  return topics.find(isGeneral)?.id ?? '';
}
