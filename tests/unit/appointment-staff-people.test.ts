import { describe, expect, it } from 'vitest';

import { alreadyListed, matching, stillNamed } from '../../src/app/features/appointments/setup/staff-people';

const people = [
  { name: 'Aïcha Bello', email: 'aicha@example.com' },
  { name: 'Paul Etoa', email: 'paul@example.com' },
  { name: 'Paul Ngo', email: 'p.ngo@example.com' },
];
const names = (typed: string) => matching(people, typed).map((person) => person.name);

describe('the Name list of the Staff tab', () => {
  it('shows everybody until something is typed', () => {
    expect(names('')).toHaveLength(3);
    expect(names('  ')).toHaveLength(3);
  });

  it('finds without accents or capitals, by any part of the name or email', () => {
    expect(names('aicha')).toEqual(['Aïcha Bello']);
    expect(names('ngo PAUL')).toEqual(['Paul Ngo']);
    expect(names('p.ngo@')).toEqual(['Paul Ngo']);
    expect(names('john')).toEqual([]);
  });

  it('a shorter name is still the person chosen; another or no name is not', () => {
    expect(stillNamed(people[2], 'Paul')).toBe(true);
    expect(stillNamed(people[2], 'Marie')).toBe(false);
    expect(stillNamed(people[2], ' ')).toBe(false);
  });

  it('knows who is already on another line', () => {
    expect(alreadyListed(people[0], [' AICHA@example.com '])).toBe(true);
    expect(alreadyListed(people[0], ['', 'paul@example.com'])).toBe(false);
  });
});
