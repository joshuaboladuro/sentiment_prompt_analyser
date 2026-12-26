// Checks the emotions the app shows against the labels people gave public Reddit comments, with
// the same model files and code the browser runs. Run it with: npm run eval:emotions
import { readFile, writeFile } from "node:fs/promises";
import { scoreEmotions, type EmotionHead } from "../src/analysis/emotions";
import { macroF1, scoreNamed, type JudgedText } from "../src/evals/emotions";
import { openEmbedder } from "./embedder";

const DATASET_REVISION = "b58316bfe718ba898b4a6f332624186b17140061";
const DATASET_URL = `https://raw.githubusercontent.com/google-research/google-research/${DATASET_REVISION}/goemotions/data`;
const RESULTS_FILE = "src/evals/emotions.json";

async function downloadLines(file: string): Promise<string[]> {
  const response = await fetch(`${DATASET_URL}/${file}`);
  if (!response.ok) throw new Error(`Could not download ${file}: HTTP ${response.status}`);
  return (await response.text()).trimEnd().split("\n");
}

/** How the app used to decide, when an emotion only had to reach its own threshold. */
function byThresholdAlone(texts: JudgedText[], { thresholds }: EmotionHead): JudgedText[] {
  return texts.map(({ emotions, chosen }) => ({
    emotions: emotions.map((emotion, index) => ({
      ...emotion,
      detected: emotion.score >= thresholds[index],
    })),
    chosen,
  }));
}

async function main() {
  const labels = await downloadLines("emotions.txt");
  const rows = await downloadLines("test.tsv");
  const head: EmotionHead = JSON.parse(await readFile("public/models/emotions/head.json", "utf8"));
  const embed = await openEmbedder();

  const texts: JudgedText[] = [];
  for (const row of rows) {
    const [text, chosen] = row.split("\t");
    texts.push({
      emotions: scoreEmotions(await embed(text), head),
      chosen: chosen.split(",").map((position) => labels[Number(position)]),
    });
  }

  const { all, found } = scoreNamed(byThresholdAlone(texts, head), labels);
  const results = {
    ranOn: new Date().toISOString().slice(0, 10),
    texts: texts.length,
    macroF1: macroF1(texts, labels),
    ...scoreNamed(texts, labels),
    byThresholdAlone: { ...all, found },
  };
  await writeFile(RESULTS_FILE, `${JSON.stringify(results, null, 2)}\n`);
  console.log(JSON.stringify(results, null, 2));
}

main();
