import type { ModelStatus } from "@/analysis/client";
import { megabytes } from "./ModelProgress";

/** What to show in place of a model's output while it downloads or works. */
export function waitingMessage(status: ModelStatus, model: string, working: string): string {
  if (status.phase === "error") {
    return `The ${model} model could not load. The scores above are not affected.`;
  }
  if (status.phase === "ready") return working;
  if (status.totalBytes === 0) return `Downloading the ${model} model...`;
  const progress = `${megabytes(status.loadedBytes)} of ${megabytes(status.totalBytes)} MB`;
  return `Downloading the ${model} model, ${progress}`;
}
