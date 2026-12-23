/**
 * What a scan means (ZEB-INV-ARC-001, 8.5), and reading USB and Bluetooth
 * scanners, which type the code like a keyboard and press Enter. Pure:
 * tests/unit/inventory-scan.test.ts.
 */

export type ScanResult =
  /** A tag of this organization (from its QR link or its barcode, or typed). */
  | { kind: 'tag'; tag: string }
  /** The Zebron link of another organization's tag (ZINV-TAG-003). */
  | { kind: 'other'; organizationId: string }
  /** Anything else: a maker's barcode (EAN, UPC) or an internal code. */
  | { kind: 'code'; code: string }
  | { kind: 'empty' };

const HOSTS = ['zebron.org', 'www.zebron.org'];
const TAG = /^[A-Z0-9][A-Z0-9.-]{1,30}[A-Z0-9]$/;

/** Upper case, spaces as dashes: how tags are stored. */
export function cleanTag(text: string): string {
  return text.trim().toUpperCase().replace(/\s+/g, '-');
}

/** The address in a tag's QR code. It never holds a name, a serial number or a person. */
export function tagLink(origin: string, organizationId: string, tag: string): string {
  return `${origin}/t/${encodeURIComponent(organizationId)}/${encodeURIComponent(tag)}`;
}

export function parseScan(text: string, organizationId: string, origin: string): ScanResult {
  const value = text.trim();
  if (!value) return { kind: 'empty' };
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      const match = /^\/t\/([^/]+)\/([^/]+)\/?$/.exec(url.pathname);
      if (match && (HOSTS.includes(url.hostname.toLowerCase()) || url.origin === origin)) {
        const owner = decodeURIComponent(match[1]);
        const tag = cleanTag(decodeURIComponent(match[2]));
        if (owner !== organizationId) return { kind: 'other', organizationId: owner };
        if (TAG.test(tag)) return { kind: 'tag', tag };
      }
    } catch {
      // Not an address we can read: treated as a code.
    }
    return { kind: 'code', code: value };
  }
  const tag = cleanTag(value);
  // Only digits: a maker's barcode (EAN-13, EAN-8, UPC).
  if (/^\d{8,14}$/.test(value)) return { kind: 'code', code: value };
  return TAG.test(tag) ? { kind: 'tag', tag } : { kind: 'code', code: value };
}

// ------------------------------------------------------------ keyboard scanners

/** Longest pause between two keys of one scan. People type slower. */
export const SCAN_GAP_MS = 60;
const MIN_LENGTH = 4;

export interface WedgeKey {
  key: string;
  /** The physical key (KeyA, Digit1, …). */
  code: string;
  shift: boolean;
  at: number;
}

const US_KEYS: Record<string, [string, string]> = {
  Minus: ['-', '_'],
  Equal: ['=', '+'],
  Period: ['.', '>'],
  Comma: [',', '<'],
  Slash: ['/', '?'],
  Semicolon: [';', ':'],
  Space: [' ', ' '],
};

/**
 * The character on a US keyboard. Scanners act as one unless they are set
 * up, so on a French (AZERTY) computer "ZB-LAP-0007" arrives as other
 * letters; the physical keys still tell what was scanned.
 */
export function usCharacter({ code, shift }: Pick<WedgeKey, 'code' | 'shift'>): string {
  let match = /^Key([A-Z])$/.exec(code);
  if (match) return shift ? match[1] : match[1].toLowerCase();
  match = /^(?:Digit|Numpad)(\d)$/.exec(code);
  if (match) return shift && code.startsWith('Digit') ? ')!@#$%^&*('[Number(match[1])] : match[1];
  return US_KEYS[code]?.[shift ? 1 : 0] ?? '';
}

/** Chooses between the text as typed and as on a US keyboard. */
export function bestReading(typed: string, us: string): string {
  const good = (text: string) => /^https?:\/\/[\w.:-]+\/t\/[\w.%-]+\/[A-Z0-9.%-]+$/i.test(text) || /^\d{8,14}$/.test(text) || /^[A-Z0-9]+(?:[-.][A-Z0-9]+)+$/i.test(text);
  if (good(typed) || !us) return typed;
  return good(us) ? us : typed;
}

/** Collects the keys of one scan: a quick run of characters ending in Enter. */
export class KeyWedge {
  private typed = '';
  private us = '';
  private last = 0;

  /** Returns the code when a scan ends with this key, otherwise null. */
  push(key: WedgeKey): string | null {
    if (key.key === 'Shift' || key.key === 'CapsLock') return null;
    const quick = key.at - this.last <= SCAN_GAP_MS;
    this.last = key.at;
    if (key.key === 'Enter' || key.key === 'Tab') {
      const code = quick && this.typed.length >= MIN_LENGTH ? bestReading(this.typed, this.us) : null;
      this.typed = this.us = '';
      return code;
    }
    if (!quick) this.typed = this.us = '';
    if (key.key.length === 1) {
      this.typed += key.key;
      this.us += usCharacter(key);
    } else if (key.key === 'Dead') {
      // An accent key on a French keyboard: only the physical key helps.
      this.typed += '?';
      this.us += usCharacter(key);
    }
    return null;
  }
}
