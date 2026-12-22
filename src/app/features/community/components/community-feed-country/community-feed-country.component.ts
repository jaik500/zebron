import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';

import { CountryService } from '../../../../core/country/country.service';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { AuthService } from '../../../../core/services/auth.service';
import { feedCountryOptions } from '../../feed-country-options';
import { CommunityPostService } from '../../services/community-post.service';
import { CommunityScopeService } from '../../services/community-scope.service';
import { CommunityStore } from '../../store/community.store';

/**
 * RondConnect's "Posts from" menu, a small pill in the teal Community header
 * (network plan 1b): United States, Cameroon, the member's profile country
 * when it is another one, or Every country. Shown on the public Home and
 * Trending feeds only; organization communities, Following and Saved are not
 * filtered by country. The choice lasts until the page is reloaded.
 */
@Component({
  selector: 'app-community-feed-country',
  standalone: true,
  imports: [MatIconModule, MatMenuModule, MatTooltipModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (visible()) {
      <button
        type="button"
        data-testid="feed-country"
        [matMenuTriggerFor]="countryMenu"
        [matTooltip]="'Posts from' | t"
        [attr.aria-label]="('Posts from' | t) + ' ' + currentLabel()"
        class="inline-flex h-8 max-w-[11rem] items-center gap-1 rounded-full border border-white/40 bg-always-white/5 pl-2 pr-1.5 text-sm font-semibold text-white hover:bg-always-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-card"
      >
        <mat-icon aria-hidden="true" class="!h-4 !w-4 shrink-0 !text-[16px]">public</mat-icon>
        <span class="truncate">{{ currentLabel() }}</span>
        <mat-icon aria-hidden="true" class="!h-4 !w-4 shrink-0 !text-[16px]">expand_more</mat-icon>
      </button>
    }

    <!-- The bar's ⋮ menu on phones lists the same options (options(), choose()). -->
    <mat-menu #countryMenu="matMenu" xPosition="before">
        <p class="px-4 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{{ 'Posts from' | t }}</p>
        @for (option of options(); track option.code) {
          <button mat-menu-item type="button" (click)="choose(option.code)" [attr.aria-current]="option.code === feedCountry() ? 'true' : null">
            <mat-icon [style.color]="option.code === feedCountry() ? 'var(--text-color-brand)' : null">{{ option.code === feedCountry() ? 'check' : (option.code ? 'flag' : 'public') }}</mat-icon>
            <span [class.font-semibold]="option.code === feedCountry()">{{ option.label | t }}</span>
          </button>
        }
      </mat-menu>
  `,
})
export class CommunityFeedCountryComponent {
  private readonly store = inject(CommunityStore);
  private readonly postService = inject(CommunityPostService);
  private readonly countryService = inject(CountryService);
  private readonly auth = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly scope = inject(CommunityScopeService);

  /** The country the public feed shows ('' = every country). */
  readonly feedCountry = this.postService.feedCountry;



  readonly visible = computed(() => {
    const mode = this.store.feedMode();
    return !this.scope.organizationId() && !this.scope.communityId() && (mode === 'home' || mode === 'trending');
  });

  readonly options = computed(() =>
    feedCountryOptions({
      visitor: this.countryService.country(),
      profileCountry: this.auth.user()?.currentCountry,
      selected: this.feedCountry(),
      language: this.i18n.language(),
      everyCountryLabel: this.i18n.t('Every country'),
    }),
  );

  readonly currentLabel = computed(
    () => this.options().find((option) => option.code === this.feedCountry())?.label ?? this.i18n.t('Every country'),
  );

  choose(code: string): void {
    if (code === this.feedCountry()) return;
    void this.store.setFeedCountry(code);
  }
}
