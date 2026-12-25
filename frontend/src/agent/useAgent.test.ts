import { expect, test } from "vitest";
import { withEvent, type ToolStep } from "./useAgent";

const RUNNING: ToolStep = { id: "a", name: "classify", input: { text: "Hi" }, output: null };

test("adds a step when a tool starts", () => {
  const steps = withEvent([], { type: "tool-started", id: "a", name: "classify", input: { text: "Hi" } });

  expect(steps).toEqual([RUNNING]);
});

test("fills in the output of the step that finished and leaves the others", () => {
  const other = { ...RUNNING, id: "b" };

  const steps = withEvent([RUNNING, other], { type: "tool-finished", id: "a", output: "done" });

  expect(steps).toEqual([{ ...RUNNING, output: "done" }, other]);
});

test("ignores events that are not about a step", () => {
  const steps = [RUNNING];

  expect(withEvent(steps, { type: "calls-left", count: 3 })).toBe(steps);
});
