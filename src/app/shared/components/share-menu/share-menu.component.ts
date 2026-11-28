import { ChangeDetectionStrategy, Component, PLATFORM_ID, computed, inject, input } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { HotToastService } from '@ngxpert/hot-toast';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

/** Where shared links point: the public site, so previews and links work from anywhere. */
export const PUBLIC_SITE = 'https://zebron.org';

/**
 * Share a public page: Facebook, LinkedIn, X, WhatsApp, email, copy link,
 * and the phone's own share sheet where there is one.
 *
 *   <app-share-menu [url]="'/blog/' + post.id" [title]="post.title" [text]="post.excerpt" />
 *
 * - url: a path ("/blog/abc") or a full https address; paths are shared
 *   as https://zebron.org/..., so they work wherever they are pasted.
 * - variant: 'button' (outlined, with "Share"), 'icon' (grey icon) or
 *   'icon-light' (white icon, for the teal action bars).
 *
 * Nothing is sent to Zebron or to the networks until the person picks one:
 * each choice opens that network's own share page in a new tab. The preview
 * there (title, summary, picture) comes from the page's link-preview tags
 * (index.html, and server.ts for blog posts and courses).
 */
@Component({
  selector: 'app-share-menu',
  imports: [MatMenuModule, MatIconModule, MatDividerModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (variant()) {
      @case ('button') {
        <button
          type="button"
          [matMenuTriggerFor]="shareMenu"
          class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:border-[#007979] hover:text-[#007979]"
        >
          <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">share</mat-icon>
          {{ label() | t }}
        </button>
      }
      @case ('icon-light') {
        <button
          type="button"
          [matMenuTriggerFor]="shareMenu"
          class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 hover:bg-white/15 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/50"
          [attr.aria-label]="label() | t"
          [title]="label() | t"
        >
          <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">share</mat-icon>
        </button>
      }
      @default {
        <button
          type="button"
          [matMenuTriggerFor]="shareMenu"
          class="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#007979]"
          [attr.aria-label]="label() | t"
          [title]="label() | t"
        >
          <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">share</mat-icon>
        </button>
      }
    }

    <mat-menu #shareMenu="matMenu" xPosition="before">
      <button mat-menu-item type="button" (click)="open('facebook')">
        <span class="mat-icon zb-share__brand" style="background:#1877f2" aria-hidden="true">f</span>
        <span>Facebook</span>
      </button>
      <button mat-menu-item type="button" (click)="open('linkedin')">
        <span class="mat-icon zb-share__brand" style="background:#0a66c2" aria-hidden="true">in</span>
        <span>LinkedIn</span>
      </button>
      <button mat-menu-item type="button" (click)="open('x')">
        <span class="mat-icon zb-share__brand" style="background:#0f1419" aria-hidden="true">X</span>
        <span>X</span>
      </button>
      <button mat-menu-item type="button" (click)="open('whatsapp')">
        <span class="mat-icon zb-share__brand" style="background:#25d366" aria-hidden="true"><mat-icon class="!h-4 !w-4 !text-[16px]">chat</mat-icon></span>
        <span>WhatsApp</span>
      </button>
      <button mat-menu-item type="button" (click)="open('email')">
        <mat-icon aria-hidden="true">mail</mat-icon>
        <span>{{ 'Email' | t }}</span>
      </button>
      <mat-divider></mat-divider>
      <button mat-menu-item type="button" (click)="copy()">
        <mat-icon aria-hidden="true">link</mat-icon>
        <span>{{ 'Copy link' | t }}</span>
      </button>
      @if (canUseShareSheet) {
        <button mat-menu-item type="button" (click)="shareSheet()">
          <mat-icon aria-hidden="true">ios_share</mat-icon>
          <span>{{ 'More options…' | t }}</span>
        </button>
      }
    </mat-menu>
  `,
  styles: `
    .zb-share__brand {
      display: inline-flex !important;
      align-items: center;
      justify-content: center;
      height: 22px !important;
      width: 22px !important;
      border-radius: 6px;
      color: #fff !important;
      font: 700 12px/1 Inter, system-ui, sans-serif !important;
      letter-spacing: -0.02em;
    }
  `,
})
export class ShareMenuComponent {
  private readonly toast = inject(HotToastService);
  private readonly i18n = inject(I18nService);

  readonly url = input.required<string>();
  readonly title = input('');
  readonly text = input('');
  readonly label = input('Share');
  readonly variant = input<'button' | 'icon' | 'icon-light'>('button');

  protected readonly canUseShareSheet =
    isPlatformBrowser(inject(PLATFORM_ID)) && typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  /** Full public address of the page. */
  private readonly link = computed(() => {
    const url = this.url().trim();
    return /^https?:\/\//.test(url) ? url : `${PUBLIC_SITE}${url.startsWith('/') ? '' : '/'}${url}`;
  });

  protected open(network: 'facebook' | 'linkedin' | 'x' | 'whatsapp' | 'email'): void {
    const link = encodeURIComponent(this.link());
    const title = this.title().trim();
    const summary = this.text().trim().slice(0, 200);
    const pages: Record<typeof network, string> = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${link}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${link}`,
      x: `https://x.com/intent/tweet?url=${link}&text=${encodeURIComponent(title)}`,
      whatsapp: `https://wa.me/?text=${encodeURIComponent(`${title ? title + ' ' : ''}${this.link()}`)}`,
      email: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${summary ? summary + '\n\n' : ''}${this.link()}`)}`,
    };
    if (network === 'email') {
      window.location.href = pages.email;
      return;
    }
    window.open(pages[network], '_blank', 'noopener,noreferrer,width=640,height=640');
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.link());
      this.toast.success(this.i18n.t('Link copied.'));
    } catch {
      window.prompt(this.i18n.t('Copy this link'), this.link());
    }
  }

  protected async shareSheet(): Promise<void> {
    try {
      await navigator.share({ title: this.title() || undefined, text: this.text() || undefined, url: this.link() });
    } catch {
      // Closed by the person, or not allowed here: nothing to do.
    }
  }
}
