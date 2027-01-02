/** Which applications a demo can have here (ZEB-PLT-ARC-011): never the till where its own address is missing, never EduCore before its release. */
import { describe, expect, it } from "vitest";

import { DEMO_SETS, offeredSets } from "../../functions/src/demo/demo-space";

describe("the applications offered in a demo", () => {
  it("leaves the till and EduCore out on zebron.org, and offers everything on staging", () => {
    expect(offeredSets(true)).toEqual(["assets-inventory"]);
    // There it is a preview for Zebron's administrators: no customer gets a demo school.
    expect(offeredSets(true)).not.toContain("educore");
    expect(offeredSets(false)).toContain("educore");
    expect(offeredSets(false)).toEqual(Object.keys(DEMO_SETS));
  });
});
