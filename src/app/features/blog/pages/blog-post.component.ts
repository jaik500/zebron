import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  PLATFORM_ID,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ShareMenuComponent } from '../../../shared/components/share-menu/share-menu.component';
import { NgClass, isPlatformBrowser } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { AuthService } from '../../../core/services/auth.service';
import { PageTitleService } from '../../../core/services/page-title.service';
import { SeoService, ZEBRON_ORGANIZATION, shorten } from '../../../core/services/seo.service';
import { renderKnowledgeContent, youTubeId } from '../../partner/knowledge/knowledge-content.util';

import { BlogAccessService, blogContextFromRoute } from '../blog-access.service';
import {
  BLOG_COVERS,
  BLOG_REACTIONS,
  BLOG_SECTION_META,
  BLOG_STATUS_META,
  BlogPost,
  blogDate,
  initialsOf,
  isBlogImageSource,
  translationGroup,
} from '../blog.model';
import { BlogStore } from '../blog.store';
import { ContinueOnZebronComponent } from '../components/continue-on-zebron.component';

// The route loads it from here (resolveWithPage), so it is not in the startup code.
export { publicBlogPostResolver } from '../blog-public.resolvers';

/** One blog post: article, contents list, reactions and comments. */
@Component({
  selector: 'app-blog-post',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'closePhoto()' },
  imports: [NgClass, RouterLink, FormsModule, MatIconModule, TranslatePipe, ContinueOnZebronComponent, ShareMenuComponent],
  styles: [
    `
      :host ::ng-deep .blog-prose h2 { font-size: 1.4rem; font-weight: 700; margin: 2rem 0 0.6rem; color: var(--text-color-navy, #032d42); scroll-margin-top: 8rem; }
      :host ::ng-deep .blog-prose h3 { font-size: 1.15rem; font-weight: 700; margin: 1.5rem 0 0.5rem; color: var(--text-color-navy, #032d42); }
      :host ::ng-deep .blog-prose h4 { font-size: 1rem; font-weight: 700; margin: 1.2rem 0 0.4rem; }
      :host ::ng-deep .blog-prose p { margin: 0 0 1rem; }
      :host ::ng-deep .blog-prose ul, :host ::ng-deep .blog-prose ol { margin: 0 0 1rem 1.4rem; }
      :host ::ng-deep .blog-prose ul { list-style: disc; }
      :host ::ng-deep .blog-prose ol { list-style: decimal; }
      :host ::ng-deep .blog-prose li { margin: 0.25rem 0; }
      :host ::ng-deep .blog-prose a { color: var(--text-color-brand, #007979); text-decoration: underline; }
      :host ::ng-deep .blog-prose code { background: var(--background-color-slate-100, #f1f5f9); border-radius: 4px; padding: 0.1rem 0.35rem; font-size: 0.875em; }
      :host ::ng-deep .blog-prose pre { background: #0f172a; color: #f8fafc; border-radius: 8px; padding: 1rem; overflow-x: auto; margin: 0 0 1rem; }
      :host ::ng-deep .blog-prose pre code { background: transparent; padding: 0; color: inherit; }
      :host ::ng-deep .blog-prose blockquote { border-left: 4px solid var(--border-color-brand, #007979); background: var(--background-color-teal-50, #f0fdfa); padding: 0.6rem 1rem; margin: 1.25rem 0; border-radius: 0 6px 6px 0; }
      :host ::ng-deep .blog-prose > :first-child { margin-top: 0; }
      :host ::ng-deep .blog-prose .kc-figure:not(.kc-youtube) img { cursor: zoom-in; }
    `,
  ],
  template: `
    <main class="mt-16 min-h-screen bg-slate-50">
      <header class="sticky top-14 z-40 bg-gradient-to-r from-brand via-brand-via to-brand-end text-white">
        <div class="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 sm:px-6 lg:px-8">
          <a
            [routerLink]="context.basePath"
            class="zb-back-nav inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/85 transition hover:bg-always-white/15 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/50"
            [attr.aria-label]="'Back to the blog' | t"
            [title]="'Back to the blog' | t"
          >
            <mat-icon aria-hidden="true">arrow_back</mat-icon>
          </a>
          <p class="min-w-0 flex-1 truncate text-sm font-semibold">{{ 'Blog' | t }}</p>

          @if (canEdit()) {
            <a
              [routerLink]="[context.basePath, 'write', store.post()!.id]"
              class="inline-flex h-9 items-center gap-1 rounded-lg border border-white/30 px-3 text-sm font-semibold transition hover:bg-always-white/15"
            >
              <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">edit</mat-icon>{{ 'Edit' | t }}
            </a>
          }
          @if (store.post()?.section === 'public' && store.post()?.status === 'published') {
            <button
              type="button"
              (click)="copyLink()"
              class="inline-flex h-9 items-center gap-1 rounded-lg border border-white/30 px-3 text-sm font-semibold transition hover:bg-always-white/15"
            >
              <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">link</mat-icon>{{ 'Copy link' | t }}
            </button>
          }
        </div>
      </header>

      <div class="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        @if (store.postLoading()) {
          <div class="mx-auto max-w-3xl animate-pulse space-y-4" aria-busy="true">
            <div class="h-8 w-3/4 rounded bg-slate-200"></div>
            <div class="h-4 w-1/2 rounded bg-slate-200"></div>
            <div class="h-64 rounded-xl bg-slate-200"></div>
          </div>
        } @else if (store.postError()) {
          <div class="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-8 text-center">
            <mat-icon class="!h-10 !w-10 !text-[40px] text-slate-300" aria-hidden="true">article</mat-icon>
            <p class="mt-2 font-semibold text-slate-800">{{ store.postError()! | t }}</p>
            <a [routerLink]="context.basePath" class="mt-4 inline-flex rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white">
              {{ 'Back to the blog' | t }}
            </a>
          </div>
        } @else if (store.post(); as post) {
          <div class="grid gap-10 lg:grid-cols-[minmax(0,720px)_220px] lg:justify-center">
            <article class="min-w-0">
              @if (post.status !== 'published') {
                <div class="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  <span class="rounded-full px-2 py-0.5 text-xs font-bold" [class]="statusMeta().badgeClass">{{ statusMeta().label | t }}</span>
                  {{ 'Preview: readers cannot see this post yet.' | t }}
                  @if (post.reviewNote) {
                    <span class="w-full text-xs">{{ 'Reviewer note: {0}' | t: [post.reviewNote] }}</span>
                  }
                </div>
              }

              <div class="flex flex-wrap items-center gap-2">
                <span class="text-[11px] font-bold uppercase tracking-wider text-brand">{{ post.topic | t }}</span>
                <span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold" [class]="sectionMeta().badgeClass">
                  <mat-icon class="!h-3.5 !w-3.5 !text-[14px]" aria-hidden="true">{{ sectionMeta().icon }}</mat-icon>{{ sectionMeta().badge | t }}
                </span>
              </div>

              <h1 class="mt-2 text-3xl font-bold leading-tight text-navy sm:text-4xl">{{ post.title }}</h1>

              @if (translation(); as other) {
                <a [routerLink]="[context.basePath, other.id]" class="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline" [attr.lang]="other.language">
                  <mat-icon aria-hidden="true" class="!h-4 !w-4 !text-[16px]">translate</mat-icon>
                  {{ (other.language === 'fr' ? 'Lire en français' : 'Read in English') | t }}
                </a>
              }

              @if (post.excerpt) {
                <p class="mt-3 text-lg text-slate-600">{{ post.excerpt }}</p>
              }

              <div class="mt-4 flex items-center gap-2 text-sm text-slate-500">
                <span class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand text-xs font-bold text-white" aria-hidden="true">{{ initials() }}</span>
                <span><b class="text-slate-800">{{ post.authorName }}</b> · {{ date() }} · {{ '{0} min read' | t: [post.readingMinutes] }}</span>
                @if (post.status === 'published' && post.section === 'public') {
                  <span class="ml-auto"><app-share-menu [url]="'/blog/' + post.id" [title]="post.title" [text]="post.excerpt" /></span>
                }
              </div>

              @if (image(); as src) {
                <!-- The whole photo, never cropped: portraits sit on a blurred copy of themselves. -->
                <figure class="my-6">
                  <button
                    type="button"
                    class="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand/40"
                    (click)="openPhoto(src, post.coverImageAlt)"
                    [attr.aria-label]="'Show the whole photo' | t"
                  >
                    <img [src]="src" alt="" aria-hidden="true" class="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-2xl" />
                    <img
                      [src]="src"
                      [alt]="post.coverImageAlt"
                      decoding="async"
                      class="relative mx-auto block max-h-[28rem] w-auto max-w-full object-contain"
                    />
                    <span class="absolute bottom-2 right-2 inline-flex items-center rounded-full bg-black/55 p-1.5 text-white opacity-80 transition group-hover:opacity-100" aria-hidden="true">
                      <mat-icon class="!h-5 !w-5 !text-[20px]">zoom_in</mat-icon>
                    </span>
                  </button>
                </figure>
              } @else {
                <div class="my-6 h-56 rounded-xl sm:h-72" [style.background]="cover()" aria-hidden="true"></div>
              }

              <div
                #prose
                class="blog-prose text-[17px] leading-8 text-slate-800"
                [innerHTML]="html()"
                (click)="openProsePhoto($event)"
                (keydown.enter)="openProsePhoto($event)"
              ></div>

              <app-continue-on-zebron [links]="post.related" />

              <!-- Read next on phones and tablets (the side column is hidden there). -->
              @if (similar().length) {
                <section class="mt-8 lg:hidden" aria-labelledby="blog-read-next">
                  <h2 id="blog-read-next" class="text-lg font-bold text-navy">{{ 'Read next' | t }}</h2>
                  <ul class="mt-3 grid gap-3 sm:grid-cols-2">
                    @for (item of similar(); track item.id) {
                      <li>
                        <a
                          [routerLink]="[context.basePath, item.id]"
                          class="group flex h-full items-center gap-3 rounded-xl border border-slate-200 bg-white p-2 transition hover:shadow-md focus:outline-none focus:ring-2 focus:ring-brand/40"
                        >
                          <span class="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg" [style.background]="coverOf(item)" aria-hidden="true">
                            @if (imageOf(item); as src) {
                              <img [src]="src" alt="" loading="lazy" decoding="async" class="absolute inset-0 h-full w-full object-cover object-[center_20%]" />
                            }
                          </span>
                          <span class="min-w-0">
                            <span class="block text-[11px] font-bold uppercase tracking-wider text-brand">{{ item.topic | t }}</span>
                            <span class="line-clamp-2 text-sm font-semibold leading-snug text-navy group-hover:text-brand">{{ item.title }}</span>
                          </span>
                        </a>
                      </li>
                    }
                  </ul>
                </section>
              }

              @if (post.status === 'published') {
                <!-- Reactions -->
                <div class="mt-8 flex flex-wrap gap-2" role="group" [attr.aria-label]="'Reactions' | t">
                  @for (reaction of reactions; track reaction.type) {
                    <button
                      type="button"
                      (click)="react(reaction.type)"
                      class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition focus:outline-none focus:ring-2 focus:ring-brand/30"
                      [ngClass]="
                        store.myReaction() === reaction.type
                          ? 'border-brand bg-brand-soft font-semibold text-brand'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-brand'
                      "
                      [attr.aria-pressed]="store.myReaction() === reaction.type"
                    >
                      <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">{{ reaction.icon }}</mat-icon>
                      {{ reaction.label | t }} · {{ store.reactionCounts()[reaction.type] }}
                    </button>
                  }
                </div>

                <!-- Comments -->
                <section class="mt-8 border-t border-slate-200 pt-6" [attr.aria-label]="'Comments' | t">
                  <h2 class="text-lg font-bold text-navy">{{ 'Comments' | t }} · {{ store.comments().length }}</h2>

                  @if (signedIn()) {
                    <form class="mt-3 flex flex-col gap-2" (ngSubmit)="addComment()">
                      <label for="blog-comment" class="sr-only">{{ 'Add a comment' | t }}</label>
                      <textarea
                        id="blog-comment"
                        name="comment"
                        rows="3"
                        maxlength="2000"
                        [(ngModel)]="commentText"
                        [placeholder]="'Add a comment...' | t"
                        class="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                      ></textarea>
                      <div class="flex justify-end">
                        <button
                          type="submit"
                          [disabled]="!commentText.trim() || posting()"
                          class="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-slate-300"
                        >
                          {{ (posting() ? 'Posting...' : 'Post comment') | t }}
                        </button>
                      </div>
                    </form>
                  } @else {
                    <p class="mt-2 text-sm text-slate-500">
                      <a routerLink="/login" class="font-semibold text-brand underline">{{ 'Sign in' | t }}</a>
                      {{ 'to react and join the conversation.' | t }}
                    </p>
                  }

                  <ul class="mt-4 space-y-4">
                    @for (comment of store.comments(); track comment.id) {
                      <li class="flex gap-3">
                        <span class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-end text-xs font-bold text-white" aria-hidden="true">
                          {{ initialsOf(comment.authorName) }}
                        </span>
                        <div class="min-w-0 flex-1">
                          <p class="text-sm">
                            <b class="text-slate-800">{{ comment.authorName }}</b>
                            <span class="text-xs text-slate-500"> · {{ blogDate(comment.createdAt) }}</span>
                          </p>
                          <p class="whitespace-pre-line break-words text-sm text-slate-700">{{ comment.text }}</p>
                        </div>
                        @if (canDeleteComment(comment.authorId)) {
                          <button
                            type="button"
                            (click)="deleteComment(comment.id)"
                            class="h-8 w-8 shrink-0 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-red-600"
                            [attr.aria-label]="'Delete comment' | t"
                            [title]="'Delete comment' | t"
                          >
                            <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">delete</mat-icon>
                          </button>
                        }
                      </li>
                    } @empty {
                      <li class="text-sm text-slate-500">{{ 'No comments yet.' | t }}</li>
                    }
                  </ul>
                </section>
              }
            </article>

            <!-- On this page, then Read next. Sticky; scrolls on its own when taller than the screen. -->
            @if (headings().length > 1 || similar().length) {
              <aside class="sticky top-32 hidden max-h-[calc(100vh-9rem)] self-start overflow-y-auto overflow-x-hidden text-sm lg:block">
                @if (headings().length > 1) {
                  <nav [attr.aria-label]="'On this page' | t">
                    <h2 class="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{{ 'On this page' | t }}</h2>
                    @for (heading of headings(); track $index) {
                      <button
                        type="button"
                        (click)="scrollToHeading($index)"
                        class="block w-full border-l-2 border-slate-200 py-1 pl-3 text-left text-slate-600 hover:border-brand hover:text-brand"
                      >
                        {{ heading }}
                      </button>
                    }
                  </nav>
                }

                @if (similar().length) {
                  <section [class.mt-6]="headings().length > 1" aria-labelledby="blog-read-next-side">
                    <h2 id="blog-read-next-side" class="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{{ 'Read next' | t }}</h2>
                    <ul class="space-y-1">
                      @for (item of similar(); track item.id) {
                        <li>
                          <a
                            [routerLink]="[context.basePath, item.id]"
                            class="group flex items-start gap-2.5 rounded-lg p-1.5 transition hover:bg-white focus:outline-none focus:ring-2 focus:ring-brand/40"
                          >
                            <span class="relative h-12 w-16 shrink-0 overflow-hidden rounded-md" [style.background]="coverOf(item)" aria-hidden="true">
                              @if (imageOf(item); as src) {
                                <img [src]="src" alt="" loading="lazy" decoding="async" class="absolute inset-0 h-full w-full object-cover object-[center_20%]" />
                              }
                            </span>
                            <span class="min-w-0">
                              <span class="line-clamp-3 font-semibold leading-snug text-slate-700 group-hover:text-brand">{{ item.title }}</span>
                              <span class="mt-0.5 block text-[11px] text-slate-500">{{ item.topic | t }}</span>
                            </span>
                          </a>
                        </li>
                      }
                    </ul>
                  </section>
                }
              </aside>
            }
          </div>
        }
      </div>
      @if (photo(); as p) {
        <div
          class="fixed inset-0 z-[1000] flex items-center justify-center bg-black/90 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="p.alt || ('Photo' | t)"
          (click)="closePhoto()"
        >
          <img [src]="p.src" [alt]="p.alt" class="max-h-full max-w-full rounded-lg object-contain" />
          <button
            #closePhotoButton
            type="button"
            class="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-800 hover:bg-white focus:outline-none focus:ring-2 focus:ring-card"
            (click)="closePhoto()"
            [attr.aria-label]="'Close' | t"
          >
            <mat-icon>close</mat-icon>
          </button>
          @if (p.alt) {
            <p class="absolute inset-x-4 bottom-3 text-center text-sm text-white/85">{{ p.alt }}</p>
          }
        </div>
      }
    </main>
  `,
})
export class BlogPostComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly access = inject(BlogAccessService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(HotToastService);
  private readonly pageTitle = inject(PageTitleService);
  protected readonly store = inject(BlogStore);

  protected readonly context = blogContextFromRoute(this.route);
  protected readonly reactions = BLOG_REACTIONS;
  protected readonly initialsOf = initialsOf;
  protected readonly blogDate = blogDate;

  private readonly prose = viewChild<ElementRef<HTMLElement>>('prose');
  private readonly closePhotoButton = viewChild<ElementRef<HTMLButtonElement>>('closePhotoButton');

  /** The photo shown full screen, if any. */
  protected readonly photo = signal<{ src: string; alt: string } | null>(null);
  private photoOpener: HTMLElement | null = null;

  /** Pictures in the post body open full screen too: make them reachable by keyboard. */
  private readonly prosePhotos = effect(() => {
    this.html();
    const root = this.prose()?.nativeElement;
    if (!root) return;
    setTimeout(() => {
      root.querySelectorAll<HTMLImageElement>('.kc-figure:not(.kc-youtube) img').forEach((img) => {
        img.tabIndex = 0;
        img.setAttribute('role', 'button');
        img.setAttribute('aria-label', `${this.i18n.t('Show the whole photo')}: ${img.alt}`);
      });
    });
  });

  private readonly focusPhotoClose = effect(() => {
    if (this.photo()) setTimeout(() => this.closePhotoButton()?.nativeElement.focus());
  });

  protected commentText = '';
  protected readonly posting = signal(false);

  protected readonly signedIn = computed(() => this.access.signedIn());
  protected readonly html = computed(() => renderKnowledgeContent(this.store.post()?.content ?? ''));
  protected readonly cover = computed(() => BLOG_COVERS[this.store.post()?.cover ?? 'teal'] ?? BLOG_COVERS.teal);
  protected readonly image = computed(() => {
    const src = this.store.post()?.coverImage;
    return isBlogImageSource(src) ? src : null;
  });
  protected readonly sectionMeta = computed(() => BLOG_SECTION_META[this.store.post()?.section ?? this.context.section]);
  protected readonly statusMeta = computed(() => BLOG_STATUS_META[this.store.post()?.status ?? 'draft']);
  protected readonly initials = computed(() => initialsOf(this.store.post()?.authorName ?? ''));
  protected readonly date = computed(() => blogDate(this.store.post()?.publishedAt ?? this.store.post()?.updatedAt));

  /** The same article in the other language, from the loaded feed (blog.model.ts translationGroup). */
  protected readonly translation = computed(() => {
    const post = this.store.post();
    if (!post?.language) return null;
    const group = translationGroup(post);
    return (
      this.store
        .posts()
        .find((other) => other.id !== post.id && !!other.language && other.language !== post.language && translationGroup(other) === group) ?? null
    );
  });

  /** Other published posts to read next (BlogStore.similarPosts); only for published posts. */
  protected readonly similar = computed(() =>
    this.store.post()?.status === 'published' ? this.store.similarPosts() : [],
  );

  /**
   * Read next comes from the section's feed. Arriving straight on a post
   * (not from the feed), load the feed once, in the browser only, after
   * the post itself is shown.
   */
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private feedRequested = false;
  private readonly loadFeedForSimilar = effect(() => {
    if (!this.browser || this.feedRequested || this.store.post()?.status !== 'published') return;
    if (this.store.posts().length || this.store.loading()) return;
    this.feedRequested = true;
    void this.store.loadFeed();
  });

  protected coverOf(post: BlogPost): string {
    return BLOG_COVERS[post.cover] ?? BLOG_COVERS.teal;
  }

  protected imageOf(post: BlogPost): string | null {
    return isBlogImageSource(post.coverImage) ? post.coverImage : null;
  }

  /** Top-level headings ("# Heading" in the post) for the contents list. */
  protected readonly headings = computed(() =>
    (this.store.post()?.content ?? '')
      .split('\n')
      .map((line) => /^#\s+(.+)$/.exec(line.trim())?.[1]?.replace(/[*`_]/g, '').trim())
      .filter((heading): heading is string => !!heading),
  );

  /** The author while it is a draft, and reviewers at any time. */
  protected readonly canEdit = computed(() => {
    const post = this.store.post();
    const uid = this.auth.firebaseUser()?.uid;

    if (!post) {
      return false;
    }

    return (
      this.access.canPublish(this.context) ||
      (post.authorId === uid && ['draft', 'in_review', 'changes_requested'].includes(post.status))
    );
  });

  private readonly seo = inject(SeoService);
  private readonly pageMeta = effect(() => this.applyPageMeta());

  /**
   * Tab title, and for public posts the title, description, picture and
   * BlogPosting data for search engines. Also called when a Read next link
   * reuses this page, because the router resets the title after the resolver.
   */
  private applyPageMeta(): void {
    const post = this.store.post();
    if (post?.title) {
      this.pageTitle.setDocumentTitle(post.title);
    }
    if (!post || this.context.section !== 'public' || post.status !== 'published') {
      return;
    }
    const path = `/blog/${encodeURIComponent(post.id)}`;
    const published = isoDate(post.publishedAt);
    this.seo.setPage({
      title: `${post.title} | Zebron Blog`,
      description: post.excerpt || shorten(post.content, 300),
      path,
      image: post.coverImage,
      type: 'article',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: shorten(post.excerpt || post.content, 300),
        image: post.coverImage ? [post.coverImage] : undefined,
        datePublished: published,
        dateModified: isoDate(post.updatedAt) ?? published,
        articleSection: post.topic,
        author: { '@type': 'Organization', name: post.authorName || 'Zebron' },
        publisher: ZEBRON_ORGANIZATION,
        mainEntityOfPage: `https://zebron.org${path}`,
      },
    });
  }

  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.store.setContext(this.context);
    // Read next links reuse this page with a new :postId, so follow the parameter.
    const subscription = this.route.paramMap.subscribe((params) => {
      const postId = params.get('postId') ?? '';
      // Public posts are loaded by the route's resolver (so the server sends the post).
      if (!this.route.snapshot.data['blogPreloaded'] || this.store.post()?.id !== postId) {
        void this.store.openPost(postId);
      } else {
        this.applyPageMeta();
      }
    });
    this.destroyRef.onDestroy(() => subscription.unsubscribe());
  }

  protected canDeleteComment(authorId: string): boolean {
    return authorId === this.auth.firebaseUser()?.uid || this.access.canPublish(this.context);
  }

  protected async react(type: (typeof BLOG_REACTIONS)[number]['type']): Promise<void> {
    if (!this.signedIn()) {
      this.toast.info(this.i18n.t('Sign in to react to posts.'));
      return;
    }

    await this.store.react(type);
  }

  protected async addComment(): Promise<void> {
    if (!this.commentText.trim() || this.posting()) {
      return;
    }

    this.posting.set(true);
    const added = await this.store.addComment(this.commentText);
    this.posting.set(false);

    if (added) {
      this.commentText = '';
    } else {
      this.toast.error(this.i18n.t('Your comment could not be posted. Please try again.'));
    }
  }

  protected async deleteComment(commentId: string): Promise<void> {
    try {
      await this.store.deleteComment(commentId);
    } catch {
      this.toast.error(this.i18n.t('The comment could not be deleted.'));
    }
  }

  protected openPhoto(src: string, alt: string): void {
    this.photoOpener = document.activeElement as HTMLElement | null;
    this.photo.set({ src, alt });
  }

  protected openProsePhoto(event: Event): void {
    const target = event.target as HTMLElement | null;
    const link = target?.closest<HTMLAnchorElement>('a.kc-youtube-link');
    if (link) {
      this.playYouTube(event, link);
      return;
    }
    if (target instanceof HTMLImageElement && target.closest('.kc-figure')) {
      event.preventDefault();
      this.openPhoto(target.currentSrc || target.src, target.alt);
    }
  }

  /** Swaps a YouTube thumbnail for the player (youtube-nocookie.com, allowed by the site's CSP). */
  private playYouTube(event: Event, link: HTMLAnchorElement): void {
    const id = youTubeId(link.href);
    if (!id) return;
    event.preventDefault();
    const player = document.createElement('iframe');
    player.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    player.title = link.title || 'YouTube video';
    player.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    player.allowFullscreen = true;
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    link.replaceWith(player);
    player.focus();
  }

  protected closePhoto(): void {
    if (!this.photo()) return;
    this.photo.set(null);
    this.photoOpener?.focus();
    this.photoOpener = null;
  }

  protected scrollToHeading(index: number): void {
    const heading = this.prose()?.nativeElement.querySelectorAll('h2')[index];
    heading?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  protected async copyLink(): Promise<void> {
    const link = `${window.location.origin}${this.context.basePath}/${this.store.post()?.id ?? ''}`;

    try {
      await navigator.clipboard.writeText(link);
      this.toast.success(this.i18n.t('Link copied.'));
    } catch {
      this.toast.info(link);
    }
  }
}

/** A Firestore timestamp as an ISO date, or undefined. */
function isoDate(value: { toDate(): Date } | null | undefined): string | undefined {
  try {
    return value?.toDate().toISOString();
  } catch {
    return undefined;
  }
}
