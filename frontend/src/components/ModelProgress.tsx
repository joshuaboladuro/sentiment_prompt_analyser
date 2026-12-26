import { ShieldCheck } from "lucide-react";
import type { ModelStatus } from "@/analysis/client";

const BYTES_IN_MB = 1_000_000;

export function megabytes(bytes: number): string {
  return (bytes / BYTES_IN_MB).toFixed(1);
}

/** How much of a model has arrived, as a whole percentage. */
export function percentLoaded(status: ModelStatus): number {
  if (status.phase !== "loading" || status.totalBytes === 0) return 0;
  return Math.floor((status.loadedBytes / status.totalBytes) * 100);
}

interface Props {
  status: ModelStatus;
  onRetry: () => void;
}

export function ModelProgress({ status, onRetry }: Props) {
  if (status.phase === "ready") {
    return (
      <p
        title="The model runs in your browser, so scoring never sends your text anywhere."
        className="flex items-center gap-1.5 px-2 text-xs text-muted"
      >
        <ShieldCheck size={18} aria-hidden className="text-emerald-700 dark:text-emerald-400" />
        <span className="sr-only">
          Model ready. It runs in your browser, so scoring never sends your text anywhere.
        </span>
      </p>
    );
  }

  if (status.phase === "error") {
    return (
      <p role="alert" className="max-w-52 text-xs text-red-700 dark:text-red-400">
        The model could not load.{" "}
        <button type="button" onClick={onRetry} className="font-medium underline">
          try again
        </button>
      </p>
    );
  }

  const known = status.totalBytes > 0;
  const percent = percentLoaded(status);

  return (
    <div className="px-2 text-xs text-muted">
      <p className="flex gap-2">
        <span className="sr-only">
          {percent === 100 ? "Starting the model" : "Downloading the model"}
        </span>
        {known ? (
          <span className="whitespace-nowrap tabular-nums md:max-lg:hidden">
            {megabytes(status.loadedBytes)} of {megabytes(status.totalBytes)} MB
          </span>
        ) : (
          <span aria-hidden className="md:max-lg:hidden">
            Loading...
          </span>
        )}
      </p>
      {/* Drawn along the foot of the header, so nothing moves when the download ends. */}
      <div
        role="progressbar"
        aria-label="Model download"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="absolute inset-x-0 -bottom-px h-0.5"
      >
        <div
          className="h-full bg-accent transition-[width] duration-200"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
