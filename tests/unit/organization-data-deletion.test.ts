import { describe, expect, it } from 'vitest';

import {
  DELETION_WAIT_DAYS,
  confirmsOrganizationName,
  deleteAfterFrom,
  deletionBlocksApplication,
  deletionDue,
  posCollectionsToDelete,
} from '../../functions/src/organization-data-deletion-policy';
import { isPosTenantActive } from '../../functions/src/pos-tenant-policy';

const DAY = 24 * 60 * 60 * 1000;

describe('organization data deletion', () => {
  it('keeps the application off from the request until the data is gone', () => {
    expect(deletionBlocksApplication({ status: 'scheduled' })).toBe(true);
    expect(deletionBlocksApplication({ status: 'running' })).toBe(true);
    expect(deletionBlocksApplication({ status: 'failed' })).toBe(true);
    expect(deletionBlocksApplication({ status: 'cancelled' })).toBe(false);
    expect(deletionBlocksApplication({ status: 'deleted' })).toBe(false);
    expect(deletionBlocksApplication(undefined)).toBe(false);
  });

  it('switches the POS off while a deletion is pending', () => {
    const organization = { status: 'active' };
    const entitlement = { status: 'active' };
    expect(isPosTenantActive(organization, entitlement)).toBe(true);
    expect(isPosTenantActive(organization, entitlement, { status: 'scheduled' })).toBe(false);
    expect(isPosTenantActive(organization, entitlement, { status: 'cancelled' })).toBe(true);
  });

  it('deletes only after the waiting period, and retries failures', () => {
    const now = Date.UTC(2026, 11, 6);
    expect(DELETION_WAIT_DAYS).toBe(30);
    expect(deleteAfterFrom(now)).toBe(now + 30 * DAY);
    expect(deletionDue({ status: 'scheduled', deleteAfterMs: now + DAY }, now)).toBe(false);
    expect(deletionDue({ status: 'scheduled', deleteAfterMs: now }, now)).toBe(true);
    expect(deletionDue({ status: 'failed', deleteAfterMs: now - DAY }, now)).toBe(true);
    expect(deletionDue({ status: 'cancelled', deleteAfterMs: now - DAY }, now)).toBe(false);
    expect(deletionDue({ status: 'deleted', deleteAfterMs: now - DAY }, now)).toBe(false);
    expect(deletionDue({ status: 'scheduled' }, now)).toBe(false);
  });

  it('keeps the stock that Assets & Inventory shares with the till', () => {
    const deleted = posCollectionsToDelete();
    expect(deleted).not.toContain('products');
    expect(deleted).not.toContain('stockMovements');
    expect(deleted).toEqual(['sales', 'registers', 'tillDevices', 'tillEvents', 'dayCloses', 'refunds', 'settings', 'salesFigures', 'salesMonths', 'salesDays', 'online', 'shopOrders']);
  });

  it('needs the organization name typed to confirm', () => {
    expect(confirmsOrganizationName('  douala   SUPERMARKET ', 'Douala Supermarket')).toBe(true);
    expect(confirmsOrganizationName('Boulangerie Étoile', 'boulangerie étoile')).toBe(true);
    expect(confirmsOrganizationName('Douala', 'Douala Supermarket')).toBe(false);
    expect(confirmsOrganizationName('', '')).toBe(false);
    expect(confirmsOrganizationName(undefined, 'Douala Supermarket')).toBe(false);
  });
});
