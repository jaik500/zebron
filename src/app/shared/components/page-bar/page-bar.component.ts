import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

/**
 * The standard page bar under the Zebron header, the same as RondConnect's:
 * a slim brand-gradient strip with an icon and one line saying what the page
 * is for, and the page's actions on the right.
 *
 *   <app-page-bar icon="storefront" [text]="'Buy and sell near you.' | t">
 *     <a class="zb-bar-action-primary" routerLink="/market/sell">…</a>
 *   </app-page-bar>
 *
 * The page title is already in the Zebron header, so the bar doesn't repeat
 * it; pass `title` to give screen readers the page's h1 (visually hidden).
 * Actions: use the `zb-bar-action` (outlined) or `zb-bar-action-primary`
 * (white) classes so every page's buttons look the same.
 */
@Component({
  selector: 'app-page-bar',
  standalone: true,
  imports: [MatIconModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="border-b border-black/10 bg-linear-to-r from-brand-dark via-brand to-brand text-white shadow-[0_2px_8px_rgba(3,45,66,0.18)]"
      data-testid="page-bar"
    >
      <div class="mx-auto flex min-h-10 max-w-7xl items-center gap-2 px-3 py-1 sm:gap-3 sm:px-6 lg:px-8">
        @if (back()) {
          <a [routerLink]="back()" class="zb-back-nav -ml-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/90 hover:bg-always-white/15" [attr.aria-label]="backLabel()" [title]="backLabel()" data-testid="page-bar-back">
            <mat-icon aria-hidden="true" class="!h-5 !w-5 !text-[20px] !leading-none">arrow_back</mat-icon>
          </a>
        }
        @if (title()) {
          <h1 class="sr-only">{{ title() }}</h1>
        }
        <p class="flex min-w-0 flex-1 items-center gap-1.5 text-[13px] font-medium text-white">
          @if (icon()) {
            <mat-icon aria-hidden="true" class="!h-4 !w-4 shrink-0 !text-[16px] !leading-none text-white/70">{{ icon() }}</mat-icon>
          }
          <span class="truncate" [class.max-sm:hidden]="!!shortText()">{{ text() }}</span>
          @if (shortText()) {
            <span class="truncate sm:hidden">{{ shortText() }}</span>
          }
        </p>
        <div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ng-content />
        </div>
      </div>
    </div>
  `,
  styles: `
    :host { display: block; }
    :host ::ng-deep .zb-bar-action,
    :host ::ng-deep .zb-bar-action-primary {
      display: inline-flex; align-items: center; gap: 0.25rem; height: 2rem; padding: 0 0.75rem;
      border-radius: 9999px; font-size: 0.8125rem; font-weight: 600; white-space: nowrap;
    }
    :host ::ng-deep .zb-bar-action { border: 1px solid rgb(255 255 255 / 0.5); color: #fff; }
    :host ::ng-deep .zb-bar-action:hover { background: rgb(255 255 255 / 0.15); }
    :host ::ng-deep .zb-bar-action-primary { background: #fff; color: var(--color-brand, #007979); }
    :host ::ng-deep .zb-bar-action-primary:hover { background: #f0fdfa; }
    :host ::ng-deep .zb-bar-action:focus-visible,
    :host ::ng-deep .zb-bar-action-primary:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
    :host ::ng-deep .zb-bar-action mat-icon,
    :host ::ng-deep .zb-bar-action-primary mat-icon { width: 1.125rem; height: 1.125rem; font-size: 18px; line-height: 1; }
  `,
})
export class PageBarComponent {
  /** One line: what the page is for. */
  readonly text = input('');
  /** Shown instead of text on phones, when the line would be cut off there. */
  readonly shortText = input('');
  /** Material icon name shown before the text. */
  readonly icon = input('');
  /** The page's h1, for screen readers (the Zebron header already shows it). */
  readonly title = input('');
  /** Where the back arrow goes (none when empty), and its label. */
  readonly back = input('');
  readonly backLabel = input('Back');
}
