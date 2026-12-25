import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { development } from "./records";

it("what is new is on its page: every entry carries the day it came", () => {
  // an entry without a date counts as not published, and the page leaves it out
  const headings = readFileSync("CHANGELOG.md", "utf8").match(/^## .+$/gm) ?? [];
  expect(headings.filter((heading) => !/^## \d{4}-\d{2}-\d{2}\b/.test(heading))).toEqual([]);
  expect(development().changelog).toHaveLength(headings.length);
});

it("what comes next has goals with steps", () => {
  const { roadmap } = development();
  expect(roadmap.length).toBeGreaterThan(3);
  expect(roadmap.flatMap((goal) => goal.milestones).length).toBeGreaterThan(20);
});
