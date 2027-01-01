import { getStorage } from 'firebase/storage';

import { firebaseApp } from './firebase-config';

// For pages that upload only now and then: await import('.../firebase-storage') brings these too.
export { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';

/**
 * Cloud Storage (uploads and files). In a file of its own so that Firebase's
 * storage code (about 40 KB) is downloaded with the pages that use it, not at
 * every start: never import this file, or 'firebase/storage', from code every
 * page loads (app.ts, the top bar, core services). Checked by
 * tests/unit/startup-code.test.ts.
 */
export const firebaseStorage = getStorage(firebaseApp);
