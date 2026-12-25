import type { ModelStatus } from "@/analysis/client";

const BYTES_IN_MB = 1_000_000;

function megabytes(bytes: number): string {
  return (bytes / BYTES_IN_MB).toFixed(1);
}

export function ModelStatusLine({ status }: { status: ModelStatus }) {
  if (status.phase === "ready") {
    return <span>Model ready. It runs in your browser, so your text never leaves this device.</span>;
  }
  if (status.phase === "error") {
    return <span role="alert">The model could not load. Refresh the page to try again.</span>;
  }
  if (status.totalBytes === 0) {
    return <span>Loading the model…</span>;
  }
  return (
    <span>
      Loading the model: {megabytes(status.loadedBytes)} of {megabytes(status.totalBytes)} MB
    </span>
  );
}
