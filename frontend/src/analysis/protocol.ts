import type { Scores } from "./types";

export interface ClassifyRequest {
  id: number;
  texts: string[];
}

export type WorkerMessage =
  | { type: "progress"; loadedBytes: number; totalBytes: number }
  | { type: "ready" }
  | { type: "result"; id: number; scores: Scores[] }
  | { type: "error"; id?: number; message: string };
