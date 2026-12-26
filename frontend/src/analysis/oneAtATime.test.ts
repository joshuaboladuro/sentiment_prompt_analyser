import { afterEach, expect, test, vi } from "vitest";
import { eachAlone } from "./oneAtATime";

afterEach(() => {
  vi.useRealTimers();
});

test("runs the texts in order, one at a time", async () => {
  const running: string[] = [];
  const run = vi.fn(async (text: string) => {
    expect(running).toEqual([]);
    running.push(text);
    await Promise.resolve();
    running.pop();
    return text.toUpperCase();
  });

  expect(await eachAlone(["one", "two", "three"], run)).toEqual(["ONE", "TWO", "THREE"]);
  expect(run.mock.calls.map(([text]) => text)).toEqual(["one", "two", "three"]);
});

test("stops before the next text once the answer is no longer wanted", async () => {
  let wanted = true;
  const run = vi.fn(async (text: string) => {
    if (text === "two") wanted = false;
    return text;
  });

  await expect(eachAlone(["one", "two", "three"], run, () => wanted)).rejects.toThrow(
    "no longer wanted",
  );
  expect(run).toHaveBeenCalledTimes(2);
});

test("hands the thread back during long work, so a cancellation can arrive", async () => {
  vi.useFakeTimers();
  let wanted = true;
  const run = vi.fn(async (text: string) => {
    vi.advanceTimersByTime(60);
    return text;
  });

  const outcome = eachAlone(["one", "two"], run, () => wanted);
  const settled = expect(outcome).rejects.toThrow("no longer wanted");
  // Stands in for the cancellation message, which can only be handled while the loop is paused.
  setTimeout(() => {
    wanted = false;
  });
  await vi.runAllTimersAsync();

  await settled;
  expect(run).toHaveBeenCalledTimes(1);
});
