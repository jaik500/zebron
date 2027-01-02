/** The example school of the demo (ZEB-PLT-ARC-011): its days, marks and payments, on any date. */
import { describe, expect, it } from "vitest";

import { PUPILS, markOf, paymentsOf, schoolDays } from "../../functions/src/demo/demo-educore";
import { checkYear } from "../../functions/src/educore/educore-core";

/** A Saturday, a Monday, a Sunday, the last day of a year, a leap day. */
const DATES = ["2027-01-02", "2027-01-04", "2027-08-15", "2027-12-31", "2028-02-29"];
const AMOUNTS = [[10_000, 30_000, 30_000], [10_000, 40_000, 40_000]];

describe("the example school of a demo", () => {
  it.each(DATES)("has one term behind it and is in the second on %s", (day) => {
    const year = checkYear(schoolDays(day).year, () => "new");
    const [first, second, third] = year.terms;
    expect(first.endsOn < day && second.startsOn <= day && day <= second.endsOn && day < third.startsOn).toBe(true);
    expect(year.terms.map((term) => term.id)).toEqual(["demo-term-1", "demo-term-2", "demo-term-3"]);
    expect(year.name).toMatch(/^20\d\d(–20\d\d)?$/);
  });

  it.each(DATES)("has payments of this school year until %s, never more than the fees", (day) => {
    const payments = paymentsOf(AMOUNTS, day);
    const paid = new Map<number, number>();
    for (const payment of payments) {
      expect(payment.day >= String(schoolDays(day).year["startsOn"]) && payment.day <= day).toBe(true);
      expect(Number.isInteger(payment.amount) && payment.amount > 0).toBe(true);
      if (!payment.cancelled) paid.set(payment.pupil, (paid.get(payment.pupil) ?? 0) + payment.amount);
    }
    expect(payments.map((payment) => payment.day)).toEqual(payments.map((payment) => payment.day).sort());
    const shares = PUPILS.map((_, pupil) => (paid.get(pupil) ?? 0) / AMOUNTS[pupil < 10 ? 0 : 1].reduce((sum, amount) => sum + amount));
    expect(Math.max(...shares)).toBe(1);
    expect(Math.min(...shares)).toBe(0);
    expect(payments.filter((payment) => payment.day === day).length).toBeGreaterThanOrEqual(2);
  });

  it("gives marks a school could give, on both sides of the pass mark", () => {
    const marks = PUPILS.flatMap((_, pupil) => [0, 1, 2, 3, 4, 5].flatMap((subject) => [0, 1, 2].map((part) => markOf(pupil, subject, part))));
    expect(marks.every((mark) => mark >= 4 && mark <= 19 && Number.isInteger(mark * 2))).toBe(true);
    expect(marks.some((mark) => mark < 10) && marks.some((mark) => mark >= 15)).toBe(true);
  });

  it("names twenty invented pupils, each once", () => {
    expect(PUPILS).toHaveLength(20);
    expect(new Set(PUPILS.map((pupil) => pupil.lastName)).size).toBe(20);
  });
});
