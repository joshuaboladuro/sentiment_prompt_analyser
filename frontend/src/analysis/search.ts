import type { Beside } from "./beside";

const CHUNK_SIZE = 25;

/** Where a match begins unless the visitor moves the line. */
export const DEFAULT_MINIMUM = 0.3;

type Embed = (texts: string[]) => Promise<number[][]>;

export interface SearchIndex {
  messages: string[];
  /** One unit length vector per message, in the same order. */
  embeddings: number[][];
  /** The dates and groups that came with the messages, for the chat to count by. */
  beside?: Beside;
}

export interface SearchHit {
  text: string;
  /** Cosine similarity to the query, where 1 means the same meaning. */
  similarity: number;
}

/** Embeds messages a chunk at a time so progress can be shown and the worker stays responsive. */
export async function buildIndex(
  messages: string[],
  embed: Embed,
  onProgress?: (done: number) => void,
): Promise<SearchIndex> {
  const embeddings: number[][] = [];
  for (let start = 0; start < messages.length; start += CHUNK_SIZE) {
    embeddings.push(...(await embed(messages.slice(start, start + CHUNK_SIZE))));
    onProgress?.(embeddings.length);
  }
  return { messages, embeddings };
}

/** The vectors are unit length, so their dot product is the cosine of the angle between them. */
export function similarity(a: number[], b: number[]): number {
  return a.reduce((sum, value, index) => sum + value * b[index], 0);
}

/** Every message with its similarity to the query, closest first. */
export function rank(index: SearchIndex, query: number[]): SearchHit[] {
  return index.messages
    .map((text, position) => ({ text, similarity: similarity(query, index.embeddings[position]) }))
    .sort((a, b) => b.similarity - a.similarity);
}

/** The hits at or above a similarity, for counting how many messages are about the query. */
export function atLeast(hits: SearchHit[], minimum: number): SearchHit[] {
  return hits.filter((hit) => hit.similarity >= minimum);
}
