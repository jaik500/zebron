import type { FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';

/**
 * Starts App Check in the browser only. Server-side rendering has no
 * document or window (that crash is why App Check was removed before).
 *
 * On localhost a debug token is used: its value is printed in the
 * browser console the first time; add it in Firebase console →
 * App Check → Apps → Manage debug tokens.
 */
export function startAppCheck(app: FirebaseApp, siteKey: string): void {
  if (!siteKey || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  try {
    if (['localhost', '127.0.0.1'].includes(window.location.hostname)) {
      (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }

    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (error) {
    // Already started (hot reload) or blocked by the browser.
    console.info('[App Check] Not started.', error);
  }
}
