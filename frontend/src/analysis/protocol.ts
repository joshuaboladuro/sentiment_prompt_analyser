import type { Emotion } from "./emotions";
import type { Grouping } from "./grouping";
import type { LabelGroup } from "./labels";
import type { Scores } from "./types";

export type ModelName = "sentiment" | "embeddings" | "labels";

/** What each task answers with, one entry per text except for themes. */
export interface TaskOutput {
  classify: Scores[];
  emotions: Emotion[][];
  /** One unit length vector per text. */
  embed: number[][];
  /** For each group, the share of each of its labels, in the order they were asked. */
  labels: number[][][];
  themes: Grouping;
}

export type Task = keyof TaskOutput;

export interface AnalysisRequest {
  id: number;
  task: Task;
  texts: string[];
  /** Read by the labels task only. */
  groups?: LabelGroup[];
  /** Read by the themes task only, which works on embeddings and leaves texts empty. */
  vectors?: number[][];
}

/** Tells the worker to give up on a request whose answer is no longer wanted. */
export interface CancelRequest {
  cancel: number;
}

export type WorkerRequest = AnalysisRequest | CancelRequest;

export type WorkerMessage =
  | { type: "progress"; model: ModelName; loadedBytes: number; totalBytes: number }
  | { type: "ready"; model: ModelName }
  | { type: "result"; id: number; output: TaskOutput[Task] }
  | { type: "error"; id: number; message: string }
  | { type: "load-error"; model: ModelName; message: string };
