import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { CommunityPostResource } from '../../models/community-post.model';
import { RESOURCE_KIND_ICONS, RESOURCE_KIND_LABELS, isZebronPath, linkHost } from './post-attachments';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';

/**
 * A shared resource in a post: kind, title, a short description and where
 * it leads. Zebron resources and courses open inside Zebron; web links open
 * in a new tab.
 *
 *   <app-post-resource-card [resource]="post.resource" />
 *   <app-post-resource-card [resource]="draft" [removable]="true" (remove)="…" />   (composer)
 */
@Component({
  selector: 'app-post-resource-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, RouterLink, MatIconModule, TranslatePipe],
  template: `
    <div class="flex min-w-0 items-stretch overflow-hidden rounded-xl border border-brand/25 bg-brand-faint">
      @if (internal()) {
        <a [routerLink]="resource().url" class="flex min-w-0 flex-1 items-start gap-3 p-3 hover:bg-brand-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand">
          <ng-container *ngTemplateOutlet="body" />
        </a>
      } @else {
        <a
          [href]="resource().url"
          target="_blank"
          rel="noopener noreferrer nofollow ugc"
          class="flex min-w-0 flex-1 items-start gap-3 p-3 hover:bg-brand-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
        >
          <ng-container *ngTemplateOutlet="body" />
        </a>
      }
      @if (removable()) {
        <button
          type="button"
          (click)="remove.emit()"
          class="shrink-0 border-l border-brand/15 px-3 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
          [attr.aria-label]="'Remove resource' | t"
          [title]="'Remove resource' | t"
        >
          <mat-icon class="!h-5 !w-5 !text-[20px]">close</mat-icon>
        </button>
      }
    </div>

    <ng-template #body>
      <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-brand shadow-sm" aria-hidden="true">
        <mat-icon>{{ icon() }}</mat-icon>
      </span>
      <span class="min-w-0 flex-1">
        <span class="block text-[11px] font-semibold uppercase tracking-wide text-brand">{{ kindLabel() }}</span>
        <span class="mt-0.5 block truncate text-sm font-semibold text-slate-900">{{ resource().title }}</span>
        @if (resource().description) {
          <span class="mt-0.5 line-clamp-2 block text-xs leading-5 text-slate-600">{{ resource().description }}</span>
        }
        <span class="mt-1 flex items-center gap-1 text-xs text-slate-500">
          @if (internal()) {
            {{ 'Open in Zebron' | t }}
          } @else {
            {{ host() }}
            <mat-icon class="!h-3.5 !w-3.5 !text-[14px]" aria-hidden="true">open_in_new</mat-icon>
            <span class="sr-only">{{ '(opens in a new tab)' | t }}</span>
          }
        </span>
      </span>
    </ng-template>
  `,
})
export class PostResourceCardComponent {
  readonly resource = input.required<CommunityPostResource>();
  readonly removable = input(false);
  readonly remove = output<void>();

  protected readonly internal = computed(() => this.resource().kind !== 'link' && isZebronPath(this.resource().url));
  protected readonly host = computed(() => linkHost(this.resource().url));
  protected readonly icon = computed(() => RESOURCE_KIND_ICONS[this.resource().kind] ?? 'link');
  protected readonly kindLabel = computed(() => RESOURCE_KIND_LABELS[this.resource().kind] ?? 'Link');
}
