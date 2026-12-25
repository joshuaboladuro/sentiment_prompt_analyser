import { expect, test, vi } from "vitest";
import { createAnalysisClient, type ModelStatus } from "./client";
import type { ClassifyRequest, WorkerMessage } from "./protocol";
import type { Scores } from "./types";

const POSITIVE: Scores = { positive: 0.9, neutral: 0.07, negative: 0.03 };
const NEGATIVE: Scores = { positive: 0.05, neutral: 0.15, negative: 0.8 };

function fakeWorker() {
  let listener: (event: MessageEvent<WorkerMessage>) => void = () => {};
  const sent: ClassifyRequest[] = [];
  return {
    sent,
    terminate: vi.fn(),
    postMessage: (request: ClassifyRequest) => sent.push(request),
    addEventListener: (_type: string, handler: unknown) => {
      listener = handler as typeof listener;
    },
    emit: (data: WorkerMessage) => listener({ data } as MessageEvent<WorkerMessage>),
  };
}

test("resolves each request with its own result, whatever order they come back in", async () => {
  const worker = fakeWorker();
  const client = createAnalysisClient(worker, () => {});

  const first = client.classify(["lovely"]);
  const second = client.classify(["awful"]);
  worker.emit({ type: "result", id: worker.sent[1].id, scores: [NEGATIVE] });
  worker.emit({ type: "result", id: worker.sent[0].id, scores: [POSITIVE] });

  expect(await first).toEqual([POSITIVE]);
  expect(await second).toEqual([NEGATIVE]);
});

test("reports download progress and readiness", () => {
  const worker = fakeWorker();
  const statuses: ModelStatus[] = [];
  createAnalysisClient(worker, (status) => statuses.push(status));

  worker.emit({ type: "progress", loadedBytes: 5, totalBytes: 20 });
  worker.emit({ type: "ready" });

  expect(statuses).toEqual([
    { phase: "loading", loadedBytes: 5, totalBytes: 20 },
    { phase: "ready" },
  ]);
});

test("rejects only the request that failed", async () => {
  const worker = fakeWorker();
  const client = createAnalysisClient(worker, () => {});

  const failing = client.classify(["a"]);
  const working = client.classify(["b"]);
  worker.emit({ type: "error", id: worker.sent[0].id, message: "bad input" });
  worker.emit({ type: "result", id: worker.sent[1].id, scores: [POSITIVE] });

  await expect(failing).rejects.toThrow("bad input");
  expect(await working).toEqual([POSITIVE]);
});

test("rejects everything waiting when the model fails to load", async () => {
  const worker = fakeWorker();
  const statuses: ModelStatus[] = [];
  const client = createAnalysisClient(worker, (status) => statuses.push(status));

  const waiting = client.classify(["a"]);
  worker.emit({ type: "error", message: "model missing" });

  await expect(waiting).rejects.toThrow("model missing");
  expect(statuses).toEqual([{ phase: "error", message: "model missing" }]);
});

test("stops the worker on dispose", () => {
  const worker = fakeWorker();

  createAnalysisClient(worker, () => {}).dispose();

  expect(worker.terminate).toHaveBeenCalledOnce();
});
