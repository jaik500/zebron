import { describe, expect, it } from 'vitest';

import { KeyWedge, bestReading, parseScan, tagLink } from '../../src/app/features/inventory/scan/scan-code';

const ORIGIN = 'https://staging.example';
const parse = (text: string) => parseScan(text, 'org_1', ORIGIN);

describe('what a scan means', () => {
  it('reads the QR link of a tag, on the site or on zebron.org', () => {
    for (const link of [tagLink('https://zebron.org', 'org_1', 'ZB-LAP-0007'), tagLink(ORIGIN, 'org_1', 'ZB-LAP-0007'), 'https://www.zebron.org/t/org_1/zb-lap-0007/']) {
      expect(parse(link), link).toEqual({ kind: 'tag', tag: 'ZB-LAP-0007' });
    }
  });

  it("refuses another organization's tag and ignores other sites", () => {
    expect(parse('https://zebron.org/t/org_2/ZB-LAP-0007')).toEqual({ kind: 'other', organizationId: 'org_2' });
    expect(parse('https://evil.example/t/org_1/ZB-LAP-0007').kind).toBe('code');
    expect(parse('https://zebron.org/jobs').kind).toBe('code');
    expect(parse('https://zebron.org/t/org_1/%E0%A4%A').kind).toBe('code');
  });

  it('knows tags from makers’ barcodes', () => {
    expect(parse(' zb-lap-0007 ')).toEqual({ kind: 'tag', tag: 'ZB-LAP-0007' });
    expect(parse('zb lap 0007')).toEqual({ kind: 'tag', tag: 'ZB-LAP-0007' });
    expect(parse('6001234567890')).toEqual({ kind: 'code', code: '6001234567890' });
    expect(parse('ab/cd')).toEqual({ kind: 'code', code: 'ab/cd' });
    expect(parse('  ')).toEqual({ kind: 'empty' });
  });
});

describe('USB and Bluetooth scanners', () => {
  const US: Record<string, [string, boolean]> = { '-': ['Minus', false], ':': ['Semicolon', true], '/': ['Slash', false], '.': ['Period', false], _: ['Minus', true] };
  /** The keys a scanner set to a US keyboard presses. `azerty`: what a French computer makes of them. */
  const type = (wedge: KeyWedge, text: string, gap: number, azerty = false, start = 1000) => {
    const french: Record<string, string> = { a: 'q', q: 'a', z: 'w', w: 'z', m: ',', '-': ')', '0': 'à', '1': '&', '2': 'é', '3': '"', '4': "'", '5': '(', '6': '-', '7': 'è', '8': '_', '9': 'ç' };
    let at = start;
    for (const letter of text) {
      const shift = /[A-Z]/.test(letter) || Boolean(US[letter]?.[1]);
      const code = /[a-z]/i.test(letter) ? `Key${letter.toUpperCase()}` : /\d/.test(letter) ? `Digit${letter}` : US[letter][0];
      const local = french[letter.toLowerCase()] ?? letter;
      const key = azerty ? (shift ? local.toUpperCase() : local) : letter;
      if (shift) wedge.push({ key: 'Shift', code: 'ShiftLeft', shift: true, at });
      expect(wedge.push({ key, code, shift, at: (at += gap) })).toBeNull();
    }
    return wedge.push({ key: 'Enter', code: 'Enter', shift: false, at: at + gap });
  };

  it('takes a quick run ending in Enter, not typing', () => {
    expect(type(new KeyWedge(), 'ZB-LAP-0007', 10)).toBe('ZB-LAP-0007');
    expect(type(new KeyWedge(), 'ZB-LAP-0007', 180)).toBeNull();
    expect(type(new KeyWedge(), 'abc', 10)).toBeNull();
  });

  it('reads two scans in a row, and one after typed letters', () => {
    const wedge = new KeyWedge();
    wedge.push({ key: 'x', code: 'KeyX', shift: false, at: 100 });
    expect(type(wedge, '6001234567890', 8, false, 1000)).toBe('6001234567890');
    expect(type(wedge, 'ZB-PHO-0002', 8, false, 5000)).toBe('ZB-PHO-0002');
  });

  it('understands a scanner set to a US keyboard on a French computer', () => {
    expect(type(new KeyWedge(), 'ZB-LAP-0007', 10, true)).toBe('ZB-LAP-0007');
    expect(type(new KeyWedge(), '6001234567890', 10, true)).toBe('6001234567890');
    expect(type(new KeyWedge(), 'https://zebron.org/t/org_1/ZB-LAP-0007', 10, true)).toBe('https://zebron.org/t/org_1/ZB-LAP-0007');
  });

  it('keeps what was typed when neither reading looks like a code', () => {
    expect(bestReading('bonjour', 'bonjour')).toBe('bonjour');
    expect(bestReading('ZB-LAP-0007', 'WB6LQP60007')).toBe('ZB-LAP-0007');
  });
});
