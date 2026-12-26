import type { ModelStatus } from "@/analysis/client";

const BYTES_IN_MB = 1_000_000;

export function megabytes(bytes: number): string {
  return (bytes / BYTES_IN_MB).toFixed(1);
}

interface Props {
  status: ModelStatus;
  onRetry: () => void;
}

export function ModelProgress({ status, onRetry }: Props) {
  if (status.phase === "ready") {
    return (
      <p className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <span className="h-2 w-2 shrink-0 rounded-full bg-positive" aria-hidden />
        Model ready. It runs in your browser, so scoring never sends your text anywhere.
      </p>
    );
  }

  if (status.phase === "error") {
    return (
      <p role="alert" className="text-xs text-red-700 dark:text-red-400">
        The model could not load. Check your connection, then{" "}
        <button type="button" onClick={onRetry} className="font-medium underline">
          try again
        </button>
        .
      </p>
    );
  }

  const known = status.totalBytes > 0;
  const downloaded = known && status.loadedBytes === status.totalBytes;
  const percent = known ? Math.round((status.loadedBytes / status.totalBytes) * 100) : 0;

  return (
    <div className="text-xs text-zinc-500 dark:text-zinc-400">
      <p className="flex justify-between gap-3">
        <span>{downloaded ? "Starting the model" : "Downloading the model to your browser"}</span>
        {known && (
          <span className="tabular-nums">
            {megabytes(status.loadedBytes)} of {megabytes(status.totalBytes)} MB
          </span>
        )}
      </p>
      <div
        role="progressbar"
        aria-label="Model download"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
      >
        <div
          className="h-full rounded-full bg-zinc-900 transition-[width] duration-200 dark:bg-zinc-100"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
