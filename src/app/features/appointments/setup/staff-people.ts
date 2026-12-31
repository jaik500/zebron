/** The Name list of the Staff tab. Pure functions (tests/unit/appointment-staff-people.test.ts). */
export interface StaffPerson {
  name: string;
  /** The email this person signs in with. */
  email: string;
}

const plain = (value: string): string => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** What the list shows: everybody until something is typed; then names and emails with every word typed. */
export function matching(people: readonly StaffPerson[], typed: string): StaffPerson[] {
  const words = plain(typed).split(/\s+/).filter(Boolean);
  return people.filter((person) => words.every((word) => plain(`${person.name} ${person.email}`).includes(word)));
}

/** The name typed can still be this person ("Marie" for Marie Ngo); an empty or other name cannot. */
export function stillNamed(person: StaffPerson, typed: string): boolean {
  return !!typed.trim() && matching([person], typed).length > 0;
}

/** Somebody who is already another line of the Staff tab. */
export function alreadyListed(person: StaffPerson, otherEmails: readonly string[]): boolean {
  return otherEmails.some((email) => email.trim().toLowerCase() === person.email.trim().toLowerCase());
}
