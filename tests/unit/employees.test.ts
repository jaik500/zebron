import { describe, expect, it } from 'vitest';
import { checkEmployeeInput, deleteAfter, employeeStatus } from '../../functions/src/employees-core';

const NOW = Date.UTC(2026, 11, 22);
const base = { name: 'Aïcha N.', jobTitle: 'Outreach officer', type: 'contractor', startDate: NOW, email: 'a@example.com' };

describe('employee records', () => {
  it('accepts a complete record and keeps pay for owners and administrators', () => {
    const result = checkEmployeeInput({ ...base, pay: { amount: 75000, currency: 'XAF', period: 'month' } }, true, NOW);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.pay).toEqual({ amount: 75000, currency: 'XAF', period: 'month' });
  });

  it('drops pay sent by a manager', () => {
    const result = checkEmployeeInput({ ...base, pay: { amount: 75000, currency: 'XAF', period: 'month' } }, false, NOW);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.pay).toBeUndefined();
  });

  it('records no pay when the amount is left empty', () => {
    const result = checkEmployeeInput({ ...base, pay: null }, true, NOW);
    expect(result.ok && result.value.pay).toBeNull();
  });

  it('refuses missing or wrong fields', () => {
    expect(checkEmployeeInput({ ...base, name: 'A' }, true, NOW).ok).toBe(false);
    expect(checkEmployeeInput({ ...base, jobTitle: '' }, true, NOW).ok).toBe(false);
    expect(checkEmployeeInput({ ...base, type: 'boss' }, true, NOW).ok).toBe(false);
    expect(checkEmployeeInput({ ...base, email: 'not-an-email' }, true, NOW).ok).toBe(false);
    expect(checkEmployeeInput({ ...base, startDate: NOW + 400 * 86400000 }, true, NOW).ok).toBe(false);
    expect(checkEmployeeInput({ ...base, pay: { amount: -5, currency: 'XAF', period: 'month' } }, true, NOW).ok).toBe(false);
    expect(checkEmployeeInput({ ...base, pay: { amount: 5, currency: 'EUR', period: 'month' } }, true, NOW).ok).toBe(false);
  });

  it('works out the status from the dates', () => {
    expect(employeeStatus(NOW + 86400000, null, NOW)).toBe('onboarding');
    expect(employeeStatus(NOW - 86400000, null, NOW)).toBe('active');
    expect(employeeStatus(NOW - 86400000, NOW, NOW)).toBe('ended');
  });

  it('keeps an ended record for 5 years', () => {
    expect(new Date(deleteAfter(NOW)).toISOString().slice(0, 10)).toBe('2031-12-22');
  });
});
