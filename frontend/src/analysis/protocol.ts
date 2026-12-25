import type { Emotion } from "./emotions";
import type { Scores } from "./types";

export type ModelName = "sentiment" | "embeddings";

/** What each task answers with, one entry per text. */
export interface TaskOutput {
  classify: Scores[];
  emotions: Emotion[][];
  /** One unit length vector per text. */
  embed: number[][];
}

export type Task = keyof TaskOutput;

export interface AnalysisRequest {
  id: number;
  task: Task;
  texts: string[];
}

export type WorkerMessage =
  | { type: "progress"; model: ModelName; loadedBytes: number; totalBytes: number }
  | { type: "ready"; model: ModelName }
  | { type: "result"; id: number; output: TaskOutput[Task] }
  | { type: "error"; id: number; message: string }
  | { type: "load-error"; model: ModelName; message: string };
