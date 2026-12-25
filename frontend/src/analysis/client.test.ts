import { expect, test, vi } from "vitest";
import { createAnalysisClient, type ModelStatus } from "./client";
import type { AnalysisRequest, ModelName, WorkerMessage } from "./protocol";
import type { Scores } from "./types";

const POSITIVE: Scores = { positive: 0.9, neutral: 0.07, negative: 0.03 };
const NEGATIVE: Scores = { positive: 0.05, neutral: 0.15, negative: 0.8 };

function fakeWorker() {
  let listener: (event: MessageEvent<WorkerMessage>) => void = () => {};
  const sent: AnalysisRequest[] = [];
  return {
    sent,
    terminate: vi.fn(),
    postMessage: (request: AnalysisRequest) => sent.push(request),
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
  worker.emit({ type: "result", id: worker.sent[1].id, output: [NEGATIVE] });
  worker.emit({ type: "result", id: worker.sent[0].id, output: [POSITIVE] });

  expect(await first).toEqual([POSITIVE]);
  expect(await second).toEqual([NEGATIVE]);
});

test("sends each task to the worker by name", async () => {
  const worker = fakeWorker();
  const client = createAnalysisClient(worker, () => {});
  const grateful = [{ label: "gratitude", score: 0.87, detected: true }];

  const emotions = client.readEmotions(["thanks"]);
  worker.emit({ type: "result", id: worker.sent[0].id, output: [grateful] });

  expect(worker.sent[0]).toMatchObject({ task: "emotions", texts: ["thanks"] });
  expect(await emotions).toEqual([grateful]);
});

test("sends the label groups along with a labels request", async () => {
  const worker = fakeWorker();
  const client = createAnalysisClient(worker, () => {});
  const groups = [{ name: "Intent", template: "This is a {}.", labels: ["question", "request"] }];

  const shares = client.shareLabels(["where is my order?"], groups);
  worker.emit({ type: "result", id: worker.sent[0].id, output: [[[0.9, 0.1]]] });

  expect(worker.sent[0]).toMatchObject({ task: "labels", groups });
  expect(await shares).toEqual([[[0.9, 0.1]]]);
});

test("sends embeddings, not texts, to be grouped", async () => {
  const worker = fakeWorker();
  const client = createAnalysisClient(worker, () => {});
  const grouping = { themes: [], projection: { points: [[0, 0]] as [number, number][], kept: 0 } };

  const answer = client.groupByMeaning([[1, 0]]);
  worker.emit({ type: "result", id: worker.sent[0].id, output: grouping });

  expect(worker.sent[0]).toMatchObject({ task: "themes", texts: [], vectors: [[1, 0]] });
  expect(await answer).toEqual(grouping);
});

test("reports download progress and readiness for each model", () => {
  const worker = fakeWorker();
  const statuses: [ModelName, ModelStatus][] = [];
  createAnalysisClient(worker, (model, status) => statuses.push([model, status]));

  worker.emit({ type: "progress", model: "sentiment", loadedBytes: 5, totalBytes: 20 });
  worker.emit({ type: "ready", model: "sentiment" });
  worker.emit({ type: "progress", model: "embeddings", loadedBytes: 1, totalBytes: 9 });

  expect(statuses).toEqual([
    ["sentiment", { phase: "loading", loadedBytes: 5, totalBytes: 20 }],
    ["sentiment", { phase: "ready" }],
    ["embeddings", { phase: "loading", loadedBytes: 1, totalBytes: 9 }],
  ]);
});

test("rejects only the request that failed", async () => {
  const worker = fakeWorker();
  const client = createAnalysisClient(worker, () => {});

  const failing = client.classify(["a"]);
  const working = client.classify(["b"]);
  worker.emit({ type: "error", id: worker.sent[0].id, message: "bad input" });
  worker.emit({ type: "result", id: worker.sent[1].id, output: [POSITIVE] });

  await expect(failing).rejects.toThrow("bad input");
  expect(await working).toEqual([POSITIVE]);
});

test("rejects only the requests waiting on the model that failed to load", async () => {
  const worker = fakeWorker();
  const statuses: [ModelName, ModelStatus][] = [];
  const client = createAnalysisClient(worker, (model, status) => statuses.push([model, status]));

  const scores = client.classify(["a"]);
  const emotions = client.readEmotions(["a"]);
  const vectors = client.embed(["a"]);
  worker.emit({ type: "load-error", model: "embeddings", message: "model missing" });
  worker.emit({ type: "result", id: worker.sent[0].id, output: [POSITIVE] });

  await expect(emotions).rejects.toThrow("model missing");
  await expect(vectors).rejects.toThrow("model missing");
  expect(await scores).toEqual([POSITIVE]);
  expect(statuses).toEqual([["embeddings", { phase: "error", message: "model missing" }]]);
});

test("stops the worker on dispose", () => {
  const worker = fakeWorker();

  createAnalysisClient(worker, () => {}).dispose();

  expect(worker.terminate).toHaveBeenCalledOnce();
});
