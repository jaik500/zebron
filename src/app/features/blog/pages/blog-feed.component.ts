import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { NgClass } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { SeoService } from '../../../core/services/seo.service';
import { BlogAccessService, blogContextFromRoute } from '../blog-access.service';
import { BLOG_SECTION_META } from '../blog.model';
import { BlogStore } from '../blog.store';
import { BlogCardComponent } from '../components/blog-card.component';
import { BlogHeaderComponent } from '../components/blog-header.component';
import { ChipScrollerComponent } from '../../../shared/components/chip-scroller/chip-scroller.component';

// The route loads it from here (resolveWithPage), so it is not in the startup code.
export { publicBlogFeedResolver } from '../blog-public.resolvers';

/** The blog feed for one section: Public, an organization, or Internal. */
@Component({
  selector: 'app-blog-feed',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgClass, RouterLink, MatIconModule, TranslatePipe, BlogCardComponent, BlogHeaderComponent, ChipScrollerComponent],
  template: `
    <main class="mt-16 min-h-screen bg-slate-50">
      <app-blog-header
        title="Blog"
        [subtitle]="meta().hint"
        [tabs]="tabs()"
        [active]="context.section"
        [query]="store.query()"
        (queryChange)="store.setQuery($event)"
        [writeLink]="canWrite() ? context.basePath + '/write' : null"
        [pendingCount]="store.pendingReviewCount()"
      />

      <div class="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <!-- Topics -->
        @if (store.topics().length > 1) {
          <!-- All stays in view; the other topics scroll, with ‹ › arrows. -->
          <app-chip-scroller class="mb-5 block" [label]="'Topics' | t">
            <button
              chipFixed type="button"
              (click)="store.setTopic('All')"
              class="shrink-0 rounded-full border px-3 py-1 text-sm transition focus:outline-none focus:ring-2 focus:ring-brand/30"
              [ngClass]="
                store.topic() === 'All'
                  ? 'border-navy bg-navy text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-brand'
              "
              [attr.aria-pressed]="store.topic() === 'All'"
            >
              {{ 'All' | t }}
            </button>
            @for (topic of store.topics().slice(1); track topic) {
              <button
                type="button"
                (click)="store.setTopic(topic)"
                class="shrink-0 rounded-full border px-3 py-1 text-sm transition focus:outline-none focus:ring-2 focus:ring-brand/30"
                [ngClass]="
                  store.topic() === topic
                    ? 'border-navy bg-navy text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-brand'
                "
                [attr.aria-pressed]="store.topic() === topic"
              >
                {{ topic | t }}
              </button>
            }
          </app-chip-scroller>
        }

        @if (store.loading()) {
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" [attr.aria-label]="'Loading posts' | t">
            @for (item of [1, 2, 3, 4, 5, 6]; track item) {
              <div class="h-64 animate-pulse rounded-xl border border-slate-200 bg-white"></div>
            }
          </div>
        } @else if (store.error()) {
          <div class="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700" role="alert">
            {{ store.error()! | t }}
            <button type="button" (click)="store.loadFeed()" class="ml-2 font-semibold underline">{{ 'Try again' | t }}</button>
          </div>
        } @else {
          <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div class="min-w-0">
              @if (store.featuredPost(); as featured) {
                <div class="mb-5">
                  <app-blog-card [post]="featured" [basePath]="context.basePath" [featured]="true" />
                </div>
              }

              @if (store.otherPosts().length) {
                <!-- grid-cols-1: without it one long author line makes every card wider than the phone. -->
                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  @for (post of store.otherPosts(); track post.id) {
                    <app-blog-card [post]="post" [basePath]="context.basePath" />
                  }
                </div>
              } @else if (!store.featuredPost()) {
                <div class="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                  <mat-icon class="!h-10 !w-10 !text-[40px] text-slate-300" aria-hidden="true">article</mat-icon>
                  @if (store.query() || store.topic() !== 'All') {
                    <p class="mt-2 font-semibold text-slate-800">{{ 'No posts match your search.' | t }}</p>
                    <button type="button" (click)="clearFilters()" class="mt-3 text-sm font-semibold text-brand underline">
                      {{ 'Clear search and filters' | t }}
                    </button>
                  } @else {
                    <p class="mt-2 font-semibold text-slate-800">{{ 'No posts yet' | t }}</p>
                    @if (canWrite()) {
                      <a [routerLink]="context.basePath + '/write'" class="mt-3 inline-flex rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">
                        {{ 'Write the first post' | t }}
                      </a>
                    }
                  }
                </div>
              }
            </div>

            <!-- Side panel -->
            <aside class="space-y-4 self-start lg:sticky lg:top-48 lg:max-h-[calc(100vh-13rem)] lg:overflow-y-auto">
              <section class="rounded-xl border border-slate-200 bg-white p-4">
                <h2 class="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{{ 'Who can read this' | t }}</h2>
                <p class="flex gap-2 text-sm text-slate-700">
                  <mat-icon class="shrink-0 !h-5 !w-5 !text-[20px] text-brand" aria-hidden="true">{{ meta().icon }}</mat-icon>
                  {{ meta().hint | t }}
                </p>
                @if (context.section === 'organization') {
                  <p class="mt-2 flex gap-2 text-sm text-slate-700">
                    <mat-icon class="shrink-0 !h-5 !w-5 !text-[20px] text-brand" aria-hidden="true">edit</mat-icon>
                    {{ 'Staff and above write posts; managers approve and publish them.' | t }}
                  </p>
                }
              </section>

              @if (store.mostRead().length) {
                <section class="rounded-xl border border-slate-200 bg-white p-4">
                  <h2 class="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{{ 'Latest posts' | t }}</h2>
                  <ol class="list-decimal space-y-2 pl-5 text-sm">
                    @for (post of store.mostRead(); track post.id) {
                      <li><a [routerLink]="[context.basePath, post.id]" class="text-navy hover:text-brand hover:underline">{{ post.title }}</a></li>
                    }
                  </ol>
                </section>
              }
            </aside>
          </div>
        }
      </div>
    </main>
  `,
})
export class BlogFeedComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly seo = inject(SeoService);
  private readonly access = inject(BlogAccessService);
  protected readonly store = inject(BlogStore);

  protected readonly context = blogContextFromRoute(this.route);

  protected readonly meta = computed(() => BLOG_SECTION_META[this.context.section]);
  protected readonly tabs = computed(() => this.access.tabs(this.context));
  protected readonly canWrite = computed(() => this.access.canWrite(this.context));

  ngOnInit(): void {
    this.store.setContext(this.context);
    this.store.setQuery('');
    this.store.setTopic('All');
    // The public feed is loaded by the route's resolver (so the server sends it).
    if (!this.route.snapshot.data['blogPreloaded']) {
      void this.store.loadFeed();
    }
    if (this.context.section === 'public') {
      this.seo.setPage({
        title: 'Zebron Blog: careers, tech skills, inspiring stories and community news',
        description:
          'Free articles from Zebron: profiles of tech leaders, artists and soccer legends, zero-to-hero stories, career and tech skills advice, health innovations and local news.',
        path: '/blog',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Blog',
          name: 'Zebron Blog',
          url: 'https://zebron.org/blog',
          blogPost: this.store.posts().slice(0, 30).map((post) => ({
            '@type': 'BlogPosting',
            headline: post.title,
            url: `https://zebron.org/blog/${encodeURIComponent(post.id)}`,
          })),
        },
      });
    }

    if (this.access.canPublish(this.context)) {
      void this.store.loadManaged();
    }
  }

  protected clearFilters(): void {
    this.store.setQuery('');
    this.store.setTopic('All');
  }
}
