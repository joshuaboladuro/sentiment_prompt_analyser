// Checks the "backed" count in the Model lab against answers that people marked by hand, and
// against counting by closeness in meaning instead. Run it with: npm run eval:backed
import { writeFile } from "node:fs/promises";
import { similarity } from "../src/analysis/search";
import { markSentences, scoreFlags, type Span } from "../src/evals/backed";
import { splitIntoPassages } from "../src/library/passages";
import { BACKED_FROM, wordShare } from "../src/library/support";
import { openEmbedder } from "./embedder";

const DATASET_REVISION = "c103204b9ce28d6bbad859304bf30de72b8ed8fe";
const DATASET_URL = `https://raw.githubusercontent.com/ParticleMedia/RAGTruth/${DATASET_REVISION}/dataset`;
const RESULTS_FILE = "src/evals/backed.json";
const PASSAGE_HEADING = /passage \d+:/;
/** These answers cite in words, like (Passage 2) or passages 1 and 3, where the lab uses brackets. */
const CITATION = /\(?\bpassages? \d+(?:(?:,| and|, and| &) (?:passage )?\d+)*\)?/gi;

interface Source {
  source_id: string;
  task_type: string;
  source_info: { passages: string };
}

interface Answer {
  source_id: string;
  model: string;
  split: "train" | "test";
  quality: string;
  labels: Span[];
  response: string;
}

async function download<Row>(file: string): Promise<Row[]> {
  const response = await fetch(`${DATASET_URL}/${file}`);
  if (!response.ok) throw new Error(`Could not download ${file}: HTTP ${response.status}`);
  const lines = (await response.text()).trim().split("\n");
  return lines.map((line) => JSON.parse(line));
}

/** Blanks the citations but keeps the length, so people's marks still point at the right letters. */
const hideCitations = (answer: string) =>
  answer.replace(CITATION, (citation) => " ".repeat(citation.length));

async function main() {
  const sources = await download<Source>("source_info.jsonl");
  const passagesOf = new Map(
    sources
      .filter((source) => source.task_type === "QA")
      .map(({ source_id, source_info }) => [
        source_id,
        source_info.passages.split(PASSAGE_HEADING).flatMap(splitIntoPassages),
      ]),
  );
  // The other split was used to choose the way of counting, so it says nothing new here.
  const answers = (await download<Answer>("response.jsonl")).filter(
    ({ source_id, split, quality }) =>
      passagesOf.has(source_id) && split === "test" && quality === "good",
  );

  const embed = await openEmbedder();
  const byWords = [];
  const byMeaning = [];
  for (const { source_id, response, labels } of answers) {
    const passages = passagesOf.get(source_id)!;
    const vectors = await Promise.all(passages.map(embed));
    for (const { text, madeUp } of markSentences(hideCitations(response), labels)) {
      const vector = await embed(text);
      const closest = Math.max(...vectors.map((passage) => similarity(vector, passage)));
      byWords.push({ madeUp, flagged: wordShare(text, passages) < BACKED_FROM });
      byMeaning.push({ madeUp, flagged: closest < BACKED_FROM });
    }
  }

  const results = {
    ranOn: new Date().toISOString().slice(0, 10),
    answers: answers.length,
    models: new Set(answers.map(({ model }) => model)).size,
    sentences: byWords.length,
    madeUp: byWords.filter(({ madeUp }) => madeUp).length,
    byWords: scoreFlags(byWords),
    byMeaning: scoreFlags(byMeaning),
  };
  await writeFile(RESULTS_FILE, `${JSON.stringify(results, null, 2)}\n`);
  console.log(JSON.stringify(results, null, 2));
}

main();
