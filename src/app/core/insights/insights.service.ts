import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';
import {
  INSIGHTS_ENDPOINT,
  INSIGHTS_MAX_VIEWS,
  InsightsBeacon,
  InsightsDevice,
  InsightsView,
  InsightsChannel,
  applicationOf,
  channelOf,
  landingOf,
  freshness,
  isRobotUserAgent,
  itemOf,
  utcDay,
} from './insights';

/** localStorage: the day of this device's last visit and last signed-in visit. Never sent. */
const LAST_VISIT_KEY = 'zebron.lastVisit';
const LAST_MEMBER_KEY = 'zebron.lastMemberVisit';
/** sessionStorage: this visit was already counted. */
const VISIT_KEY = 'zebron.visitCounted';

/** Send pending page views at least this often while the page stays open. */
const SEND_EVERY_MS = 5 * 60 * 1000;

/**
 * Anonymous visit counts for the Management dashboard (/admin/insights).
 * Counts every visit (no sampling) but sends at most one small beacon each
 * time the page is hidden, or every 5 minutes: whether this is a new visit,
 * where it came from (a channel name such as Search engines or WhatsApp, from
 * the referrer's domain or utm_source; never the address), the landing page
 * group, the device type and the pages opened (application, and the job, course,
 * resource, blog post, Market item or company shown). No account, no
 * identifier, no cookie: the browser keeps only the date of its last visit.
 * Nothing is sent for robots or when Do Not Track / Global Privacy Control
 * is on.
 */
@Injectable({ providedIn: 'root' })
export class InsightsService {
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  private started = false;
  private views: InsightsView[] = [];
  private visitFlags: string | null = null;
  private lastPath = '';
  private channel: InsightsChannel | null = null;
  private landing: string | null = null;

  start(): void {
    if (!this.browser || this.started) return;
    this.started = true;
    const win = this.document.defaultView;
    if (!win || typeof navigator.sendBeacon !== 'function' || !this.allowed(win)) return;

    this.visitFlags = this.newVisitFlags(win);
    if (this.visitFlags !== null) {
      // Only the channel name and the page group are kept, never the addresses.
      this.channel = channelOf(this.document.referrer ?? '', win.location.search, win.location.hostname);
      this.landing = landingOf(win.location.pathname);
    }
    if (this.router.navigated) this.view(this.router.url);
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) this.view(event.urlAfterRedirects);
    });
    this.document.addEventListener('visibilitychange', () => {
      if (this.document.visibilityState === 'hidden') this.send();
    });
    win.addEventListener('pagehide', () => this.send());
    win.setInterval(() => this.send(), SEND_EVERY_MS);
  }

  /** No robots, automated browsers, Do Not Track or Global Privacy Control. */
  private allowed(win: Window): boolean {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean; msDoNotTrack?: string };
    if (nav.webdriver || isRobotUserAgent(nav.userAgent)) return false;
    const dnt = nav.doNotTrack ?? (win as Window & { doNotTrack?: string }).doNotTrack ?? nav.msDoNotTrack;
    return dnt !== '1' && dnt !== 'yes' && nav.globalPrivacyControl !== true;
  }

  private storage(win: Window, kind: 'localStorage' | 'sessionStorage'): Storage | null {
    try {
      return win[kind];
    } catch {
      return null;
    }
  }

  /** Letters for a new visit (see InsightsBeacon), or null when this visit was already counted. */
  private newVisitFlags(win: Window): string | null {
    const session = this.storage(win, 'sessionStorage');
    const local = this.storage(win, 'localStorage');
    try {
      if (session?.getItem(VISIT_KEY)) return null;
      session?.setItem(VISIT_KEY, '1');
      const today = utcDay();
      const previous = local?.getItem(LAST_VISIT_KEY) ?? null;
      local?.setItem(LAST_VISIT_KEY, today);
      return (previous ? '' : 'n') + freshness(previous, today);
    } catch {
      return null;
    }
  }

  private view(url: string): void {
    const path = url.split(/[?#]/)[0] ?? '/';
    if (path === this.lastPath) return;
    this.lastPath = path;
    if (this.views.length >= INSIGHTS_MAX_VIEWS) return;
    const view: InsightsView = { a: applicationOf(path) };
    const item = itemOf(path);
    if (item) {
      view.k = item.kind;
      view.id = item.id;
    }
    this.views.push(view);
  }

  /** d/w/m/q for a signed-in visit, once a day per device. */
  private memberFlags(): string {
    const win = this.document.defaultView;
    const local = win ? this.storage(win, 'localStorage') : null;
    if (!local || !this.auth.firebaseUser()) return '';
    try {
      const today = utcDay();
      const previous = local.getItem(LAST_MEMBER_KEY);
      if (previous === today) return '';
      local.setItem(LAST_MEMBER_KEY, today);
      return freshness(previous, today);
    } catch {
      return '';
    }
  }

  private device(): InsightsDevice {
    const win = this.document.defaultView;
    const coarse = !!win?.matchMedia?.('(pointer: coarse)').matches;
    const short = Math.min(win?.screen?.width ?? 1024, win?.screen?.height ?? 768);
    return coarse ? (short < 600 ? 'phone' : 'tablet') : short < 500 ? 'phone' : 'computer';
  }

  private send(): void {
    const members = this.memberFlags();
    if (!this.views.length && this.visitFlags === null && !members) return;
    const beacon: InsightsBeacon = { dv: this.device(), p: this.views };
    if (this.visitFlags !== null) {
      beacon.v = this.visitFlags;
      if (this.document.documentElement.classList.contains('zb-installed')) beacon.i = true;
      if (this.channel) beacon.ch = this.channel;
      if (this.landing) beacon.e = this.landing;
    }
    if (members) beacon.s = members;
    this.views = [];
    this.visitFlags = null;
    try {
      navigator.sendBeacon(INSIGHTS_ENDPOINT, new Blob([JSON.stringify(beacon)], { type: 'application/json' }));
    } catch {
      // Counting must never disturb the visit.
    }
  }
}
