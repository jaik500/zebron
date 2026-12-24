import type { DocumentData } from 'firebase/firestore';

import type { Batch, StockCount, StockItem, StockProduct, StockUnit, Transfer } from './stock-model';

/** Firestore documents of stock, as the pages use them. */
export const text = (value: unknown): string => (typeof value === 'string' ? value : '');
export const amount = (value: unknown): number | null => (typeof value === 'number' ? value : null);
export const millis = (value: unknown): number | null => (value && typeof (value as { toMillis?: unknown }).toMillis === 'function' ? (value as { toMillis: () => number }).toMillis() : null);
export const list = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);
export const unit = (value: unknown): StockUnit => (value === 'kg' ? 'kg' : 'unit');

export function toProduct(storeId: string, id: string, data: DocumentData): StockProduct {
  const barcode = text(data['barcode']);
  const codes = list<unknown>(data['codes']).map(String);
  return {
    id,
    storeId,
    itemId: text(data['itemId']),
    name: text(data['name']),
    nameFr: text(data['nameFr']),
    nameEn: text(data['nameEn']),
    category: text(data['category']),
    barcode,
    codes: barcode && !codes.includes(barcode) ? [...codes, barcode] : codes,
    unit: unit(data['unit']),
    stock: amount(data['stock']) ?? 0,
    min: amount(data['lowStock']) ?? 0,
    max: amount(data['max']),
    price: amount(data['price']) ?? 0,
    cost: amount(data['cost']),
    active: data['active'] !== false,
    batches: list<Batch>(data['batches']),
  };
}

export function toItem(id: string, data: DocumentData): StockItem {
  return {
    id,
    name: text(data['name']),
    nameFr: text(data['nameFr']),
    nameEn: text(data['nameEn']),
    photo: text(data['photo']),
    sku: text(data['sku']),
    category: text(data['category']),
    barcodes: list<unknown>(data['barcodes']).map(String),
    internalCode: text(data['internalCode']),
    unit: unit(data['unit']),
    purchaseUnit: text(data['purchaseUnit']),
    perPurchaseUnit: amount(data['perPurchaseUnit']),
    costPrice: amount(data['costPrice']),
    tracksBatches: data['tracksBatches'] === true,
    active: data['active'] !== false,
    stocked: (data['stocked'] ?? {}) as Record<string, string>,
  };
}

export function toTransfer(id: string, data: DocumentData): Transfer {
  return {
    ...(data as Transfer),
    id,
    receivedNote: text(data['receivedNote']),
    sentAt: millis(data['sentAt']),
    receivedAt: millis(data['receivedAt']),
  };
}

export function toCount(id: string, data: DocumentData): StockCount {
  return {
    id,
    number: text(data['number']),
    type: data['type'],
    status: data['status'],
    storeId: text(data['storeId']),
    storeName: text(data['storeName']),
    category: text(data['category']),
    productIds: list<string>(data['productIds']),
    blind: data['blind'] === true,
    note: text(data['note']),
    recount: (data['recount'] ?? {}) as Record<string, number>,
    summary: (data['summary'] ?? null) as Record<string, number> | null,
    createdByName: text(data['createdByName']),
    createdAt: millis(data['createdAt']),
    submittedByName: text(data['submittedByName']),
    approvedByName: text(data['approvedByName']),
    approvedAt: millis(data['approvedAt']),
  };
}
