/**
 * The demo space in the browser (ZEB-PLT-ARC-011). Same id rule as
 * functions/src/demo/demo-core.ts: the demo of org_x is demo_org_x.
 */
import { httpsCallable } from 'firebase/functions';

import { firebaseFunctions } from '../services/firebase-config';

import { DEMO_PREFIX, isDemoOrganization } from './demo-page';

export { isDemoOrganization } from './demo-page';

/** The real organization of a demo; '' when it is not one. */
export const realOrganizationId = (id: string | null | undefined): string => (id && isDemoOrganization(id) ? id.slice(DEMO_PREFIX.length) : '');

/** What demoSpaceAction answers to an administrator. */
export interface DemoStatus {
  available: boolean;
  demoId: string;
  status: 'none' | 'filling' | 'on' | 'off' | 'deleting';
  filledAt: string | null;
  allowStaff: boolean;
  deleteAfter: string | null;
  unusedDays: number;
  keepDays: number;
}

export async function demoAction<T = DemoStatus>(data: Record<string, unknown>): Promise<T> {
  // Filling takes a while.
  return (await httpsCallable<Record<string, unknown>, T>(firebaseFunctions, 'demoSpaceAction', { timeout: 300_000 })(data)).data;
}
