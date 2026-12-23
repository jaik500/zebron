import { initializeApp, getApp, getApps } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  indexedDBLocalPersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';
import { getStorage } from 'firebase/storage';

import { ZEBRON_ENVIRONMENT } from '../environment/environments';


// The Firebase project of this build's environment (production or staging).
const firebaseConfig = ZEBRON_ENVIRONMENT.firebase;

// Reuse the existing app on hot reload / SSR re-evaluation
// to avoid "Firebase App named '[DEFAULT]' already exists".
export const firebaseApp = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

/**
 * In the browser: the same saved sign-in as getAuth() (IndexedDB, then
 * localStorage, then sessionStorage), but **without** the popup and redirect
 * resolver. getAuth() adds it, and it loads Firebase's sign-in frame
 * (firebaseapp.com/__/auth/iframe.js, about 94 KB) on every page. Zebron signs
 * in with email and password only. A popup or redirect sign-in added later
 * must pass browserPopupRedirectResolver to that call (ZEB-RCN-STR-001 phase 2).
 */
function createAuth(): Auth {
  if (typeof window === 'undefined') return getAuth(firebaseApp);
  try {
    return initializeAuth(firebaseApp, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence],
    });
  } catch {
    // Already initialized (hot reload).
    return getAuth(firebaseApp);
  }
}

export const firebaseAuth = createAuth();

// ------------------------------------------------------------------
// OFFLINE DATA (Firestore cache on the device)
// ------------------------------------------------------------------

/**
 * localStorage key: "delete the device's Firestore cache at the next start".
 * Set at sign-out (and when another account signs in), so one person's
 * data never stays on a shared computer. Also deletes posts waiting to be
 * sent (OFFLINE_OUTBOX_DATABASE).
 */
export const OFFLINE_DATA_CLEAR_FLAG = 'zb-clear-offline-data';

/** IndexedDB database the Firestore SDK uses for the default database. */
const FIRESTORE_CACHE_DATABASE = `firestore/[DEFAULT]/${firebaseConfig.projectId}/main`;

/** IndexedDB database for Community posts with photos waiting to be sent (CommunityOutboxService). */
export const OFFLINE_OUTBOX_DATABASE = 'zebron-outbox';

/** Stock counts kept on a phone (features/inventory/stock/count-storage.ts), and what the application needs to open offline. */
export const OFFLINE_COUNTS_DATABASE = 'zebron-inventory-counts';
export const OFFLINE_INVENTORY_KEY = 'zb-inventory-open';

function hasIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof indexedDB !== 'undefined';
}

/**
 * Deletes the cache when the flag is set. The delete request is queued before
 * Firestore opens the database (IndexedDB runs them in order), so Firestore
 * starts with an empty cache.
 */
function clearOfflineDataIfAsked(): void {
  if (!hasIndexedDb()) return;
  try {
    if (!localStorage.getItem(OFFLINE_DATA_CLEAR_FLAG)) return;
    localStorage.removeItem(OFFLINE_DATA_CLEAR_FLAG);
    indexedDB.deleteDatabase(FIRESTORE_CACHE_DATABASE);
    indexedDB.deleteDatabase(OFFLINE_OUTBOX_DATABASE);
    indexedDB.deleteDatabase(OFFLINE_COUNTS_DATABASE);
    localStorage.removeItem(OFFLINE_INVENTORY_KEY);
    Object.keys(localStorage).filter((key) => key.startsWith('zb-stock-move ')).forEach((key) => localStorage.removeItem(key));
  } catch {
    // Storage blocked (private mode): there is no lasting cache to clear.
  }
}

/** Asks for the device's Firestore cache to be deleted at the next start. */
export function markOfflineDataForClearing(): void {
  try {
    localStorage.setItem(OFFLINE_DATA_CLEAR_FLAG, '1');
  } catch {
    // Storage blocked: nothing was kept.
  }
}

/**
 * In the browser, Firestore keeps the documents it has read in IndexedDB
 * (shared by all tabs), so pages show the last data at once and work
 * without a connection; writes made offline are sent when it returns.
 * On the server (SSR) it keeps the default memory cache.
 */
function createFirestore(): Firestore {
  if (!hasIndexedDb()) return getFirestore(firebaseApp);
  clearOfflineDataIfAsked();
  try {
    return initializeFirestore(firebaseApp, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch {
    // Already started (hot reload): reuse it.
    return getFirestore(firebaseApp);
  }
}

export const firestore = createFirestore();

export const firebaseFunctions = getFunctions(firebaseApp, 'us-central1');

export const firebaseStorage = getStorage(firebaseApp);

// ------------------------------------------------------------------
// PHONE NOTIFICATIONS (web push)
// ------------------------------------------------------------------

/**
 * Public Web Push key (VAPID) for Firebase Cloud Messaging: Firebase console
 * → Project settings → Cloud Messaging → Web Push certificates → Generate
 * key pair, then paste the "Key pair" value here. It is public (safe in the
 * app). Empty: phone notifications stay off. Used by
 * features/notifications/push-notification.service.ts.
 */
export const PUSH_VAPID_KEY = 'BINVdH0XFS-TTynaMVcQvrQCOJkFClyacwvHSX5NOKUcNP1Bw2ztnRuvtuN6InHq3NhfFMEI28hsoaPIY1aGNOA';

// ------------------------------------------------------------------
// APP CHECK
// ------------------------------------------------------------------

/**
 * reCAPTCHA Enterprise site key for App Check.
 *
 * Leave empty to keep App Check off. When set, every request from the
 * website to Firestore, Cloud Functions and Storage carries a token
 * proving it came from the real Zebron site. Turning on enforcement in
 * the Firebase console then blocks scripts and bots that call the
 * backend directly. See docs/SCALING-AND-SECURITY-RUNBOOK.md.
 */
export const APP_CHECK_SITE_KEY = '';

/**
 * Starts App Check in the browser only. Server-side rendering has no
 * document or window (that crash is why App Check was removed before).
 *
 * On localhost a debug token is used: its value is printed in the
 * browser console the first time; add it in Firebase console →
 * App Check → Apps → Manage debug tokens.
 */
function startAppCheck(): void {
  if (!APP_CHECK_SITE_KEY || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  try {
    if (['localhost', '127.0.0.1'].includes(window.location.hostname)) {
      (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }

    initializeAppCheck(firebaseApp, {
      provider: new ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (error) {
    // Already started (hot reload) or blocked by the browser.
    console.info('[App Check] Not started.', error);
  }
}

startAppCheck();
