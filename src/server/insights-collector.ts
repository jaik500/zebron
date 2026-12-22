import {
  InsightsBeacon,
  InsightsBuffer,
  InsightsCountry,
  InsightsCounters,
  addBeacon,
  addVitals,
  utcDay,
} from '../app/core/insights/insights';
import { VitalsRecord } from '../app/core/performance/web-vitals';

export type InsightsWrite = (day: string, d: Partial<Record<InsightsCountry, InsightsCounters>>) => Promise<void>;

/** How long counters wait in memory before they are written. */
export const INSIGHTS_FLUSH_MS = 60_000;
/** Beacons one network address may send in a minute (the address is kept only for that minute, in memory). */
export const INSIGHTS_PER_ADDRESS_PER_MINUTE = 30;
/** Page loads remembered to count a speed metric once when a page reports twice. */
const SEEN_LOADS_MAX = 20_000;

/**
 * Adds beacons and speed records up in memory and writes them with one
 * merged write per day document (FieldValue.increment) at most every
 * INSIGHTS_FLUSH_MS. A failed write is put back and tried again.
 */
export class InsightsCollector {
  private readonly buffer = new InsightsBuffer();
  private lastFlush: number;
  private flushing: Promise<void> | null = null;
  private addresses = new Map<string, number>();
  private addressesMinute = 0;
  private seenLoads = new Map<string, Set<string>>();

  constructor(
    private readonly write: InsightsWrite,
    private readonly now: () => number = Date.now,
  ) {
    this.lastFlush = now();
  }

  /** false when the address already sent too many beacons this minute. */
  allow(address: string | undefined): boolean {
    const minute = Math.floor(this.now() / 60_000);
    if (minute !== this.addressesMinute) {
      this.addresses = new Map();
      this.addressesMinute = minute;
    }
    const key = address ?? '?';
    const count = (this.addresses.get(key) ?? 0) + 1;
    this.addresses.set(key, count);
    return count <= INSIGHTS_PER_ADDRESS_PER_MINUTE;
  }

  addBeacon(beacon: InsightsBeacon, country: InsightsCountry): void {
    addBeacon(this.buffer.counters(utcDay(this.now()), country), beacon);
  }

  addVitals(record: VitalsRecord, country: InsightsCountry): void {
    const counted = this.seenLoads.get(record.id) ?? new Set<string>();
    addVitals(this.buffer.counters(utcDay(this.now()), country), record, counted);
    if (this.seenLoads.size >= SEEN_LOADS_MAX) this.seenLoads = new Map();
    for (const metric of Object.keys(record.m)) counted.add(metric);
    this.seenLoads.set(record.id, counted);
  }

  /** Writes when the counters waited long enough (call after each beacon and on a timer). */
  flushIfDue(): Promise<void> {
    if (this.buffer.empty || this.now() - this.lastFlush < INSIGHTS_FLUSH_MS) return Promise.resolve();
    return this.flush();
  }

  /** Writes everything pending now (also when the server stops). */
  flush(): Promise<void> {
    if (this.flushing) return this.flushing;
    if (this.buffer.empty) return Promise.resolve();
    this.lastFlush = this.now();
    const entries = this.buffer.take();
    this.flushing = Promise.all(
      entries.map((entry) =>
        this.write(entry.day, entry.d).catch((error: unknown) => {
          this.buffer.restore([entry]);
          console.error('Insights write failed:', error instanceof Error ? error.message : String(error));
        }),
      ),
    )
      .then(() => undefined)
      .finally(() => (this.flushing = null));
    return this.flushing;
  }
}
