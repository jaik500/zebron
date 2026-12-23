import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ONBOARDING_STEPS,
  MAX_DOCUMENT_BYTES,
  canSeeDocumentType,
  checkDocumentInput,
  checkOnboardingTemplate,
  checkUploadedFile,
  checklistFromTemplate,
  checklistProgress,
  deleteAfter,
  readChecklist,
  retentionDue,
  tickChecklist,
} from '../../functions/src/employees-core';

/** Employee management phase 2 (ZEB-PLT-ARC-004): documents, checklists, retention. */
const NOW = Date.UTC(2026, 11, 22);
const ORG = 'org1';
const EMP = 'emp1';
const path = (type: string, file = '1700000000000-abc123.pdf') => `organizations/${ORG}/employees/${EMP}/documents/${type}/${file}`;

describe('employee documents: who sees what', () => {
  it('lets owners and administrators see every type', () => {
    for (const type of ['contract', 'id', 'pay', 'certificate', 'other']) {
      expect(canSeeDocumentType(type, 4)).toBe(true);
      expect(canSeeDocumentType(type, 5)).toBe(true);
    }
  });

  it('hides pay and ID documents from managers', () => {
    expect(canSeeDocumentType('contract', 3)).toBe(true);
    expect(canSeeDocumentType('certificate', 3)).toBe(true);
    expect(canSeeDocumentType('other', 3)).toBe(true);
    expect(canSeeDocumentType('id', 3)).toBe(false);
    expect(canSeeDocumentType('pay', 3)).toBe(false);
  });

  it('shows the employee their contract only', () => {
    expect(canSeeDocumentType('contract', 0, true)).toBe(true);
    expect(canSeeDocumentType('certificate', 0, true)).toBe(false);
    expect(canSeeDocumentType('pay', 0, true)).toBe(false);
    expect(canSeeDocumentType('contract', 2)).toBe(false);
  });

  it('refuses unknown types', () => {
    expect(canSeeDocumentType('secret', 5)).toBe(false);
  });
});

describe('employee documents: checks', () => {
  const base = { type: 'contract', name: 'Employment contract', date: NOW, expiresAt: null, storagePath: path('contract'), fileName: 'contract.pdf' };

  it('accepts a document in the employee folder', () => {
    const result = checkDocumentInput(base, ORG, EMP, NOW);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toMatchObject({ type: 'contract', name: 'Employment contract', expiresAt: null });
  });

  it('refuses a file outside the folder of its type', () => {
    expect(checkDocumentInput({ ...base, storagePath: path('id') }, ORG, EMP, NOW).ok).toBe(false);
    expect(checkDocumentInput({ ...base, storagePath: `organizations/other/employees/${EMP}/documents/contract/a.pdf` }, ORG, EMP, NOW).ok).toBe(false);
    expect(checkDocumentInput({ ...base, storagePath: path('contract', '../x.pdf') }, ORG, EMP, NOW).ok).toBe(false);
    expect(checkDocumentInput({ ...base, storagePath: path('contract', 'sub/x.pdf') }, ORG, EMP, NOW).ok).toBe(false);
  });

  it('needs a name and a date, and an expiry after the date', () => {
    expect(checkDocumentInput({ ...base, name: 'x' }, ORG, EMP, NOW).ok).toBe(false);
    expect(checkDocumentInput({ ...base, date: 'today' }, ORG, EMP, NOW).ok).toBe(false);
    expect(checkDocumentInput({ ...base, expiresAt: NOW - 86400000 }, ORG, EMP, NOW).ok).toBe(false);
    const result = checkDocumentInput({ ...base, type: 'id', storagePath: path('id'), expiresAt: NOW + 365 * 86400000 }, ORG, EMP, NOW);
    expect(result.ok).toBe(true);
  });

  it('accepts PDF and pictures up to 10 MB only', () => {
    expect(checkUploadedFile(1000, 'application/pdf')).toBeNull();
    expect(checkUploadedFile(1000, 'image/png')).toBeNull();
    expect(checkUploadedFile(MAX_DOCUMENT_BYTES, 'image/jpeg')).toBeNull();
    expect(checkUploadedFile(MAX_DOCUMENT_BYTES + 1, 'application/pdf')).toContain('ZPLT-EMP-002');
    expect(checkUploadedFile(1000, 'application/msword')).toContain('ZPLT-EMP-002');
    expect(checkUploadedFile(0, 'application/pdf')).toContain('ZPLT-EMP-002');
  });
});

describe('onboarding checklist', () => {
  it('has a sensible default template', () => {
    expect(checkOnboardingTemplate(DEFAULT_ONBOARDING_STEPS).ok).toBe(true);
    expect(DEFAULT_ONBOARDING_STEPS.map((s) => s.text)).toContain('Contract signed');
  });

  it('checks a template: at least one step, at most 30, each written', () => {
    expect(checkOnboardingTemplate([]).ok).toBe(false);
    expect(checkOnboardingTemplate([{ text: 'x' }]).ok).toBe(false);
    expect(checkOnboardingTemplate(Array.from({ length: 31 }, (_, i) => ({ text: `Step ${i}` }))).ok).toBe(false);
  });

  it('keeps step ids, gives new steps one and never repeats an id', () => {
    const result = checkOnboardingTemplate([
      { id: 'contract', text: 'Contract signed' },
      { id: '', text: 'Laptop handed over', byEmployee: true },
      { id: 'contract', text: 'Duplicate id' },
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const ids = result.value.map((s) => s.id);
    expect(ids[0]).toBe('contract');
    expect(new Set(ids).size).toBe(3);
    expect(result.value[1].byEmployee).toBe(true);
    expect(result.value[0].byEmployee).toBe(false);
  });

  it('copies the template as open steps and counts progress', () => {
    const list = checklistFromTemplate(DEFAULT_ONBOARDING_STEPS);
    expect(list.every((item) => !item.done && item.doneAt === null)).toBe(true);
    expect(checklistProgress(list)).toEqual({ done: 0, total: DEFAULT_ONBOARDING_STEPS.length });
  });

  it('records who ticked a step and when, and clears it when unticked', () => {
    const list = checklistFromTemplate(DEFAULT_ONBOARDING_STEPS);
    const ticked = tickChecklist(list, 'contract', true, { uid: 'u1', name: 'Owner', isEmployee: false }, NOW);
    expect(ticked.ok).toBe(true);
    if (!ticked.ok) return;
    expect(ticked.value[0]).toMatchObject({ done: true, doneBy: 'u1', doneByName: 'Owner', doneAt: NOW });
    expect(checklistProgress(ticked.value).done).toBe(1);
    const unticked = tickChecklist(ticked.value, 'contract', false, { uid: 'u1', name: 'Owner', isEmployee: false }, NOW);
    expect(unticked.ok && unticked.value[0]).toMatchObject({ done: false, doneBy: null, doneAt: null });
  });

  it('lets the employee tick only steps marked "employee does this"', () => {
    const list = checklistFromTemplate(DEFAULT_ONBOARDING_STEPS);
    const employee = { uid: 'e1', name: 'Employee', isEmployee: true };
    expect(tickChecklist(list, 'contract', true, employee, NOW).ok).toBe(false);
    expect(tickChecklist(list, 'policies', true, employee, NOW).ok).toBe(true);
    expect(tickChecklist(list, 'missing', true, employee, NOW).ok).toBe(false);
  });

  it('reads old or odd stored checklists safely', () => {
    expect(readChecklist(undefined)).toEqual([]);
    expect(readChecklist([{ id: 'a', text: 'A', done: 'yes' }, null, { text: 'no id' }])).toEqual([
      { id: 'a', text: 'A', byEmployee: false, done: false, doneBy: null, doneByName: '', doneAt: null },
    ]);
  });
});

describe('retention clean-up', () => {
  it('is due 5 years after the end, not before', () => {
    const end = Date.UTC(2021, 5, 30);
    const after = deleteAfter(end);
    expect(new Date(after).toISOString().slice(0, 10)).toBe('2026-06-30');
    expect(retentionDue({ endDate: end, deleteAfter: after }, after - 1)).toBe(false);
    expect(retentionDue({ endDate: end, deleteAfter: after }, after)).toBe(true);
  });

  it('never deletes a current employee (restored employment clears deleteAfter)', () => {
    expect(retentionDue({ endDate: null, deleteAfter: NOW - 1 }, NOW)).toBe(false);
    expect(retentionDue({ endDate: NOW - 1, deleteAfter: null }, NOW)).toBe(false);
  });
});
