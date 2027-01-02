/**
 * The demo space in the browser (ZEB-PLT-ARC-011). Same id rule as
 * functions/src/demo/demo-core.ts: the demo of org_x is demo_org_x.
 */
import { httpsCallable } from 'firebase/functions';

import { EDUCORE_NAME } from '../config/educore-name';
import { firebaseFunctions } from '../services/firebase-config';

import { DEMO_PREFIX, isDemoOrganization } from './demo-page';

export { isDemoOrganization } from './demo-page';

/** The real organization of a demo; '' when it is not one. */
export const realOrganizationId = (id: string | null | undefined): string => (id && isDemoOrganization(id) ? id.slice(DEMO_PREFIX.length) : '');

/** The applications with examples: their name, and their first page inside an organization (`path`) or elsewhere (`address`). */
export const DEMO_APPLICATIONS: Readonly<Record<string, { name: string; path?: string; address?: (demoId: string) => string }>> = {
  'assets-inventory': { name: 'Assets & Inventory', path: 'inventory' },
  // Opens at an address of its own (pos-address.ts), from the demo's dashboard.
  pos: { name: 'Zebron POS' },
  employees: { name: 'Employees', address: (demoId) => `/companies/${demoId}/employees` },
  work: { name: 'My work', path: 'work' },
  educore: { name: EDUCORE_NAME, path: 'educore' },
};

/** What demoSpaceAction answers to an administrator. */
export interface DemoStatus {
  available: boolean;
  /** The applications the platform offers examples for now. */
  applications: string[];
  /** The applications with examples in this demo; before it is on, those it will have. */
  included?: string[];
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
