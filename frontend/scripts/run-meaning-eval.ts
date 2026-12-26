// Checks the "meaning kept" figure against how alike people said two sentences were, and how often
// opposites slip past it. Run it with: npm run eval:meaning
import { writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { similarity } from "../src/analysis/search";
import {
  rankCorrelation,
  ratingByCloseness,
  scorePairs,
  type JudgedPair,
  type RatedPair,
} from "../src/evals/meaning";
import { openEmbedder } from "./embedder";

const STS_URL =
  "https://huggingface.co/datasets/mteb/stsbenchmark-sts/resolve/96943a16ea6a35129e253c659081cb59daf81b30/test.jsonl.gz";
const SICK_URL =
  "https://raw.githubusercontent.com/brmson/dataset-sts/e1d3375f5b3bc24f21aa4e46f96eb379e9fc1081/data/sts/sick2014/SICK_test_annotated.txt";
const RESULTS_FILE = "src/evals/meaning.json";

interface StsRow {
  sentence1: string;
  sentence2: string;
  score: number;
}

async function download(url: string): Promise<Buffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not download ${url}: HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

const toLines = (file: Buffer) => file.toString("utf8").trim().split("\n");

async function main() {
  const embed = await openEmbedder();
  const closeness = async (first: string, second: string) =>
    similarity(await embed(first), await embed(second));

  const rated: RatedPair[] = [];
  for (const line of toLines(gunzipSync(await download(STS_URL)))) {
    const { sentence1, sentence2, score }: StsRow = JSON.parse(line);
    rated.push({ closeness: await closeness(sentence1, sentence2), rating: score });
  }

  const judged: Record<string, JudgedPair[]> = { ENTAILMENT: [], NEUTRAL: [], CONTRADICTION: [] };
  for (const line of toLines(await download(SICK_URL)).slice(1)) {
    const [, first, second, , judgement] = line.trim().split("\t");
    judged[judgement].push({ first, second, closeness: await closeness(first, second) });
  }

  const results = {
    ranOn: new Date().toISOString().slice(0, 10),
    pairs: rated.length,
    correlation: rankCorrelation(rated),
    byCloseness: ratingByCloseness(rated),
    samePoint: scorePairs(judged.ENTAILMENT),
    opposite: scorePairs(judged.CONTRADICTION),
  };
  await writeFile(RESULTS_FILE, `${JSON.stringify(results, null, 2)}\n`);
  console.log(JSON.stringify(results, null, 2));
}

main();
