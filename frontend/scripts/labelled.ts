import { writeFile } from "node:fs/promises";
import type { LabelGroup } from "../src/analysis/labels";
import { averageRight, scoreSet, type LabelledSet } from "../src/evals/labels";
import { openLabeller } from "./labeller";

const COMMENTS_URL =
  "https://raw.githubusercontent.com/google-research/google-research/b58316bfe718ba898b4a6f332624186b17140061/goemotions/data";

export async function download(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not download ${url}: HTTP ${response.status}`);
  return response.text();
}

/** Reddit comments that people gave one emotion and no other. */
export async function downloadComments(): Promise<(emotion: string) => string[]> {
  const emotions = (await download(`${COMMENTS_URL}/emotions.txt`)).trimEnd().split("\n");
  const rows = (await download(`${COMMENTS_URL}/test.tsv`)).trimEnd().split("\n");
  return (emotion) =>
    rows
      .map((row) => row.split("\t"))
      .filter(([, chosen]) => chosen === String(emotions.indexOf(emotion)))
      .map(([text]) => text);
}

/** Labels every set with the app's own model and all the labels of a group, and saves the result. */
export async function scoreGroup(group: LabelGroup, sets: LabelledSet[], resultsFile: string) {
  const label = await openLabeller();

  const scores = [];
  for (const { texts, ...set } of sets) {
    const picked: string[] = [];
    // Some letters and lines of dialogue appear more than once.
    for (const text of new Set(texts)) {
      const [[shares]] = await label([text], [group]);
      picked.push(group.labels[shares.indexOf(Math.max(...shares))]);
    }
    scores.push(scoreSet(set, picked));
  }

  const results = {
    ranOn: new Date().toISOString().slice(0, 10),
    labels: group.labels,
    texts: scores.reduce((sum, { texts }) => sum + texts, 0),
    right: averageRight(scores),
    sets: scores,
  };
  await writeFile(resultsFile, `${JSON.stringify(results, null, 2)}\n`);
  console.log(JSON.stringify(results, null, 2));
}
