import { initializeApp, getApp, getApps } from 'firebase/app';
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

// Cloud Storage is in firebase-storage.ts, loaded with the pages that use it.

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
 *
 * While it is off, its code (app-check.ts, about 23 KB) is not part of what
 * every page downloads. **To turn it on**, set the key and also add, at the
 * top of this file:   import { startAppCheck } from './app-check';
 * and at the end:     startAppCheck(firebaseApp, APP_CHECK_SITE_KEY);
 * (not a dynamic import: the first requests must already carry the token).
 * tests/unit/startup-code.test.ts fails when the key is set without them.
 */
export const APP_CHECK_SITE_KEY = '';
