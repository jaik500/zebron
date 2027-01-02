import { effect, inject, Injectable, isDevMode, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { httpsCallable } from 'firebase/functions';

import { AuthService } from '../../core/services/auth.service';
import { firebaseApp, firebaseFunctions, PUSH_VAPID_KEY } from '../../core/services/firebase-config';

/**
 * Phone notifications (web push, Firebase Cloud Messaging) for this browser
 * or installed app. The Angular service worker (ngsw-worker.js) shows them;
 * the server (functions/src/push-notifications.ts) sends them.
 *
 * - enable(): asks permission, gets this device's token, registers it.
 * - disable(): forgets this device.
 * - While signed in with permission granted, the token is registered again
 *   at start-up (tokens change; the server keeps the newest per device).
 *
 * iPhone and iPad: only in the installed app (Share → Add to Home Screen).
 */

export type PushState =
  | 'checking'
  /** No push in this browser (or the Safari tab on iPhone: install first). */
  | 'unsupported'
  /** The service worker is off (development build) or the Web Push key isn't set. */
  | 'unavailable'
  | 'blocked'
  | 'off'
  | 'on';

export type PushCategory = 'messages' | 'support' | 'bookings' | 'learning' | 'community' | 'jobs' | 'orders' | 'admin';

export interface NotificationSettings {
  push: Record<PushCategory, boolean>;
  whatsappNumber: string;
  devices?: number;
  /** Shows the "Zebron administration" switch. */
  isPlatformAdmin?: boolean;
}

const TOKEN_KEY = 'zb-push-token';

@Injectable({ providedIn: 'root' })
export class PushNotificationService {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly auth = inject(AuthService);

  readonly state = signal<PushState>('checking');
  /** iPhone or iPad in a Safari tab: push needs the installed app. */
  readonly needsInstall = signal(false);

  constructor() {
    if (!this.browser) return;
    void this.check();
    // The app's service worker starts late (registerWhenStable, up to 30 s): check again once it runs.
    if ('serviceWorker' in navigator) void navigator.serviceWorker.ready.then(() => this.check());
    // Signed in again (or still): keep this device's token current on the server.
    effect(() => {
      const uid = this.auth.firebaseUser()?.uid;
      if (uid && this.storedToken() && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        void this.register(false).catch(() => undefined);
      }
    });
  }

  async enable(): Promise<void> {
    if (!(await this.supported()) || !PUSH_VAPID_KEY) throw new Error('unsupported');
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      this.state.set(permission === 'denied' ? 'blocked' : 'off');
      throw new Error('blocked');
    }
    await this.register(true);
    this.state.set('on');
  }

  async disable(): Promise<void> {
    const token = this.storedToken();
    try {
      const { deleteToken, getMessaging } = await import('firebase/messaging');
      await deleteToken(getMessaging(firebaseApp)).catch(() => undefined);
      if (token) await this.call('unregisterPushDevice', { token });
    } finally {
      this.store('');
      await this.check();
    }
  }

  sendTest(): Promise<{ sent: number }> {
    return this.call('sendTestPush', {});
  }

  settings(): Promise<NotificationSettings> {
    return this.call('getNotificationSettings', {});
  }

  saveSettings(changes: Partial<NotificationSettings>): Promise<NotificationSettings> {
    return this.call('saveNotificationSettings', changes);
  }

  private async check(): Promise<void> {
    if (!this.browser) return;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches;
    this.needsInstall.set(ios && !standalone);
    if (!(await this.supported())) {
      this.state.set('unsupported');
    } else if (!PUSH_VAPID_KEY || isDevMode()) {
      // No key, or ng serve (the service worker only runs in production builds).
      this.state.set('unavailable');
    } else if (Notification.permission === 'denied') {
      this.state.set('blocked');
    } else {
      this.state.set(Notification.permission === 'granted' && this.storedToken() ? 'on' : 'off');
    }
  }

  /** This browser can receive web push. */
  private async supported(): Promise<boolean> {
    if (!this.browser || typeof Notification === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) return false;
    try {
      const { isSupported } = await import('firebase/messaging');
      return await isSupported();
    } catch {
      return false;
    }
  }

  /**
   * The app's service worker (it shows the notifications). Angular registers
   * it once the app is stable, which can take up to 30 seconds; this
   * registers the same worker now if it isn't there yet.
   */
  private async registration(waitMs: number): Promise<ServiceWorkerRegistration | null> {
    if (!('serviceWorker' in navigator) || isDevMode()) return null;
    const current = await navigator.serviceWorker.getRegistration();
    if (current?.active) return current;
    if (!current) await navigator.serviceWorker.register('ngsw-worker.js').catch(() => undefined);
    return Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), waitMs)),
    ]);
  }

  private async register(fresh: boolean): Promise<void> {
    const serviceWorkerRegistration = await this.registration(fresh ? 20000 : 5000);
    if (!serviceWorkerRegistration) throw new Error('unavailable');
    const { getMessaging, getToken } = await import('firebase/messaging');
    const token = await getToken(getMessaging(firebaseApp), { vapidKey: PUSH_VAPID_KEY, serviceWorkerRegistration });
    if (!token) throw new Error('unavailable');
    if (fresh || token !== this.storedToken()) {
      await this.call('registerPushDevice', { token, platform: this.platform() });
    }
    this.store(token);
  }

  private platform(): string {
    const agent = navigator.userAgent;
    const device = /iPhone|iPad/.test(agent) ? 'iPhone/iPad' : /Android/.test(agent) ? 'Android' : /Windows/.test(agent) ? 'Windows' : /Mac/.test(agent) ? 'Mac' : 'Other';
    const installed = matchMedia('(display-mode: standalone)').matches ? 'app' : 'browser';
    return `${device} · ${installed}`;
  }

  private storedToken(): string {
    try {
      return localStorage.getItem(TOKEN_KEY) ?? '';
    } catch {
      return '';
    }
  }

  private store(token: string): void {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Private browsing: the token is just registered again next time.
    }
  }

  private async call<T>(name: string, input: unknown): Promise<T> {
    return (await httpsCallable<unknown, T>(firebaseFunctions, name)(input)).data;
  }
}
