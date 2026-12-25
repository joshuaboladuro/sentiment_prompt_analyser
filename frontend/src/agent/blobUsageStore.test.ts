// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";
import { blobUsageStore } from "./blobUsageStore";

const blob = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
  BlobPreconditionFailedError: class extends Error {},
}));
vi.mock("@vercel/blob", () => blob);

const DAY = "2026-12-25";
const USAGE = { total: 2, visitors: { "visitor-a": 2 } };

beforeEach(() => {
  blob.get.mockReset();
  blob.put.mockReset();
});

test("reads an empty day when nothing is stored yet", async () => {
  blob.get.mockResolvedValue(null);

  expect(await blobUsageStore.read(DAY)).toEqual({
    usage: { total: 0, visitors: {} },
    version: null,
  });
  expect(blob.get).toHaveBeenCalledWith("usage/2026-12-25.json", {
    access: "private",
    useCache: false,
  });
});

test("reads the stored counts with the version they were saved under", async () => {
  const stream = new Response(JSON.stringify(USAGE)).body;
  blob.get.mockResolvedValue({ stream, blob: { etag: '"v7"' } });

  expect(await blobUsageStore.read(DAY)).toEqual({ usage: USAGE, version: '"v7"' });
});

test("creates the day's file without overwriting on the first write", async () => {
  await blobUsageStore.write(DAY, USAGE, null);

  expect(blob.put).toHaveBeenCalledWith("usage/2026-12-25.json", JSON.stringify(USAGE), {
    access: "private",
    contentType: "application/json",
  });
});

test("overwrites only the version that was read", async () => {
  expect(await blobUsageStore.write(DAY, USAGE, '"v7"')).toBe(true);

  expect(blob.put.mock.calls[0][2]).toMatchObject({ allowOverwrite: true, ifMatch: '"v7"' });
});

test("reports a lost race instead of throwing", async () => {
  blob.put.mockRejectedValue(new blob.BlobPreconditionFailedError());

  expect(await blobUsageStore.write(DAY, USAGE, '"v7"')).toBe(false);
});

test("passes on any other storage failure", async () => {
  blob.put.mockRejectedValue(new Error("store offline"));

  await expect(blobUsageStore.write(DAY, USAGE, '"v7"')).rejects.toThrow("store offline");
});
