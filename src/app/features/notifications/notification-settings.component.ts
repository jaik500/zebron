import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { NotificationService } from '../../core/services/notification.service';

import { shopOrdersOpen } from '../shop-orders/shop-open';
import { NotificationSettings, PushCategory, PushNotificationService } from './push-notification.service';

/**
 * /notifications, top: phone notifications for this device, which kinds to
 * receive (all devices), and an optional WhatsApp number for support replies.
 */
@Component({
  selector: 'app-notification-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, MatIconModule, TranslatePipe],
  template: `
    <section class="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <!-- Header: tinted, with the hide/show toggle -->
      <div class="flex items-center gap-3 bg-teal-50/70 px-4 py-3 max-sm:gap-2 max-sm:px-3 max-sm:py-2 sm:flex-wrap" [class.border-b]="showDetails()" [class.border-teal-100]="showDetails()">
        <mat-icon class="text-slate-500" aria-hidden="true">phone_iphone</mat-icon>
        <div class="min-w-0 flex-1">
          <p class="font-semibold text-slate-900">{{ 'Phone notifications' | t }}</p>
          <!-- Phones: no description, except when something needs doing (blocked, unsupported, unavailable). -->
          <p [class]="push.state() === 'on' || push.state() === 'off' || push.state() === 'checking' ? 'text-sm text-slate-600 max-sm:hidden' : 'text-sm text-slate-600'">
            @switch (push.state()) {
              @case ('on') { {{ 'On for this device. They appear even when Zebron is closed.' | t }} }
              @case ('blocked') { {{ 'Blocked in this browser. Allow notifications for zebron.org in your browser or phone settings, then reload.' | t }} }
              @case ('unsupported') {
                {{ (push.needsInstall() ? 'On iPhone and iPad, install Zebron first: Share → Add to Home Screen, then open it from your home screen.' : 'This browser can’t show notifications. Try Chrome, Edge, Firefox or the installed Zebron app.') | t }}
              }
              @case ('unavailable') { {{ 'Not available right now. Reload the page and try again.' | t }} }
              @case ('checking') { {{ 'Checking…' | t }} }
              @default { {{ 'Get messages, replies and bookings on this device, even when Zebron is closed.' | t }} }
            }
          </p>
        </div>
        @if (push.state() === 'off') {
          <button type="button" (click)="enable()" [disabled]="busy()" class="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
            <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">notifications_active</mat-icon>{{ 'Turn on' | t }}
          </button>
        } @else if (push.state() === 'on') {
          <!-- Phones: icons only. -->
          <div class="flex shrink-0 gap-2 max-sm:gap-1">
            <button type="button" (click)="test()" [disabled]="busy()" [attr.aria-label]="'Send a test' | t" [title]="'Send a test' | t" class="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 max-sm:w-9 max-sm:justify-center max-sm:px-0">
              <mat-icon class="!h-[18px] !w-[18px] !text-[18px] sm:!hidden" aria-hidden="true">send</mat-icon><span class="max-sm:hidden">{{ 'Send a test' | t }}</span>
            </button>
            <button type="button" (click)="disable()" [disabled]="busy()" [attr.aria-label]="'Turn off' | t" [title]="'Turn off' | t" class="inline-flex h-9 items-center gap-1 rounded-lg px-3 text-sm font-semibold text-slate-600 hover:bg-teal-100 disabled:opacity-60 max-sm:w-9 max-sm:justify-center max-sm:px-0">
              <mat-icon class="!h-[18px] !w-[18px] !text-[18px] sm:!hidden" aria-hidden="true">notifications_off</mat-icon><span class="max-sm:hidden">{{ 'Turn off' | t }}</span>
            </button>
          </div>
        }
        <button type="button" (click)="toggleDetails()" class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
          [attr.aria-expanded]="showDetails()" aria-controls="zb-notification-details"
          [attr.aria-label]="(showDetails() ? 'Hide details' : 'Show details') | t" [title]="(showDetails() ? 'Hide details' : 'Show details') | t">
          <mat-icon aria-hidden="true">{{ showDetails() ? 'expand_less' : 'expand_more' }}</mat-icon>
        </button>
      </div>

      @if (showDetails() && settings(); as current) {
        <div id="zb-notification-details" class="px-4 pt-3">
          <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ 'Notify me about' | t }}</p>
          <ul class="mt-1 divide-y divide-slate-100">
            @for (category of categories; track category.key) {
              @if (category.key !== 'admin' || current.isPlatformAdmin) {
              <li class="flex items-center gap-3 py-2">
                <mat-icon class="!h-5 !w-5 !text-[20px] text-slate-400" aria-hidden="true">{{ category.icon }}</mat-icon>
                <div class="min-w-0 flex-1">
                  <p class="text-sm font-medium text-slate-900">{{ category.label | t }}</p>
                  <p class="text-xs text-slate-500">{{ category.hint | t }}</p>
                </div>
                <label class="inline-flex cursor-pointer items-center">
                  <span class="sr-only">{{ category.label | t }}</span>
                  <input type="checkbox" class="peer sr-only" [checked]="current.push[category.key]" [disabled]="busy()" (change)="setCategory(category.key, $any($event.target).checked)" />
                  <span class="relative h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-teal-300 peer-disabled:opacity-60 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" aria-hidden="true"></span>
                </label>
              </li>
              }
            }
          </ul>
        </div>

        <div class="mx-4 mb-4 mt-3 border-t border-slate-100 pt-3">
          <label for="zb-whatsapp" class="text-sm font-medium text-slate-900">{{ 'WhatsApp number (optional)' | t }}</label>
          <p class="text-xs text-slate-500">{{ 'Lets Zebron Support and your organizations’ support teams reply to your requests on WhatsApp. Only they see it.' | t }}</p>
          <form class="mt-2 flex flex-wrap gap-2" (ngSubmit)="saveWhatsApp()">
            <input id="zb-whatsapp" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" maxlength="30" placeholder="+1 514 555 0101" [(ngModel)]="whatsapp"
              class="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-teal-200" />
            <button type="submit" [disabled]="busy()" class="h-10 rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">{{ 'Save' | t }}</button>
          </form>
        </div>
      }
    </section>
  `,
})
export class NotificationSettingsComponent implements OnInit {
  protected readonly push = inject(PushNotificationService);
  private readonly notify = inject(NotificationService);

  protected readonly settings = signal<NotificationSettings | null>(null);
  protected readonly busy = signal(false);
  /** The switches and WhatsApp number: shown or hidden, remembered on this device. */
  protected readonly showDetails = signal(readShowDetails());
  protected whatsapp = '';

  protected readonly categories: { key: PushCategory; icon: string; label: string; hint: string }[] = [
    { key: 'messages', icon: 'chat', label: 'Messages', hint: 'New chat messages.' },
    { key: 'support', icon: 'support_agent', label: 'Support requests', hint: 'Replies and status changes on your requests.' },
    { key: 'bookings', icon: 'event', label: 'Bookings', hint: 'New, cancelled or moved appointments, and a reminder before yours (staff).' },
    ...(shopOrdersOpen() ? [{ key: 'orders' as const, icon: 'shopping_basket', label: 'Shop orders', hint: 'Each step of your orders, and new orders for your shop (managers).' }] : []),
    { key: 'learning', icon: 'school', label: 'Learning', hint: 'Courses assigned, assignments, feedback, due dates and group invitations.' },
    { key: 'community', icon: 'forum', label: 'RondConnect', hint: 'Comments, replies and mentions.' },
    { key: 'jobs', icon: 'work', label: 'Job alerts', hint: 'New jobs matching your saved alerts, once a day.' },
    { key: 'admin', icon: 'admin_panel_settings', label: 'Zebron administration', hint: 'New support tickets, partner requests and contact messages.' },
  ];

  async ngOnInit(): Promise<void> {
    try {
      const settings = await this.push.settings();
      this.settings.set(settings);
      this.whatsapp = settings.whatsappNumber ? `+${settings.whatsappNumber}` : '';
    } catch {
      // Signed out or offline: the switch above still works once signed in.
    }
  }

  protected async enable(): Promise<void> {
    await this.run(async () => {
      try {
        await this.push.enable();
        this.notify.success('Phone notifications are on for this device.');
      } catch (error) {
        if ((error as Error).message === 'blocked') this.notify.error('Notifications were not allowed.');
        else throw error;
      }
    });
  }

  protected async disable(): Promise<void> {
    await this.run(async () => {
      await this.push.disable();
      this.notify.success('Phone notifications are off for this device.');
    });
  }

  protected async test(): Promise<void> {
    await this.run(async () => {
      await this.push.sendTest();
      this.notify.success('Sent. It should appear in a few seconds.');
    });
  }

  protected async setCategory(category: PushCategory, enabled: boolean): Promise<void> {
    await this.run(async () => {
      const current = this.settings();
      if (!current) return;
      const saved = await this.push.saveSettings({ push: { ...current.push, [category]: enabled } });
      this.settings.set({ ...saved, isPlatformAdmin: current.isPlatformAdmin });
    });
  }

  protected async saveWhatsApp(): Promise<void> {
    await this.run(async () => {
      const saved = await this.push.saveSettings({ whatsappNumber: this.whatsapp.trim() });
      this.settings.set({ ...saved, isPlatformAdmin: this.settings()?.isPlatformAdmin });
      this.whatsapp = saved.whatsappNumber ? `+${saved.whatsappNumber}` : '';
      this.notify.success(saved.whatsappNumber ? 'WhatsApp number saved.' : 'WhatsApp number removed.');
    });
  }

  protected toggleDetails(): void {
    const show = !this.showDetails();
    this.showDetails.set(show);
    try {
      localStorage.setItem(DETAILS_KEY, show ? 'shown' : 'hidden');
    } catch {
      // Private browsing: just not remembered.
    }
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    try {
      await action();
    } catch (error) {
      const message = (error as { code?: string; message?: string }).code?.startsWith('functions/') ? (error as Error).message : 'Something went wrong. Try again.';
      this.notify.error(message);
    } finally {
      this.busy.set(false);
    }
  }
}

const DETAILS_KEY = 'zb-notification-details';

function readShowDetails(): boolean {
  try {
    // Hidden until the person opens them (then remembered on this device).
    return typeof localStorage !== 'undefined' && localStorage.getItem(DETAILS_KEY) === 'shown';
  } catch {
    return false;
  }
}
