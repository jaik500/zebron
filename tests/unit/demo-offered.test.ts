/** Which applications a demo can have (ZEB-PLT-ARC-011). */
import { describe, expect, it } from "vitest";

import { DEMO_SETS, STAGING_ONLY, offeredSets } from "../../functions/src/demo/demo-space";

describe("the applications offered in a demo", () => {
  it("are all on staging, and on zebron.org those the owner released", () => {
    expect(offeredSets(false)).toEqual(Object.keys(DEMO_SETS));
    expect(offeredSets(true)).toEqual(["assets-inventory", "pos", "educore"]);
    // The owner's word of 2 January 2027 was for the school only.
    expect(STAGING_ONLY).toEqual(["employees", "work"]);
    expect(offeredSets(true).some((id) => STAGING_ONLY.includes(id))).toBe(false);
  });
});
