import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, PLATFORM_ID, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';

import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';
import { LearnerNotificationService } from '../../notifications/learner-notification.service';
import { timeOf } from '../booking/booking-time';
import { clearanceAbove, hiddenOn, minutesLeft, nextChange, nextReminder } from './appointment-reminder';

/**
 * Staff: a small notice at the bottom left about 15 minutes before their
 * appointment. It reads the list the bell already listens to (written by
 * remindStaffOfAppointments), so it costs no reads of its own; closing it
 * marks the update as read, on every device.
 *
 * It leaves the right side to Ask for help and Back to top, stays above the
 * phone's bottom bar (--zb-app-nav-offset), and moves above a Save or Send
 * bar fixed at the bottom of the page.
 */
@Component({
  selector: 'app-appointment-reminder',
  imports: [MatIconModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Always in the page, so that screen readers announce the text when it arrives; once, not every minute. -->
    <p class="sr-only" role="status">{{ spoken() }}</p>
    @if (shown(); as item) {
      <aside #notice
        class="fixed left-3 z-40 flex max-w-[calc(100vw-7.5rem)] items-center gap-1 rounded-2xl border border-amber-300 bg-white py-1 pl-3 pr-1 text-navy shadow-lg sm:left-5 sm:max-w-xs"
        [style.bottom]="'calc(' + (40 + clearance()) + 'px + var(--zb-app-nav-offset, 0px))'"
        [attr.aria-label]="'Appointment reminder' | t"
        data-testid="appointment-reminder"
        (keydown.escape)="close()">
        <button type="button" class="min-w-0 flex-1 rounded-lg py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" (click)="openPage()">
          <span class="block text-sm font-bold leading-tight">
            {{ (left() ? 'In {n} min' : 'Now') | t: { n: left() } }} · {{ time() }}
          </span>
          <span class="block truncate text-xs text-slate-600" translate="no">{{ item.body }}</span>
        </button>
        <button type="button" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          [attr.aria-label]="'Close the reminder' | t" [title]="'Close' | t" (click)="close()" data-testid="appointment-reminder-close">
          <mat-icon class="!h-5 !w-5 !text-[20px]" aria-hidden="true">close</mat-icon>
        </button>
      </aside>
    }
  `,
})
export class AppointmentReminderComponent {
  /** The open page's address. */
  readonly url = input('');

  private readonly updates = inject(LearnerNotificationService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly notice = viewChild<ElementRef<HTMLElement>>('notice');

  private readonly now = signal(Date.now());
  protected readonly clearance = signal(0);
  protected readonly shown = computed(() => (hiddenOn(this.url()) ? null : nextReminder(this.updates.items(), this.now())));
  protected readonly left = computed(() => minutesLeft(this.shown()?.startsAt ?? 0, this.now()));
  protected readonly time = computed(() => {
    const item = this.shown();
    return item ? timeOf(item.startsAt, item.timeZone || 'UTC', this.i18n.language()) : '';
  });
  protected readonly spoken = computed(() => {
    const item = this.shown();
    return item ? this.i18n.t('Appointment at {time}: {who}', { time: this.time(), who: item.body }) : '';
  });

  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    if (!this.browser) return;
    // One timer, only while an appointment is near: at each whole minute.
    effect(() => {
      this.updates.items();
      this.url();
      untracked(() => this.tick());
    });
    // The notice came, or the page changed: find its place, and again once the page has its data.
    effect((onCleanup) => {
      this.url();
      if (!this.notice()) return;
      const frame = requestAnimationFrame(() => this.place());
      const later = setTimeout(() => this.place(), 1500);
      onCleanup(() => {
        cancelAnimationFrame(frame);
        clearTimeout(later);
      });
    });
    const again = (): void => this.tick();
    // A sleeping phone or tab stops timers: correct the minutes on return.
    document.addEventListener('visibilitychange', again);
    window.addEventListener('resize', again);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', again);
      window.removeEventListener('resize', again);
      if (this.timer) clearTimeout(this.timer);
    });
  }

  private tick(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.now.set(Date.now());
    const item = this.shown();
    if (!item) return;
    this.place();
    this.timer = setTimeout(() => this.tick(), nextChange(item.startsAt, Date.now()));
  }

  /** Looks for a bar fixed at the bottom of the page, at the left where the notice sits. */
  private place(): void {
    const own = this.notice()?.nativeElement;
    if (!own) return;
    const nav = document.querySelector<HTMLElement>('.zb-app-nav:not(.zb-app-nav--hidden)');
    const bottom = window.innerHeight - (nav?.offsetHeight ?? 0);
    const tops: number[] = [];
    for (const x of [24, Math.min(200, window.innerWidth / 2)]) {
      for (const found of document.elementsFromPoint(x, bottom - 6)) {
        // Menus and dialogs over the page are not a bar: they close again, and are above the notice.
        if (own.contains(found) || nav?.contains(found) || found.closest('.cdk-overlay-container')) continue;
        for (let element: Element | null = found; element && element !== document.body; element = element.parentElement) {
          if (!['fixed', 'sticky'].includes(getComputedStyle(element).position)) continue;
          const { top } = element.getBoundingClientRect();
          // From the very top: the dark background of a window, not a bar.
          if (top > 0) tops.push(top);
        }
      }
    }
    this.clearance.set(clearanceAbove(tops.length ? Math.min(...tops) : null, bottom));
  }

  protected close(): void {
    const item = this.shown();
    if (item) void this.updates.markRead(item).catch(() => undefined);
  }

  protected openPage(): void {
    const item = this.shown();
    if (!item) return;
    this.close();
    void this.router.navigateByUrl(item.link);
  }
}
