/** Which applications a demo can have (ZEB-PLT-ARC-011). */
import { describe, expect, it } from "vitest";

import { DEMO_SETS, offeredSets } from "../../functions/src/demo/demo-space";

describe("the applications offered in a demo", () => {
  it("offers every example set, the till too", () => {
    expect(offeredSets()).toEqual(Object.keys(DEMO_SETS));
    expect(offeredSets()).toEqual(["assets-inventory", "pos"]);
  });
});
