// Copies the ONNX runtime and the in browser Postgres into public/ so the app
// serves them itself instead of the browser fetching them from a CDN.
import { copyFile, mkdir, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const RUNTIMES = [
  {
    from: "onnxruntime-web/dist",
    to: "ort",
    keep: (file) => file.startsWith("ort-wasm-simd-threaded.asyncify."),
  },
  {
    from: "@electric-sql/pglite/dist",
    to: "pglite",
    keep: (file) => /\.(js|wasm|data)$/.test(file),
  },
  {
    from: "@electric-sql/pglite-pgvector/dist",
    to: "pgvector",
    keep: (file) => file === "index.js" || file === "vector.tar.gz",
  },
];

for (const { from, to, keep } of RUNTIMES) {
  const source = new URL(`../node_modules/${from}/`, import.meta.url);
  const target = new URL(`../public/${to}/`, import.meta.url);
  await mkdir(target, { recursive: true });
  const files = (await readdir(source)).filter(keep);
  await Promise.all(files.map((file) => copyFile(new URL(file, source), new URL(file, target))));
  console.log(`Copied ${files.length} files to ${fileURLToPath(target)}`);
}
