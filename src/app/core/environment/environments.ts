import type { FirebaseOptions } from 'firebase/app';

import { ACTIVE_ENVIRONMENT } from './active-environment';

/**
 * Zebron's environments. Each is its own Firebase project: its own
 * accounts, databases, files, functions, secrets and website.
 *
 *   production  zebron-2b49f     zebron.org, real organizations and money
 *   staging     zebron-staging   test releases with fictional data
 *
 * Which one a build uses is set by ZEBRON_ENV at build time
 * (scripts/set-environment.mjs writes active-environment.ts). Day-to-day
 * development runs on a developer's computer; see docs/ENVIRONMENTS.md.
 */
export type ZebronEnvironmentName = 'production' | 'staging';

export interface ZebronEnvironment {
  name: ZebronEnvironmentName;
  /** Shown in the staging banner; empty for production. */
  label: string;
  firebase: FirebaseOptions;
}

export const ZEBRON_ENVIRONMENTS: Record<ZebronEnvironmentName, ZebronEnvironment> = {
  production: {
    name: 'production',
    label: '',
    firebase: {
      apiKey: 'AIzaSyAA7WmoDxeoIjNegg1ADl3di7YR45GPk-U',
      authDomain: 'zebron-2b49f.firebaseapp.com',
      projectId: 'zebron-2b49f',
      storageBucket: 'zebron-2b49f.firebasestorage.app',
      messagingSenderId: '427124681171',
      appId: '1:427124681171:web:d05865aff76fee589a2726',
      measurementId: 'G-PWD4V2RJCY',
    },
  },
  staging: {
    name: 'staging',
    label: 'Staging: test data only',
    firebase: {
      apiKey: 'AIzaSyBxthh7P8MGXMYMeLZ0fO3_gzey4ICzXOI',
      authDomain: 'zebron-staging.firebaseapp.com',
      projectId: 'zebron-staging',
      storageBucket: 'zebron-staging.firebasestorage.app',
      messagingSenderId: '788438722291',
      appId: '1:788438722291:web:912fb6755d04ebc457f986',
    },
  },
};

/** The environment this build runs in. */
export const ZEBRON_ENVIRONMENT: ZebronEnvironment = ZEBRON_ENVIRONMENTS[ACTIVE_ENVIRONMENT];

export const isProductionEnvironment = (): boolean => ZEBRON_ENVIRONMENT.name === 'production';
