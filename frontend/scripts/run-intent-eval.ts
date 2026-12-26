// Checks the intent the app picks against public texts that people had already sorted, with all
// seven intents on offer. Run it with: npm run eval:intent
import { parseCsv } from "../src/analysis/csv";
import { INTENT } from "../src/analysis/labels";
import type { LabelledSet } from "../src/evals/labels";
import { download, downloadComments, scoreGroup } from "./labelled";

const GITHUB = "https://raw.githubusercontent.com";
const COMPLAINTS_URL =
  "https://huggingface.co/datasets/hpe-ai/customer-complaints-test.csv/resolve/d75daa29392d931723068f056839db5ceef5f9fd/customer-complaints-test.csv";
const DIALOGUE_URL = `${GITHUB}/eusip/SILICONE-benchmark/daef3dc14340530a71b2b02d5c4f0200b104c373/dyda/test.csv`;
const SUGGESTION_URLS = [
  `${GITHUB}/Semeval2019Task9/Subtask-A/3cd21f039e94455c53f882a54d689745271e6fae/SubtaskA_EvaluationData_labeled.csv`,
  `${GITHUB}/Semeval2019Task9/Subtask-B/f54b17a3080bc489254e5843c08f6a201df87052/SubtaskB_EvaluationData_labeled.csv`,
];
/** The most text the app takes, so longer complaints are left out rather than cut short. */
const MAX_LENGTH = 2000;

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

/** Sentences from a software forum and hotel reviews that people marked as suggestions. */
async function suggestions(): Promise<string[]> {
  const files = await Promise.all(SUGGESTION_URLS.map(download));
  return files
    .flatMap(parseCsv)
    .filter(([, , marked]) => marked === "1")
    .map(([, text]) => text);
}

async function loadSets(): Promise<LabelledSet[]> {
  const spoken = await dialogue();
  const felt = await downloadComments();
  return [
    { name: "complaint", accepted: ["description of a problem"], texts: await complaints() },
    { name: "question", accepted: ["question"], texts: spoken("question") },
    // The dialogue set has one act for requests, instructions and suggestions.
    { name: "request", accepted: ["request", "suggestion"], texts: spoken("directive") },
    { name: "praise", accepted: ["praise"], texts: felt("admiration") },
    { name: "suggestion", accepted: ["suggestion"], texts: await suggestions() },
    { name: "thank you", accepted: ["thank you"], texts: felt("gratitude") },
  ];
}

async function main() {
  await scoreGroup(INTENT, await loadSets(), "src/evals/intent.json");
}

main();
