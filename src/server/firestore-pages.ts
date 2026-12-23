import { DocumentSnapshot, FieldPath, Query, QueryDocumentSnapshot } from 'firebase-admin/firestore';

/** Documents read at a time: about 3 MB of full job documents. */
export const PAGE_SIZE = 300;

/**
 * Reads a query page by page (in document ID order) and hands each document
 * to `each`, so only one page of full documents is in memory at a time. A
 * plain get() keeps every document until the last one is used, which took
 * this server past its memory limit with 9,000 jobs. The query may have
 * equality filters only: ordering by ID then needs no index.
 */
export async function readInPages(
  query: Query,
  each: (document: QueryDocumentSnapshot) => void,
  pageSize = PAGE_SIZE,
): Promise<number> {
  let last: DocumentSnapshot | null = null;
  let read = 0;
  for (;;) {
    let page = query.orderBy(FieldPath.documentId()).limit(pageSize);
    if (last) page = page.startAfter(last);
    const { docs }: { docs: QueryDocumentSnapshot[] } = await page.get();
    docs.forEach(each);
    read += docs.length;
    if (docs.length < pageSize) return read;
    last = docs[docs.length - 1];
  }
}

/**
 * A copy that shares no memory with the text it was cut from. slice() of a
 * long string keeps the whole original alive, so a saved 300-character
 * excerpt would hold the full job description.
 */
export function detachedText(value: string): string {
  return Buffer.from(value, 'utf8').toString('utf8');
}
