import { statSync } from "node:fs";
import { expect, test } from "vitest";
import { DOWNLOAD_BYTES, trackDownload } from "./downloadProgress";
import type { ModelName } from "./protocol";

const MODEL_FILES: Record<ModelName, string> = {
  sentiment: "onnx/model_quantized.onnx",
  embeddings: "onnx/model_quantized.onnx",
  labels: "onnx/model.onnx",
};

test.each(Object.entries(MODEL_FILES))("knows how much the %s model downloads", (model, onnx) => {
  const files = ["config.json", "tokenizer.json", "tokenizer_config.json", onnx];
  const sizes = files.map((file) => statSync(`public/models/${model}/${file}`).size);

  expect(DOWNLOAD_BYTES[model as ModelName]).toBe(sizes.reduce((sum, size) => sum + size));
});

test("adds up the files against the expected total", () => {
  const track = trackDownload(100);

  expect(track("config.json", 10)).toEqual({ loadedBytes: 10, totalBytes: 100 });
  expect(track("model.onnx", 40)).toEqual({ loadedBytes: 50, totalBytes: 100 });
  expect(track("model.onnx", 90)).toEqual({ loadedBytes: 100, totalBytes: 100 });
});

test("starts a file again when its download is retried", () => {
  const track = trackDownload(100);
  track("model.onnx", 80);

  expect(track("model.onnx", 5)).toEqual({ loadedBytes: 5, totalBytes: 100 });
});

test("never reports more than the total", () => {
  expect(trackDownload(100)("model.onnx", 120)).toEqual({ loadedBytes: 120, totalBytes: 120 });
});
