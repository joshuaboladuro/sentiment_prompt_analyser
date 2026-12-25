// Copies the ONNX runtime into public/ort so the app serves it itself
// instead of the browser fetching it from a CDN.
import { copyFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const FILES = ["ort-wasm-simd-threaded.asyncify.mjs", "ort-wasm-simd-threaded.asyncify.wasm"];

const source = new URL("../node_modules/onnxruntime-web/dist/", import.meta.url);
const target = new URL("../public/ort/", import.meta.url);

await mkdir(target, { recursive: true });
await Promise.all(FILES.map((file) => copyFile(new URL(file, source), new URL(file, target))));
console.log(`Copied the ONNX runtime to ${fileURLToPath(target)}`);
