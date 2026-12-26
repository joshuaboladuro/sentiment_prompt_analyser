import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { WorkerMessage } from "./protocol";
import { useAnalysis } from "./useAnalysis";

class FakeWorker extends EventTarget {
  static started: FakeWorker[] = [];
  terminate = vi.fn();
  postMessage = vi.fn();

  constructor() {
    super();
    FakeWorker.started.push(this);
  }

  emit(data: WorkerMessage) {
    this.dispatchEvent(new MessageEvent("message", { data }));
  }
}

beforeEach(() => {
  FakeWorker.started = [];
  vi.stubGlobal("Worker", FakeWorker);
});

afterEach(() => vi.unstubAllGlobals());

test("starts one worker and follows its status", () => {
  const { result } = renderHook(() => useAnalysis());
  act(() => FakeWorker.started[0].emit({ type: "ready", model: "sentiment" }));

  expect(FakeWorker.started).toHaveLength(1);
  expect(result.current.status.phase).toBe("ready");
});

test("a restart replaces a failed worker and hands out callbacks that use the new one", () => {
  const { result } = renderHook(() => useAnalysis());
  act(() => void FakeWorker.started[0].dispatchEvent(new Event("error")));
  expect(result.current.status.phase).toBe("error");
  const before = result.current.classify;

  act(() => result.current.restart());
  result.current.classify(["hello"]).catch(() => {});

  const [failed, fresh] = FakeWorker.started;
  expect(failed.terminate).toHaveBeenCalledOnce();
  expect(result.current.status.phase).toBe("loading");
  expect(result.current.classify).not.toBe(before);
  expect(fresh.postMessage).toHaveBeenCalledOnce();
});
