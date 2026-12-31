import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { CompanyPageService } from '../companies/company-page.service';
import { CommunityUserService } from '../community/services/community-user.service';
import { ReviewSubject } from '../../shared/reviews/review.model';
import { ReviewsComponent } from '../../shared/reviews/reviews.component';
import { MarketCardComponent } from './market-card.component';
import { MarketFollowService } from './market-follow.service';
import { MarketItem, shopItems } from './market.model';
import { MarketService } from './market.service';

interface ShopOwner {
  kind: 'member' | 'company';
  /** Member uid or company page slug. */
  key: string;
  /** m-{uid} or c-{organizationId}: whose reviews these are. */
  reviewKey: string;
  name: string;
  photoUrl: string;
  verified: boolean;
}

/**
 * A seller's shop: everything a member (/market/seller/:sellerId) or a
 * company page (/market/company/:slug) has for sale, with Follow and,
 * for members, Message. Items come from the Market list already
 * downloaded (no reads); the header reads the profile or company page once.
 */
@Component({
  selector: 'app-market-shop',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, TranslatePipe, MarketCardComponent, ReviewsComponent],
  template: `
    <div class="zb-page mt-16 py-4 sm:py-6">
      <a routerLink="/market" class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
        <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">arrow_back</mat-icon>{{ 'Market' | t }}
      </a>

      @if (owner(); as o) {
        <header class="mt-3 flex flex-wrap items-center gap-4 rounded-2xl border border-brand-line-soft bg-white p-4 sm:p-5" data-testid="market-shop">
          <span aria-hidden="true" class="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-lg font-bold text-brand"
            [class.rounded-xl]="o.kind === 'company'">
            @if (o.photoUrl) { <img [src]="o.photoUrl" alt="" class="h-full w-full object-cover" /> } @else { {{ initials(o.name) }} }
          </span>
          <div class="min-w-0 flex-1">
            <h1 class="flex items-center gap-1 text-xl font-semibold text-navy">
              <span class="truncate">{{ o.name }}</span>
              @if (o.verified) { <mat-icon class="!h-5 !w-5 shrink-0 !text-[20px] text-brand" [attr.aria-label]="'Verified business' | t">verified</mat-icon> }
            </h1>
            <p class="text-sm text-slate-500">
              {{ (items().length === 1 ? '1 item for sale' : '{n} items for sale') | t: { n: items().length } }}
            </p>
            <a [routerLink]="o.kind === 'company' ? ['/companies', o.key] : ['/community/users', o.key]" class="text-sm font-semibold text-brand hover:underline">
              {{ (o.kind === 'company' ? 'Company page' : 'Profile') | t }}
            </a>
          </div>
          @if (!isMe()) {
            <div class="flex gap-2">
              <button type="button" (click)="toggleFollow()" [disabled]="busy()" data-testid="market-follow"
                [attr.aria-pressed]="following()"
                class="inline-flex h-10 items-center gap-1 rounded-full px-4 text-sm font-semibold disabled:opacity-60"
                [class]="following() ? 'border border-brand-line bg-white text-navy hover:bg-brand-soft' : 'bg-brand text-white hover:bg-brand-dark'">
                <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">{{ following() ? 'check' : 'add' }}</mat-icon>
                {{ (following() ? 'Following' : 'Follow') | t }}
              </button>
              @if (o.kind === 'member') {
                <a [routerLink]="signedIn() ? '/community/chat' : '/login'" [queryParams]="signedIn() ? { to: o.key } : {}"
                  class="inline-flex h-10 items-center gap-1 rounded-full border border-brand-line bg-white px-4 text-sm font-semibold text-brand hover:bg-brand-soft">
                  <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">forum</mat-icon>{{ 'Message' | t }}
                </a>
              }
            </div>
          }
        </header>
      } @else if (!loading()) {
        <p class="mt-6 rounded-2xl border border-dashed border-brand-line bg-white p-6 text-center text-sm text-slate-600">
          @if (signedIn()) {
            {{ 'This seller could not be found.' | t }}
          } @else {
            {{ 'This seller has nothing for sale right now. Members can open the page.' | t }}
            <a routerLink="/login" class="font-semibold text-brand underline">{{ 'Sign in' | t }}</a>
          }
        </p>
      }

      @if (loading()) {
        <ul class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6" aria-hidden="true">
          @for (n of skeleton; track n) { <li><div class="aspect-square animate-pulse rounded-xl bg-brand-soft"></div></li> }
        </ul>
      } @else if (items().length) {
        <ul class="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6" data-testid="market-shop-grid">
          @for (item of items(); track item.id) {
            <li class="min-w-0"><app-market-card [item]="item" /></li>
          }
        </ul>
      } @else if (owner()) {
        <p class="mt-6 rounded-2xl border border-dashed border-brand-line bg-white p-6 text-center text-sm text-slate-600">{{ 'Nothing for sale right now.' | t }}</p>
      }

      <!-- Reviews of the seller: loaded when they scroll into view -->
      @if (reviewed(); as subject) {
        <div id="reviews-place" class="mt-8 scroll-mt-20">
          @defer (on viewport) {
            <app-reviews [subject]="subject" />
          } @placeholder {
            <div class="h-32 rounded-2xl border border-slate-200 bg-white" aria-hidden="true"></div>
          }
        </div>
      }
    </div>
  `,
})
export class MarketShopComponent {
  /** /market/seller/:sellerId */
  readonly sellerId = input('');
  /** /market/company/:slug */
  readonly slug = input('');

  private readonly market = inject(MarketService);
  private readonly follows = inject(MarketFollowService);
  private readonly users = inject(CommunityUserService);
  private readonly companies = inject(CompanyPageService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly toast = inject(HotToastService);

  protected readonly skeleton = Array.from({ length: 6 }, (_, i) => i);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly owner = signal<ShopOwner | null>(null);
  private readonly all = signal<MarketItem[]>([]);

  private readonly uid = computed(() => this.auth.firebaseUser()?.uid ?? '');
  protected readonly signedIn = computed(() => !!this.uid());
  protected readonly isMe = computed(() => this.owner()?.kind === 'member' && this.owner()?.key === this.uid());
  protected readonly items = computed(() => {
    const o = this.owner();
    return o ? shopItems(this.all(), o.kind, o.key) : [];
  });
  protected readonly reviewed = computed<ReviewSubject | null>(() => {
    const o = this.owner();
    // The stars come with their items; with nothing for sale the list does not say, so the totals are read.
    return o ? { type: 'market-seller', key: o.reviewKey, visibleTo: null, rating: this.items().length ? this.items()[0].sellerRating : null, own: this.isMe() } : null;
  });
  protected readonly following = computed(() => {
    const o = this.owner();
    return !!o && this.follows.isFollowing(o.kind, o.key);
  });

  constructor() {
    effect(() => {
      const sellerId = this.sellerId();
      const slug = this.slug();
      untracked(() => void this.load(sellerId, slug));
    });
    effect(() => {
      const uid = this.uid();
      if (uid) untracked(() => void this.follows.load(uid));
    });
  }

  private async load(sellerId: string, slug: string): Promise<void> {
    this.loading.set(true);
    try {
      const [items, owner] = await Promise.all([this.market.list().catch(() => [] as MarketItem[]), this.readOwner(sellerId, slug)]);
      this.all.set(items);
      this.owner.set(owner);
    } finally {
      this.loading.set(false);
    }
  }

  private async readOwner(sellerId: string, slug: string): Promise<ShopOwner | null> {
    if (slug) {
      const page = await this.companies.find(slug).catch(() => null);
      return page ? { kind: 'company', key: page.slug, reviewKey: `c-${page.id}`, name: page.name, photoUrl: page.logoUrl, verified: page.verified } : null;
    }
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(sellerId)) return null;
    const user = await this.users.getUserById(sellerId).catch(() => null);
    if (user) return { kind: 'member', key: sellerId, reviewKey: `m-${sellerId}`, name: user.displayName || this.i18n.t('Member'), photoUrl: user.photoUrl ?? '', verified: false };
    // Profile not readable (signed out): the name on their items.
    const item = (await this.market.list().catch(() => [] as MarketItem[])).find((i) => i.sellerId === sellerId && !i.company);
    return item ? { kind: 'member', key: sellerId, reviewKey: `m-${sellerId}`, name: item.sellerName, photoUrl: '', verified: false } : null;
  }

  protected async toggleFollow(): Promise<void> {
    const o = this.owner();
    const uid = this.uid();
    if (!o) return;
    if (!uid) {
      await this.router.navigate(['/login']);
      return;
    }
    this.busy.set(true);
    try {
      await this.follows.load(uid);
      const follow = !this.following();
      await this.follows.set(uid, o.kind, o.key, follow);
      this.toast.success(this.i18n.t(follow ? 'You follow {name}. Their new items show at the top of Market.' : 'You no longer follow {name}.', { name: o.name }));
    } catch {
      this.toast.error(this.i18n.t('Something went wrong. Please try again.'));
    } finally {
      this.busy.set(false);
    }
  }

  protected initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }
}
