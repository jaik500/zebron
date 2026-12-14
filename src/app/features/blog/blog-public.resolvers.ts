import { inject } from '@angular/core';
import { ActivatedRoute, ResolveFn } from '@angular/router';

import { blogContextFromRoute } from './blog-access.service';
import { BlogStore } from './blog.store';

/**
 * Public blog pages load their posts before they render, so the page the
 * server sends (and Google reads) already holds the post or the feed.
 * The pages see `data.blogPreloaded` and do not load the same thing again.
 */
export const publicBlogFeedResolver: ResolveFn<boolean> = async (route) => {
  const store = inject(BlogStore);
  store.setContext(blogContextFromRoute({ snapshot: route } as ActivatedRoute));
  await store.loadFeed();
  return true;
};

export const publicBlogPostResolver: ResolveFn<boolean> = async (route) => {
  const store = inject(BlogStore);
  store.setContext(blogContextFromRoute({ snapshot: route } as ActivatedRoute));
  const postId = route.paramMap.get('postId') ?? '';
  const opening = store.openPost(postId);
  // Opened from the feed: the post is already showing (comments load after).
  if (store.post()?.id === postId) {
    void opening;
    return true;
  }
  await opening;
  return true;
};
