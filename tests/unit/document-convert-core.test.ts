import { describe, expect, it } from 'vitest';

import {
  PRESENTATION_LIMITS,
  checkPresentation,
  nextDailyCount,
  pdfFileName,
  presentationKind,
} from '../../functions/src/document-convert-core';
import { MAX_DOCUMENTS, MAX_FILE_BYTES, MAX_PRESENTATION_BYTES, MAX_TOTAL_BYTES, safeFileName } from '../../src/app/features/documents/document-formats';

const ZIP = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0]);
const OLE = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0]);

/** convertPresentation: the checks before and after the conversion. */
describe('PowerPoint conversion checks', () => {
  it('has the same limits as the page', () => {
    expect(PRESENTATION_LIMITS).toMatchObject({
      inputBytes: MAX_PRESENTATION_BYTES,
      outputBytes: MAX_FILE_BYTES,
      totalBytes: MAX_TOTAL_BYTES,
      documents: MAX_DOCUMENTS,
    });
  });

  it('accepts the names the page makes, and nothing that leaves the folder', () => {
    expect(presentationKind(safeFileName('Leçon n° 1 – été.pptx'))).toBe('pptx');
    expect(presentationKind(safeFileName('OLD.PPT'))).toBe('ppt');
    for (const name of ['', '.pptx', 'a.pdf', 'a.pptm', '../a.pptx', 'x/a.pptx', 'x\\a.pptx']) expect(presentationKind(name)).toBeNull();
    expect(pdfFileName('Lesson-1.v2.pptx')).toBe('Lesson-1.v2.pdf');
  });

  it('looks at the bytes, not only the name', () => {
    expect(checkPresentation(ZIP, 'pptx')).toBe('ok');
    expect(checkPresentation(OLE, 'ppt')).toBe('ok');
    expect(checkPresentation(OLE, 'pptx')).toBe('password');
    expect(checkPresentation(ZIP, 'ppt')).toBe('unreadable');
    expect(checkPresentation(new Uint8Array(), 'pptx')).toBe('unreadable');
  });

  it('counts conversions per day', () => {
    expect(nextDailyCount(undefined, '2026-12-26')).toBe(1);
    expect(nextDailyCount({ day: '2026-12-26', count: 29 }, '2026-12-26')).toBe(30);
    expect(nextDailyCount({ day: '2026-12-26', count: 30 }, '2026-12-26')).toBeNull();
    expect(nextDailyCount({ day: '2026-12-25', count: 30 }, '2026-12-26')).toBe(1);
  });
});
