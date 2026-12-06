import { isIP } from 'node:net';
import { gunzipSync } from 'node:zlib';

import { CountryCode } from '../app/core/country/country';
import { IP_COUNTRY_DATA } from './ip-country-data';

/**
 * The country of an IP address, for the countries Zebron serves (US, CM),
 * from a list bundled with the server (DB-IP Lite, see
 * scripts/build-ip-country.mjs). Nothing leaves the server and the address
 * is not kept: it is only looked up.
 */

const CODES: readonly (CountryCode | null)[] = [null, 'US', 'CM'];

interface RangeList<T extends number | bigint> {
  starts: T[];
  ends: T[];
  codes: Uint8Array;
}

let lists: { v4: RangeList<number>; v6: RangeList<bigint> } | null = null;

function load(): { v4: RangeList<number>; v6: RangeList<bigint> } {
  if (lists) return lists;
  const bytes = gunzipSync(Buffer.from(IP_COUNTRY_DATA, 'base64'));
  let at = 0;
  const varint = (): bigint => {
    let value = 0n;
    let shift = 0n;
    for (;;) {
      const byte = bytes[at++];
      value |= BigInt(byte & 127) << shift;
      if (byte < 128) return value;
      shift += 7n;
    }
  };
  const read = <T extends number | bigint>(convert: (value: bigint) => T): RangeList<T> => {
    const count = Number(varint());
    const starts: T[] = new Array(count);
    const ends: T[] = new Array(count);
    let previous = -1n;
    for (let index = 0; index < count; index++) {
      const start = previous + 1n + varint();
      const end = start + varint();
      starts[index] = convert(start);
      ends[index] = convert(end);
      previous = end;
    }
    const codes = bytes.subarray(at, at + count);
    at += count;
    return { starts, ends, codes };
  };
  const v4 = read(Number);
  const v6 = read((value) => value);
  lists = { v4, v6 };
  return lists;
}

function find<T extends number | bigint>(list: RangeList<T>, address: T): CountryCode | null {
  let low = 0;
  let high = list.starts.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if (address < list.starts[middle]) high = middle - 1;
    else if (address > list.ends[middle]) low = middle + 1;
    else return CODES[list.codes[middle]] ?? null;
  }
  return null;
}

function ipv4Number(address: string): number {
  return address.split('.').reduce((value, part) => value * 256 + Number(part), 0);
}

/** The first 64 bits of an IPv6 address. */
function ipv6Prefix(address: string): bigint {
  const [head, tail] = address.includes('::') ? address.split('::') : [address, null];
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const groups = tail === null ? left : [...left, ...Array(8 - left.length - right.length).fill('0'), ...right];
  return groups.slice(0, 4).reduce((value, group) => (value << 16n) + BigInt(parseInt(group || '0', 16)), 0n);
}

/** US or CM for an address in those countries; otherwise null. */
export function countryOfIp(address: string | null | undefined): CountryCode | null {
  let ip = (address ?? '').trim();
  // IPv4 written as IPv6 (::ffff:1.2.3.4).
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped) ip = mapped[1];
  const version = isIP(ip);
  if (version === 4) return find(load().v4, ipv4Number(ip));
  if (version === 6 && !ip.includes('.')) return find(load().v6, ipv6Prefix(ip));
  return null;
}
