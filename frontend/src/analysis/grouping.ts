import { projectToPlane, type Projection } from "./projection";
import { findThemes, type Theme } from "./themes";

export interface Grouping {
  themes: Theme[];
  /** Where each message lands on the message map. */
  projection: Projection;
}

/** Everything the Themes block needs from the embeddings of a batch. */
export function groupByMeaning(embeddings: number[][]): Grouping {
  return { themes: findThemes(embeddings), projection: projectToPlane(embeddings) };
}
