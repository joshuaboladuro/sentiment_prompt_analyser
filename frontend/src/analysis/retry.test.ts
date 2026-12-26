import { expect, test, vi } from "vitest";
import { loadOnce, withRetries } from "./retry";

test("runs once when the first try works", async () => {
  const load = vi.fn().mockResolvedValue("model");

  expect(await withRetries(load, [0, 0])).toBe("model");
  expect(load).toHaveBeenCalledOnce();
});

test("recovers from a connection that drops and comes back", async () => {
  const load = vi
    .fn()
    .mockRejectedValueOnce(new Error("network"))
    .mockRejectedValueOnce(new Error("network"))
    .mockResolvedValue("model");

  expect(await withRetries(load, [0, 0])).toBe("model");
  expect(load).toHaveBeenCalledTimes(3);
});

test("gives up with the last error once the tries run out", async () => {
  const load = vi
    .fn()
    .mockRejectedValueOnce(new Error("first"))
    .mockRejectedValueOnce(new Error("last"));

  await expect(withRetries(load, [0])).rejects.toThrow("last");
  expect(load).toHaveBeenCalledTimes(2);
});

test("shares one load between callers", async () => {
  const load = vi.fn().mockResolvedValue("model");
  const model = loadOnce(load);

  expect(await Promise.all([model(), model()])).toEqual(["model", "model"]);
  expect(load).toHaveBeenCalledOnce();
});

test("loads again after a failure", async () => {
  const load = vi.fn().mockRejectedValueOnce(new Error("network")).mockResolvedValue("model");
  const model = loadOnce(load);

  await expect(model()).rejects.toThrow("network");
  expect(await model()).toBe("model");
});
