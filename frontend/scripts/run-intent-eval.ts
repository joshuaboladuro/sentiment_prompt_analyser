// Checks the intent the app picks against public texts that people had already sorted, with all
// seven intents on offer. Run it with: npm run eval:intent
import { writeFile } from "node:fs/promises";
import { env, pipeline } from "@huggingface/transformers";
import { parseCsv } from "../src/analysis/csv";
import { INTENT, type RankedLabels } from "../src/analysis/labels";
import { averageRight, scoreIntent, type IntentSet } from "../src/evals/intent";

const GITHUB = "https://raw.githubusercontent.com";
const COMPLAINTS_URL =
  "https://huggingface.co/datasets/hpe-ai/customer-complaints-test.csv/resolve/d75daa29392d931723068f056839db5ceef5f9fd/customer-complaints-test.csv";
const DIALOGUE_URL = `${GITHUB}/eusip/SILICONE-benchmark/daef3dc14340530a71b2b02d5c4f0200b104c373/dyda/test.csv`;
const COMMENTS_URL = `${GITHUB}/google-research/google-research/b58316bfe718ba898b4a6f332624186b17140061/goemotions/data`;
const SUGGESTION_URLS = [
  `${GITHUB}/Semeval2019Task9/Subtask-A/3cd21f039e94455c53f882a54d689745271e6fae/SubtaskA_EvaluationData_labeled.csv`,
  `${GITHUB}/Semeval2019Task9/Subtask-B/f54b17a3080bc489254e5843c08f6a201df87052/SubtaskB_EvaluationData_labeled.csv`,
];
/** The most text the app takes, so longer complaints are left out rather than cut short. */
const MAX_LENGTH = 2000;
const RESULTS_FILE = "src/evals/intent.json";

async function download(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not download ${url}: HTTP ${response.status}`);
  return response.text();
}

/** Letters that people sent to a US consumer watchdog, every one of them a complaint. */
async function complaints(): Promise<string[]> {
  const [header, ...rows] = parseCsv(await download(COMPLAINTS_URL));
  const column = header.indexOf("Consumer_complaint_narrative");
  return rows.map((row) => row[column]).filter((text) => text.length <= MAX_LENGTH);
}

/** Lines of everyday conversation, by what the speaker was doing. */
async function dialogue(): Promise<(act: string) => string[]> {
  const rows = parseCsv(await download(DIALOGUE_URL)).slice(1);
  return (act) => rows.filter((row) => row[1] === act).map(([text]) => text);
}

/** Comments that people gave one emotion and no other. */
async function comments(): Promise<(emotion: string) => string[]> {
  const emotions = (await download(`${COMMENTS_URL}/emotions.txt`)).trimEnd().split("\n");
  const rows = (await download(`${COMMENTS_URL}/test.tsv`)).trimEnd().split("\n");
  return (emotion) =>
    rows
      .map((row) => row.split("\t"))
      .filter(([, chosen]) => chosen === String(emotions.indexOf(emotion)))
      .map(([text]) => text);
}

/** Sentences from a software forum and hotel reviews that people marked as suggestions. */
async function suggestions(): Promise<string[]> {
  const files = await Promise.all(SUGGESTION_URLS.map(download));
  return files
    .flatMap(parseCsv)
    .filter(([, , marked]) => marked === "1")
    .map(([, text]) => text);
}

async function loadSets(): Promise<IntentSet[]> {
  const spoken = await dialogue();
  const felt = await comments();
  return [
    { intent: "complaint", accepted: ["description of a problem"], texts: await complaints() },
    { intent: "question", accepted: ["question"], texts: spoken("question") },
    // The dialogue set has one act for requests, instructions and suggestions.
    { intent: "request", accepted: ["request", "suggestion"], texts: spoken("directive") },
    { intent: "praise", accepted: ["praise"], texts: felt("admiration") },
    { intent: "suggestion", accepted: ["suggestion"], texts: await suggestions() },
    { intent: "thank you", accepted: ["thank you"], texts: felt("gratitude") },
  ];
}

async function main() {
  env.allowRemoteModels = false;
  env.localModelPath = "public/models/";
  const label = await pipeline("zero-shot-classification", "labels", { dtype: "fp32" });

  const byIntent = [];
  for (const { texts, ...set } of await loadSets()) {
    const picked: string[] = [];
    // Some letters and lines of dialogue appear more than once.
    for (const text of new Set(texts)) {
      const ranked = await label(text, INTENT.labels, { hypothesis_template: INTENT.template });
      picked.push((ranked as RankedLabels).labels[0]);
    }
    byIntent.push(scoreIntent(set, picked));
  }

  const results = {
    ranOn: new Date().toISOString().slice(0, 10),
    labels: INTENT.labels,
    texts: byIntent.reduce((sum, { texts }) => sum + texts, 0),
    right: averageRight(byIntent),
    byIntent,
  };
  await writeFile(RESULTS_FILE, `${JSON.stringify(results, null, 2)}\n`);
  console.log(JSON.stringify(results, null, 2));
}

main();
