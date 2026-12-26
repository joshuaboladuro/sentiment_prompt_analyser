// Checks whether the Compare tab notices that two versions of a message say different things, on
// public pairs, and whether the label model is better at it than closeness in meaning.
// Run it with: npm run eval:claim
import { writeFile } from "node:fs/promises";
import { FOLLOWS_FROM, sameClaim } from "../src/analysis/claim";
import { similarity } from "../src/analysis/search";
import { average, shareBelow, summarisePairs } from "../src/evals/claim";
import { rounded } from "../src/evals/rounded";
import { openEmbedder } from "./embedder";
import { openLabeller } from "./labeller";

const CANNOT =
  "https://raw.githubusercontent.com/dmlls/cannot-dataset/3b94fb51fcf8e642ea28cdc065805d1d3da3247f";
const OPPOSITES_URL = `${CANNOT}/cannot-dataset/cannot_dataset_v1.1.tsv`;
const DOUBLE_NEGATIVES_URL = `${CANNOT}/datasets/antonym-substitution/original/SemAntoNeg_v1.0.json`;
const REWRITES_URL = `https://huggingface.co/datasets/s-nlp/paradetox/resolve/958b799a4c3a7c16463632465aaaa8ad083235a8/train.tsv`;

const RESULTS_FILE = "src/evals/claim.json";
/** The two largest sets are thinned out evenly, so a run takes minutes and not an hour. */
const PAIRS_WANTED = 5000;

interface Choice {
  input: string;
  sentences: string[];
  label: number;
}

async function download(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not download ${url}: HTTP ${response.status}`);
  return response.text();
}

const toLines = (file: string) => file.trim().split("\n");
const toRows = (file: string) =>
  toLines(file)
    .slice(1)
    .map((line) => line.split("\t"));

function thinOut<T>(items: T[]): T[] {
  const step = Math.max(1, items.length / PAIRS_WANTED);
  return Array.from(
    { length: Math.min(items.length, PAIRS_WANTED) },
    (_, index) => items[Math.floor(index * step)],
  );
}

/** The dataset lists most pairs twice, once each way round. */
function withoutMirrors(rows: string[][]): string[][] {
  const seen = new Set<string>();
  return rows.filter(([first, second]) => {
    const key = [first, second].sort().join("\t");
    return !seen.has(key) && seen.add(key);
  });
}

type Measure = (first: string, second: string) => Promise<number>;

interface Measures {
  closeness: Measure;
  claim: Measure;
}

async function measureAll(pairs: string[][], measure: Measure): Promise<number[]> {
  const scores = [];
  for (const [first, second] of pairs) scores.push(await measure(first, second));
  return scores;
}

/** Sentences beside a paraphrase, or beside the same sentence turned into its opposite. */
async function judgeOpposites({ closeness, claim }: Measures) {
  const rows = thinOut(withoutMirrors(toRows(await download(OPPOSITES_URL))));
  const judged = (scores: number[]) =>
    scores.map((score, index) => ({ score, same: rows[index][2] === "0" }));
  const byCloseness = judged(await measureAll(rows, closeness));
  const byClaim = judged(await measureAll(rows, claim));
  const claimScores = (same: boolean) =>
    byClaim.filter((pair) => pair.same === same).map(({ score }) => score);

  return {
    pairs: rows.length,
    opposite: claimScores(false).length,
    closeness: summarisePairs(byCloseness),
    claim: {
      ...summarisePairs(byClaim),
      caught: shareBelow(claimScores(false), FOLLOWS_FROM),
      falseAlarms: shareBelow(claimScores(true), FOLLOWS_FROM),
    },
  };
}

/** "You're not fat" beside "You're not thin", "You're fat" and "You're thin": which one agrees? */
async function judgeDoubleNegatives({ closeness, claim }: Measures) {
  const choices = toLines(await download(DOUBLE_NEGATIVES_URL)).map((line): Choice =>
    JSON.parse(line),
  );
  const pickedRight = async (measure: Measure) => {
    let right = 0;
    for (const { input, sentences, label } of choices) {
      const scores = await measureAll(
        sentences.map((sentence) => [input, sentence]),
        measure,
      );
      if (scores.indexOf(Math.max(...scores)) === label) right++;
    }
    return rounded(right / choices.length);
  };

  return {
    questions: choices.length,
    closeness: await pickedRight(closeness),
    claim: await pickedRight(claim),
  };
}

/** Rude messages beside polite rewrites that people checked still mean the same. */
async function judgeRewrites({ closeness, claim }: Measures) {
  const rows = toRows(await download(REWRITES_URL)).filter((row) => row.length === 2);
  const pairs = thinOut(rows);
  return {
    pairs: pairs.length,
    averageCloseness: average(await measureAll(pairs, closeness)),
    flagged: shareBelow(await measureAll(pairs, claim), FOLLOWS_FROM),
  };
}

async function main() {
  const embed = await openEmbedder();
  const shareLabels = await openLabeller();
  const measures: Measures = {
    closeness: async (first, second) => similarity(await embed(first), await embed(second)),
    claim: (first, second) => sameClaim(first, second, shareLabels),
  };

  const results = {
    ranOn: new Date().toISOString().slice(0, 10),
    opposites: await judgeOpposites(measures),
    doubleNegatives: await judgeDoubleNegatives(measures),
    rewrites: await judgeRewrites(measures),
  };
  await writeFile(RESULTS_FILE, `${JSON.stringify(results, null, 2)}\n`);
  console.log(JSON.stringify(results, null, 2));
}

main();
