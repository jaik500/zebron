/** Which applications a demo can have (ZEB-PLT-ARC-011). */
import { describe, expect, it } from "vitest";

import { DEMO_SETS, STAGING_ONLY, offeredSets } from "../../functions/src/demo/demo-space";

describe("the applications offered in a demo", () => {
  it("are all on staging, and on zebron.org those the owner released", () => {
    expect(offeredSets(false)).toEqual(Object.keys(DEMO_SETS));
    expect(offeredSets(true)).toEqual(["assets-inventory", "pos"]);
    // EduCore is a preview for Zebron's administrators there: no customer gets a demo school.
    expect(offeredSets(true)).not.toContain("educore");
    expect(offeredSets(true).some((id) => STAGING_ONLY.includes(id))).toBe(false);
  });
});
