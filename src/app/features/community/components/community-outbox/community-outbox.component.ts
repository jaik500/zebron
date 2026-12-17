import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, untracked } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { AuthService } from '../../../../core/services/auth.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CommunityOutboxService, OutboxPost } from '../../services/community-outbox.service';
import { CommunityStore } from '../../store/community.store';
import { plainPostText } from '../../post-text';

/**
 * Posts with photos made with no connection, shown at the top of the feed
 * until they are sent (CommunityOutboxService). Opening the feed also
 * starts sending them, and the feed reloads when one has been sent.
 */
@Component({
  selector: 'app-community-outbox',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, TranslatePipe],
  template: `
    @for (item of items(); track item.post.id) {
      <article class="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-800">
        <div class="mb-2 flex items-center gap-2 text-xs font-medium text-amber-900">
          <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">{{ item.post.failed ? 'error_outline' : 'schedule' }}</mat-icon>
          @if (item.post.failed) {
            <span>{{ 'Could not be sent' | t }}</span>
          } @else {
            <span>{{ 'Waiting to send: saved on this device, sent when you are back online' | t }}</span>
          }
        </div>
        <h3 class="font-semibold text-slate-900">{{ item.post.title }}</h3>
        <p class="mt-1 line-clamp-3 whitespace-pre-line text-slate-700">{{ plainText(item.post.content) }}</p>
        @if (item.previews.length) {
          <div class="mt-3 flex gap-2 overflow-x-auto">
            @for (preview of item.previews; track $index) {
              <img [src]="preview" alt="" class="h-20 w-20 shrink-0 rounded-lg object-cover" />
            }
          </div>
        }
        @if (item.post.failed) {
          <p class="mt-2 text-xs text-red-700">{{ item.post.failed }}</p>
        }
        <div class="mt-3 flex justify-end gap-2">
          @if (item.post.failed) {
            <button type="button" class="rounded-full px-3 py-1.5 text-sm font-semibold text-[#087F80] hover:bg-teal-50" (click)="outbox.retry(item.post.id)">
              {{ 'Try again' | t }}
            </button>
          }
          <button type="button" class="rounded-full px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-amber-100" (click)="remove(item.post)">
            {{ 'Remove' | t }}
          </button>
        </div>
      </article>
    }
  `,
})
export class CommunityOutboxComponent {
  protected readonly outbox = inject(CommunityOutboxService);
  private readonly auth = inject(AuthService);
  private readonly store = inject(CommunityStore);

  /** Without formatting marks, as the feed will show it. */
  protected plainText(content: string): string {
    return plainPostText({ content, formatted: true });
  }

  /** Object URLs for the photos, made once per post and released with it. */
  private readonly previewUrls = new Map<string, string[]>();

  protected readonly items = computed(() => {
    const posts = this.outbox.items();
    for (const [id, urls] of this.previewUrls) {
      if (!posts.some((post) => post.id === id)) {
        urls.forEach((url) => URL.revokeObjectURL(url));
        this.previewUrls.delete(id);
      }
    }
    return posts.map((post) => {
      let previews = this.previewUrls.get(post.id);
      if (!previews) {
        previews = post.photos.map((photo) => URL.createObjectURL(photo.blob));
        this.previewUrls.set(post.id, previews);
      }
      return { post, previews };
    });
  });

  constructor() {
    effect(() => {
      const uid = this.auth.firebaseUser()?.uid;
      if (uid) untracked(() => void this.outbox.start(uid));
    });

    // A queued post was sent: show it in the feed.
    let lastSent = this.outbox.sent();
    effect(() => {
      const sent = this.outbox.sent();
      if (sent === lastSent) return;
      lastSent = sent;
      untracked(() => void this.store.refresh());
    });

    inject(DestroyRef).onDestroy(() => {
      for (const urls of this.previewUrls.values()) urls.forEach((url) => URL.revokeObjectURL(url));
      this.previewUrls.clear();
    });
  }

  protected remove(post: OutboxPost): void {
    if (!confirm('Remove this post? It has not been sent and will be deleted from this device.')) return;
    void this.outbox.discard(post.id);
  }
}
