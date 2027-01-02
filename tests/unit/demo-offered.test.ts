/** Which applications a demo can have here (ZEB-PLT-ARC-011): never the till where its own address is missing. */
import { describe, expect, it } from "vitest";

import { DEMO_SETS, offeredSets } from "../../functions/src/demo/demo-space";

describe("the applications offered in a demo", () => {
  it("leaves the till, Employees and My work out on zebron.org, and offers everything on staging", () => {
    expect(offeredSets(true)).toEqual(["assets-inventory"]);
    expect(offeredSets(false)).toEqual(Object.keys(DEMO_SETS));
  });
});
