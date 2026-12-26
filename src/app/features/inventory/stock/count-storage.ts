import { OFFLINE_COUNTS_DATABASE } from '../../../core/services/firebase-config';
import type { CountDraft, StockCount, StockProduct } from './stock-model';

/**
 * Counts kept on the phone (IndexedDB), so counting works without a
 * connection and nothing is lost when the browser is closed. Each record
 * belongs to one person and one count; names and quantities only, never who
 * has a piece of equipment. Deleted when the person signs out.
 */
export interface SavedCount {
  /** `${uid} ${organizationId} ${countId}` */
  key: string;
  count: StockCount;
  /** The products to count, or the equipment expected (verification). */
  products: Pick<StockProduct, 'id' | 'name' | 'nameFr' | 'nameEn' | 'unit' | 'stock' | 'codes' | 'barcode'>[];
  assets: { tag: string; name: string }[];
  /** Server clock minus this phone's clock, in milliseconds. */
  offset: number;
  draft: CountDraft;
  savedAt: number;
}

const STORE = 'counts';
const KEEP_DAYS = 60;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(OFFLINE_COUNTS_DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'key' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const request = work(transaction.objectStore(STORE));
      // Written to disk only when the transaction is complete.
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = transaction.onabort = () => reject(transaction.error ?? request.error);
    });
  } finally {
    database.close();
  }
}

export const countStorage = {
  get: (key: string) => run<SavedCount | undefined>('readonly', (store) => store.get(key)),
  put: (record: SavedCount) => run('readwrite', (store) => store.put(record)),
  remove: (key: string) => run('readwrite', (store) => store.delete(key)),
  /** This person's counts in an organization; old finished ones are removed. */
  async list(uid: string, organizationId: string): Promise<SavedCount[]> {
    const all = await run<SavedCount[]>('readonly', (store) => store.getAll());
    const old = Date.now() - KEEP_DAYS * 86_400_000;
    for (const record of all) {
      if (record.savedAt < old && !record.draft.unsent.length) await this.remove(record.key);
    }
    return all.filter((record) => record.key.startsWith(`${uid} ${organizationId} `));
  },
};

/** This browser's own ID, so two phones of one person write separate pages. */
export function phoneId(): string {
  const KEY = 'zb-inventory-phone';
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return saved;
    const id = crypto.randomUUID().slice(0, 8);
    localStorage.setItem(KEY, id);
    return id;
  } catch {
    return 'phone';
  }
}
