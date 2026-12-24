import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { NotificationService } from '../../core/services/notification.service';

import { LearnerNotificationService } from './learner-notification.service';
import { NotificationCenterService } from './notification-center.service';
import { ListedNotification, NOTIFICATION_APPS, NotificationSource, NotificationTab, inTab, initials, tabsFor, timeAgo } from './notification-list';
import { NotificationSettingsComponent } from './notification-settings.component';

/**
 * /notifications: everything new for the signed-in person, opened from the
 * header bell. Filters: All, then each application that has something
 * (?tab=). The settings (phone notifications, the summary email) open from the gear, or ⋮ on phones.
 */
@Component({
  selector: 'app-notifications',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, NgTemplateOutlet, RouterLink, MatIconModule, MatMenuModule, TranslatePipe, NotificationSettingsComponent],
  template: `
    <main class="mt-14 min-h-screen bg-canvas">
      <div class="mx-auto max-w-3xl px-4 py-6 max-sm:px-2 max-sm:py-3 sm:px-6">
        <div class="flex items-center gap-2 max-sm:px-1">
          <h1 class="flex min-w-0 flex-1 items-center gap-2 text-2xl font-bold text-navy max-sm:text-xl">
            <mat-icon class="shrink-0 text-brand" aria-hidden="true">notifications</mat-icon>
            {{ 'Notifications' | t }}
          </h1>
          <!-- Larger screens: buttons. Phones: the ⋮ menu. -->
          @if (unread()) {
            <button type="button" (click)="markAllRead()" [disabled]="marking()" class="inline-flex h-9 items-center gap-1 rounded-lg px-3 text-sm font-semibold text-brand hover:bg-brand-soft disabled:opacity-50 max-sm:hidden">
              <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">done_all</mat-icon>
              {{ 'Mark all as read' | t }}
            </button>
          }
          <button type="button" (click)="toggleSettings()" [attr.aria-expanded]="settingsOpen()" [attr.aria-label]="'Notification settings' | t" [title]="'Notification settings' | t" data-testid="notification-settings"
            class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-brand-soft max-sm:hidden">
            <mat-icon aria-hidden="true">settings</mat-icon>
          </button>
          <button type="button" [matMenuTriggerFor]="phoneMenu" [attr.aria-label]="'More' | t" data-testid="notifications-more"
            class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-brand-soft sm:hidden">
            <mat-icon aria-hidden="true">more_vert</mat-icon>
          </button>
          <mat-menu #phoneMenu="matMenu" xPosition="before">
            @if (unread()) {
              <button mat-menu-item type="button" [disabled]="marking()" (click)="markAllRead()">
                <mat-icon aria-hidden="true">done_all</mat-icon>
                <span>{{ 'Mark all as read' | t }}</span>
              </button>
            }
            <button mat-menu-item type="button" (click)="toggleSettings()">
              <mat-icon aria-hidden="true">settings</mat-icon>
              <span>{{ 'Notification settings' | t }}</span>
            </button>
          </mat-menu>
        </div>

        @if (settingsOpen()) {
          <section [attr.aria-label]="'Notification settings' | t">
            <!-- Phone notifications, what to be notified about, WhatsApp number -->
            <app-notification-settings />

            <!-- Email summary switch -->
            <div class="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <mat-icon class="text-slate-500" aria-hidden="true">mail</mat-icon>
              <div class="min-w-0 flex-1">
                <p class="font-semibold text-slate-900">{{ 'Email me a summary' | t }}</p>
                <p class="text-sm text-slate-600">{{ 'Only when there is something new, and at most every few days unless something is due.' | t }}</p>
              </div>
              @if (emails() !== null) {
                <label class="inline-flex cursor-pointer items-center gap-2">
                  <span class="sr-only">{{ 'Email me a summary' | t }}</span>
                  <input type="checkbox" class="peer sr-only" [checked]="emails()" [disabled]="saving()" (change)="setEmails($any($event.target).checked)" />
                  <span class="relative h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-teal-300 peer-disabled:opacity-60 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-always-white after:transition peer-checked:after:translate-x-5" aria-hidden="true"></span>
                  <span class="w-8 text-sm font-medium text-slate-700">{{ (emails() ? 'On' : 'Off') | t }}</span>
                </label>
              }
            </div>
          </section>
        }

        <!-- Tabs -->
        <div role="group" [attr.aria-label]="'Show' | t" class="mt-4 flex gap-1 overflow-x-auto rounded-3xl bg-brand-soft p-1 text-sm font-semibold [scrollbar-width:none] max-sm:mt-2 sm:flex-wrap">
          @for (item of tabs(); track item.key) {
            @let count = center.unreadIn(item.key);
            <button type="button" [attr.aria-pressed]="tab() === item.key" [attr.data-testid]="'notifications-tab-' + item.key" (click)="chooseTab(item.key)"
              class="flex flex-auto shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 transition"
              [class]="tab() === item.key ? 'bg-white text-navy shadow-sm' : 'text-slate-600 hover:text-navy'">
              <span>{{ item.label | t }}</span>
              @if (count) {
                <span class="rounded-full bg-red-600 px-1.5 text-[11px] font-bold leading-[18px] text-white" [attr.aria-label]="'{n} new' | t: { n: count }">{{ count > 99 ? '99+' : count }}</span>
              }
            </button>
          }
        </div>

        @if (center.failed() && (tab() === 'all' || tab() === 'rondconnect')) {
          <p class="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
            {{ 'RondConnect notifications could not be loaded. Reload the page to try again.' | t }}
          </p>
        }

        @if (!center.loaded()) {
          <div class="mt-3 space-y-2" role="status" [attr.aria-label]="'Loading notifications…' | t">
            @for (item of [1, 2, 3]; track item) {
              <div class="h-20 animate-pulse rounded-2xl bg-slate-200/70"></div>
            }
          </div>
        } @else if (!shown().length) {
          <div class="mt-3 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <mat-icon class="!h-10 !w-10 !text-[40px] text-slate-300" aria-hidden="true">notifications_none</mat-icon>
            <p class="mt-2 font-semibold text-slate-900">{{ 'No notifications yet.' | t }}</p>
            <p class="mt-1 text-sm text-slate-500">{{ emptyHint() | t }}</p>
          </div>
        } @else {
          <ul class="mt-3 divide-y divide-brand-line-soft overflow-hidden rounded-2xl border border-brand-line-soft bg-white">
            @for (item of shown(); track item.key) {
              <li class="flex items-start" [class.bg-brand-soft]="!item.read">
                <ng-template #row>
                  <span class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-sm font-semibold text-brand" aria-hidden="true">
                    @if (item.source !== 'rondconnect') {
                      <mat-icon class="!h-5 !w-5 !text-[20px]">{{ item.icon }}</mat-icon>
                    } @else if (item.actorPhotoUrl) {
                      <img loading="lazy" decoding="async" [src]="item.actorPhotoUrl" alt="" class="h-full w-full object-cover" />
                    } @else {
                      {{ initials(item.actorName) }}
                    }
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block break-words text-sm leading-6 text-navy" [class.font-semibold]="!item.read">
                      @if (!item.read) {
                        <span class="sr-only">{{ 'New:' | t }}</span>
                      }
                      {{ item.title }}
                    </span>
                    @if (item.body) {
                      <span class="block break-words text-sm text-ink-soft">{{ item.body }}</span>
                    }
                    <span class="mt-0.5 flex items-center gap-1.5 text-xs text-ink-faint">
                      <mat-icon class="!h-4 !w-4 !text-[16px]" aria-hidden="true">{{ apps[item.source].icon }}</mat-icon>
                      <span data-testid="notification-app">{{ apps[item.source].label | t }}</span>
                      @if (item.createdAt; as date) {
                        @let ago = timeAgo(date);
                        <span aria-hidden="true">·</span>
                        {{ ago ? (ago.text | t: { n: ago.n }) : (date | date: 'MMM d, y') }}
                      }
                    </span>
                  </span>
                  @if (!item.read) {
                    <span class="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-brand" aria-hidden="true"></span>
                  }
                </ng-template>
                @if (item.link; as link) {
                  <a [routerLink]="path(link)" [queryParams]="query(link)" [fragment]="fragment(link)" (click)="markRead(item)"
                    class="flex min-w-0 flex-1 items-start gap-3 px-3 py-3 transition-colors hover:bg-brand-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand sm:px-5">
                    <ng-container [ngTemplateOutlet]="row" />
                  </a>
                } @else {
                  <button type="button" (click)="markRead(item)"
                    class="flex min-w-0 flex-1 items-start gap-3 px-3 py-3 text-left transition-colors hover:bg-brand-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand sm:px-5">
                    <ng-container [ngTemplateOutlet]="row" />
                  </button>
                }
                @if (item.source !== 'rondconnect') {
                  <button type="button" (click)="remove(item)" [attr.aria-label]="'Remove' | t" [title]="'Remove' | t"
                    class="mr-1 mt-2 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700">
                    <mat-icon class="!h-[18px] !w-[18px] !text-[18px]" aria-hidden="true">close</mat-icon>
                  </button>
                }
              </li>
            }
          </ul>
        }
      </div>
    </main>
  `,
})
export class NotificationsComponent implements OnInit {
  protected readonly center = inject(NotificationCenterService);
  private readonly learning = inject(LearnerNotificationService);
  private readonly notify = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly apps = Object.fromEntries(NOTIFICATION_APPS.map((app) => [app.key, app])) as Record<NotificationSource, (typeof NOTIFICATION_APPS)[number]>;
  protected readonly tab = signal<NotificationTab>(
    NOTIFICATION_APPS.find((item) => item.key === this.route.snapshot.queryParamMap.get('tab'))?.key ?? 'all',
  );
  protected readonly tabs = computed(() => tabsFor(this.center.items(), this.tab()));
  protected readonly shown = computed(() => this.center.items().filter((item) => inTab(item, this.tab())));
  protected readonly unread = computed(() => this.center.unreadIn(this.tab()));
  protected readonly emptyHint = computed(() => {
    switch (this.tab()) {
      case 'rondconnect':
        return 'You will see comments, replies, follows and connections here.';
      case 'learning':
        return 'You will see new courses, assignments, feedback and due dates here.';
      case 'all':
        return 'You will see what is new in your Zebron applications here.';
      default:
        return 'You will see what is new in this application here.';
    }
  });

  protected readonly settingsOpen = signal(false);
  protected readonly marking = signal(false);
  protected readonly emails = signal<boolean | null>(null);
  protected readonly saving = signal(false);

  protected readonly initials = initials;

  async ngOnInit(): Promise<void> {
    try {
      this.emails.set(await this.learning.emailsEnabled());
    } catch {
      this.emails.set(true);
    }
  }

  protected timeAgo(date: Date) {
    return timeAgo(date, new Date());
  }

  /** The stored addresses can have ?… and #…, which routerLink takes apart. */
  protected path(link: string): string {
    return link.split(/[?#]/)[0];
  }

  protected query(link: string): Record<string, unknown> {
    return this.router.parseUrl(link).queryParams;
  }

  protected fragment(link: string): string | undefined {
    return this.router.parseUrl(link).fragment ?? undefined;
  }

  protected chooseTab(tab: NotificationTab): void {
    this.tab.set(tab);
    void this.router.navigate([], { relativeTo: this.route, queryParams: { tab: tab === 'all' ? null : tab }, replaceUrl: true });
  }

  protected toggleSettings(): void {
    this.settingsOpen.update((open) => !open);
  }

  protected markRead(item: ListedNotification): void {
    void this.center.markRead(item).catch(() => undefined);
  }

  protected async markAllRead(): Promise<void> {
    this.marking.set(true);
    try {
      await this.center.markAllRead(this.tab());
    } catch {
      this.notify.error('Could not update. Try again.');
    } finally {
      this.marking.set(false);
    }
  }

  protected async remove(item: ListedNotification): Promise<void> {
    try {
      await this.center.remove(item);
    } catch {
      this.notify.error('Could not remove it. Try again.');
    }
  }

  protected async setEmails(enabled: boolean): Promise<void> {
    this.saving.set(true);
    try {
      await this.learning.setEmailsEnabled(enabled);
      this.emails.set(enabled);
      this.notify.success(enabled ? 'Summary emails are on.' : 'Summary emails are off.');
    } catch {
      this.notify.error('Could not save. Try again.');
    } finally {
      this.saving.set(false);
    }
  }
}
