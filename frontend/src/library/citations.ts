/** Passage numbers in square brackets after a sentence, like [2] or [1, 3]. */
const CITATION = /\s*\[(\d+(?:\s*,\s*\d+)*)\]/g;

/** The passage numbers an answer points to, lowest first, each once. */
export function citedPassages(answer: string): number[] {
  const numbers = [...answer.matchAll(CITATION)].flatMap(([, list]) => list.split(",").map(Number));
  return [...new Set(numbers)].sort((a, b) => a - b);
}

export function withoutCitations(answer: string): string {
  return answer.replace(CITATION, "");
}

/** Some models cite in brackets of their own, like 【1】 or 【2†source】. */
export function plainCitations(answer: string): string {
  return answer.replace(/\s*【(\d+(?:\s*,\s*\d+)*)[^】]*】/g, " [$1]");
}
