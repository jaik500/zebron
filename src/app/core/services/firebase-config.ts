import { initializeApp, getApp, getApps } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getAuth } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';
import { getStorage } from 'firebase/storage';


const firebaseConfig = {
  apiKey: 'AIzaSyAA7WmoDxeoIjNegg1ADl3di7YR45GPk-U',
  authDomain: 'zebron-2b49f.firebaseapp.com',
  projectId: 'zebron-2b49f',
  storageBucket: 'zebron-2b49f.firebasestorage.app',
  messagingSenderId: '427124681171',
  appId: '1:427124681171:web:d05865aff76fee589a2726',
  measurementId: 'G-PWD4V2RJCY',
};

// Reuse the existing app on hot reload / SSR re-evaluation
// to avoid "Firebase App named '[DEFAULT]' already exists".
export const firebaseApp = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

export const firebaseAuth = getAuth(firebaseApp);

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
