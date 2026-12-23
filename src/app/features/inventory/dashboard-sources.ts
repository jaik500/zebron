import { Injectable, inject } from '@angular/core';
import { doc, getDoc, getFirestore } from 'firebase/firestore';

import { firebaseApp } from '../../core/services/firebase-config';
import { DashboardContext, DataSourceDefinition, NumberData } from '../../shared/dashboards/data-source.registry';
import { REMINDER_LABELS, DueLine, dueLink } from './care/care-model';
import { STATUS_LABELS } from './inventory-model';

/**
 * Assets & Inventory on dashboards (ZEB-INV-ARC-001, section 4). Every
 * figure comes from one small document the morning job writes
 * (tenants/{org}/daily/figures), so ten widgets cost two reads. For
 * managers, administrators and owners, as in the application.
 */
interface Figures {
  day: string;
  currency: string;
  stockValue: number;
  low: number;
  expiring: number;
  orders: number;
  requests: number;
  down: number;
  attention: number;
  equipment: Record<string, number>;
  at: Date | null;
}

const APP = 'assets-inventory';
const PENDING = 'Figures appear after tomorrow morning’s update.';
const KEEP_MS = 5 * 60_000;

@Injectable({ providedIn: 'root' })
export class InventoryFigures {
  private readonly kept = new Map<string, { at: number; data: Promise<Record<string, unknown> | null> }>();

  read(organizationId: string, name: 'figures' | 'reminders', fresh = false): Promise<Record<string, unknown> | null> {
    const key = `${organizationId}/${name}`;
    const before = this.kept.get(key);
    if (before && Date.now() - before.at < (fresh ? 5000 : KEEP_MS)) return before.data;
    const data = this.load(organizationId, name);
    this.kept.set(key, { at: Date.now(), data });
    data.catch(() => this.kept.delete(key));
    return data;
  }

  private async load(organizationId: string, name: string): Promise<Record<string, unknown> | null> {
    const shared = getFirestore(firebaseApp, 'zebron-pos');
    const tenant = await getDoc(doc(shared, 'tenants', organizationId));
    if (tenant.get('inventory') !== true) return null;
    const home = tenant.get('dataHome');
    const db = typeof home === 'string' && home ? getFirestore(firebaseApp, home) : shared;
    const data = (await getDoc(doc(db, 'tenants', organizationId, 'daily', name))).data();
    return data ? { ...data, at: data['at']?.toDate?.() ?? null } : null;
  }
}

const page = (context: DashboardContext, path = '') => `${context.basePath}/inventory${path}`;

const number = (key: string, name: string, pick: (figures: Figures) => Omit<NumberData, 'kind' | 'link'>, path: string): DataSourceDefinition => ({
  key: `inventory.${key}`,
  name,
  appId: APP,
  shape: 'number',
  permission: 'business.manage',
  async load(context, _config, fresh) {
    const figures = (await inject(InventoryFigures).read(context.organizationId, 'figures', fresh)) as Figures | null;
    if (!figures) return { kind: 'number', value: 0, pending: PENDING };
    return { kind: 'number', asOf: figures.at, link: page(context, path), ...pick(figures) };
  },
});

export const INVENTORY_DATA_SOURCES: DataSourceDefinition[] = [
  number('stockValue', 'Stock value', (figures) => ({ value: figures.stockValue, unit: figures.currency === 'XAF' ? 'FCFA' : figures.currency, caption: 'at the average cost, all locations' }), '/stock'),
  number('low', 'Products low in stock', (figures) => ({ value: figures.low, caption: 'at or below their minimum' }), '/stock'),
  number('expiring', 'Batches close to expiry', (figures) => ({ value: figures.expiring, caption: 'expired or within 30 days' }), '/stock'),
  number('orders', 'Orders waiting for delivery', (figures) => ({ value: figures.orders, caption: 'purchase orders sent, not all received' }), '/orders'),
  number('requests', 'Purchase requests waiting', (figures) => ({ value: figures.requests, caption: 'waiting for approval' }), '/requests'),
  number('down', 'Services not working', (figures) => ({ value: figures.down, caption: 'services, software and networks marked “Not working”' }), ''),
  number('attention', 'Reminders of today', (figures) => ({ value: figures.attention, caption: 'things that need attention' }), '/reminders'),
  {
    key: 'inventory.byStatus',
    name: 'Equipment by status',
    appId: APP,
    shape: 'series',
    permission: 'business.manage',
    async load(context, _config, fresh) {
      const figures = (await inject(InventoryFigures).read(context.organizationId, 'figures', fresh)) as Figures | null;
      if (!figures) return { kind: 'series', points: [], pending: PENDING };
      return { kind: 'series', asOf: figures.at, points: Object.entries(figures.equipment).map(([status, value]) => ({ label: STATUS_LABELS[status] ?? status, value })) };
    },
  },
  {
    key: 'inventory.reminders',
    name: 'Assets and stock: what needs attention',
    appId: APP,
    shape: 'list',
    permission: 'business.manage',
    async load(context, config, fresh) {
      const reminders = await inject(InventoryFigures).read(context.organizationId, 'reminders', fresh);
      if (!reminders) return { kind: 'list', items: [], pending: PENDING };
      const lines = ((reminders['lines'] ?? []) as DueLine[]).slice(0, Number(config['limit']) || 5);
      return {
        kind: 'list',
        asOf: reminders['at'] as Date | null,
        link: page(context, '/reminders'),
        items: lines.map((line) => ({ title: line.name, subtitle: REMINDER_LABELS[line.kind], link: page(context, `/${dueLink(line).join('/')}`) })),
      };
    },
  },
];
