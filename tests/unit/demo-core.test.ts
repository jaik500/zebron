import { describe, expect, it } from "vitest";

import { companyPageFrom } from "../../functions/src/company-page-policy";
import { dailyStep, demoIdOf, isBusy, isDemoLink, isDemoOrganization, mayEnter, realIdOf } from "../../functions/src/demo/demo-core";
import { reducesAccess } from "../../functions/src/user-claims";

const DAY = 86_400_000;
const NOW = Date.UTC(2027, 0, 1);
const ago = (days: number) => NOW - days * DAY;

describe("demo space rules", () => {
  it("knows a demo by its id alone", () => {
    expect(demoIdOf("org_a")).toBe("demo_org_a");
    expect(realIdOf("demo_org_a")).toBe("org_a");
    expect(realIdOf("org_a")).toBe("");
    // The demo organizations of the trial site are ordinary organizations.
    expect(isDemoOrganization("org_demo_college_kolaba")).toBe(false);
    expect(isDemoOrganization(undefined)).toBe(false);
    expect(isDemoLink("/partner/org/demo_org_a/inventory")).toBe(true);
    expect(isDemoLink("/partner/org/org_demo_x/inventory")).toBe(false);
  });

  it("lets managers in, and staff only when allowed", () => {
    expect(["org_member", "org_staff", "org_manager", "org_admin", "org_owner"].map((role) => mayEnter(role, true, false))).toEqual([false, false, true, true, true]);
    expect(mayEnter("org_staff", true, true)).toBe(true);
    expect(mayEnter("org_member", true, true)).toBe(false);
    expect(mayEnter("org_owner", false, true)).toBe(false);
    expect(mayEnter("other", true, true)).toBe(false);
  });

  it("gives notice after 53 days, switches off after 60 and deletes 30 days later", () => {
    const on = (days: number, more = {}) => dailyStep({ status: "on", lastUsedAt: ago(days), ...more }, true, NOW);
    expect([52, 53, 59, 60].map((days) => on(days))).toEqual(["", "notice", "notice", "off"]);
    expect(on(55, { noticedAt: ago(1) })).toBe("");
    // Used again after an earlier notice: a new one may come.
    expect(on(54, { noticedAt: ago(200) })).toBe("notice");
    expect(dailyStep({ status: "off", offAt: ago(29) }, true, NOW)).toBe("");
    expect(dailyStep({ status: "off", offAt: ago(30) }, true, NOW)).toBe("delete");
  });

  it("follows the real organization, and finishes what stopped half way", () => {
    expect(dailyStep({ status: "on", lastUsedAt: NOW }, false, NOW)).toBe("off");
    expect(isBusy({ status: "filling", busySince: NOW - 60_000 }, NOW)).toBe(true);
    expect(dailyStep({ status: "filling", busySince: NOW - 60_000 }, true, NOW)).toBe("");
    expect(dailyStep({ status: "filling", busySince: ago(1) }, true, NOW)).toBe("off");
    expect(dailyStep({ status: "deleting", busySince: ago(1) }, true, NOW)).toBe("delete");
    expect(dailyStep({}, true, NOW)).toBe("");
  });

  it("has no public page and signs nobody out", () => {
    const shop = { name: "Shop", slug: "shop", status: "active", active: true };
    expect(companyPageFrom(shop, undefined)).not.toBeNull();
    expect(companyPageFrom({ ...shop, demo: true }, undefined)).toBeNull();
    const before = { zorg: { org_a: "org_owner", demo_org_a: "org_owner" } };
    expect(reducesAccess(before, { zpa: false, zorg: { org_a: "org_owner" } } as never)).toBe(false);
    expect(reducesAccess(before, { zpa: false, zorg: { demo_org_a: "org_owner" } } as never)).toBe(true);
  });
});
