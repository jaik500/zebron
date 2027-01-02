/** The examples of Employees and My work in the demo (ZEB-PLT-ARC-011 section 16). */
import { describe, expect, it } from "vitest";

import { WORKERS, exampleEmployees, exampleTasks, tasksFor } from "../../functions/src/demo/demo-work";
import { employeeStatus } from "../../functions/src/employees-core";
import { demoInAddress } from "../../src/app/core/demo/demo-page";
import { groupsOf, type Task as ShownTask } from "../../src/app/features/work/work-model";

const NOW = Date.UTC(2027, 0, 2, 9);
const TODAY = "2027-01-02";
const LANGUAGES = ["en", "fr"] as const;
type Stored = Record<string, any>;

describe("the example employees", () => {
  it.each(LANGUAGES)("are six invented people without account, contact, pay or documents (%s)", (language) => {
    const records = [...exampleEmployees("demo_org_a", language, NOW).values()] as Stored[];
    expect(records).toHaveLength(6);
    for (const record of records) {
      expect(record).toMatchObject({ organizationId: "demo_org_a", email: "", phone: "", pay: null, userId: null, applicationId: null, deleteAfter: null, endDate: null });
      expect(record.name).toMatch(/ Exemple$/);
    }
    const states = records.map((record) => employeeStatus(record.startDate.toMillis(), null, NOW));
    expect(states.filter((state) => state === "onboarding")).toHaveLength(1);
    // The new ones still have steps to do, and nothing was ticked in the future.
    expect(records.map((record) => record.checklist.filter((step: Stored) => step.done).length)).toEqual([5, 5, 5, 5, 2, 1]);
    expect(Math.max(...records.flatMap((record) => record.checklist.map((step: Stored) => step.doneAt ?? 0)))).toBeLessThan(NOW);
  });
});

describe("the example tasks", () => {
  it.each(LANGUAGES)("give a person something late, today, soon, later and finished (%s)", (language) => {
    const tasks = [...tasksFor({ uid: "me", name: "Me" }, language, TODAY, NOW)].map(([id, task]) => ({ id, ...task }) as unknown as ShownTask);
    expect(groupsOf(tasks, [], TODAY).map((group) => [group.id, group.entries.length])).toEqual([["late", 1], ["today", 1], ["soon", 1], ["later", 1], ["closed", 1]]);
    for (const task of tasks) expect(task).toMatchObject({ assigneeUid: "me", byName: "Estelle Exemple", own: false });
  });

  it.each(LANGUAGES)("give the invented people late, blocked and open work (%s)", (language) => {
    const tasks = [...exampleTasks(language, TODAY, NOW).values()];
    const working = WORKERS.filter((worker) => worker.starts <= 0).map((worker) => worker.id);
    expect(tasks.filter((task) => task.due < TODAY)).toHaveLength(1);
    expect(tasks.filter((task) => task.due === TODAY)).toHaveLength(3);
    expect(tasks.filter((task) => task.state === "blocked" && task.reason)).toHaveLength(1);
    for (const task of tasks) {
      expect(working).toContain(task.assigneeUid);
      expect(task.own).toBe(false);
    }
  });

  it("are written in both languages, without an address or a number", () => {
    const words = (language: "en" | "fr") =>
      [...exampleTasks(language, TODAY, NOW).values(), ...tasksFor({ uid: "me", name: "Me" }, language, TODAY, NOW).values()]
        .flatMap((task) => [task.title, task.note, task.reason, ...task.comments.map((comment) => comment.text)])
        .filter(Boolean);
    expect(words("fr")).toHaveLength(words("en").length);
    expect(words("fr").filter((text) => words("en").includes(text))).toEqual([]);
    expect([...words("en"), ...words("fr")].join(" ")).not.toMatch(/@|\d{3}|https?:/);
  });
});

it("knows the pages of a demo by their address", () => {
  expect(demoInAddress("/partner/org/demo_org_a/work?x=1")).toBe("demo_org_a");
  expect(demoInAddress("/companies/demo_org_a/employees")).toBe("demo_org_a");
  for (const url of ["/companies/org_a/employees", "/companies/demo", "/partner/org/org_demo_x/work", "/jobs?x=/companies/demo_a"]) expect(demoInAddress(url)).toBeNull();
});
