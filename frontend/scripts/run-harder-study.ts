// Asks one model the harder questions, once for each order of the options, and saves its answers
// beside the other models'. Set MODEL_API_URL, then run it with an id from harder/models.json:
// npm run study:harder -- <id>
import { readFile, writeFile } from "node:fs/promises";
import { HARDER_QUESTIONS, moveOptions, ORDERS } from "../src/study/harder";
import { runModel } from "./studyClient.mjs";

const RESULTS_FILE = "src/study/harder/results.json";

async function main() {
  const [model] = process.argv.slice(2);
  if (!model) throw new Error("Give a model id.");

  const letters: string[] = [];
  for (const moved of ORDERS) {
    const questions = HARDER_QUESTIONS.map((question) => moveOptions(question, moved));
    letters.push((await runModel(model, questions)).letters);
    console.log(`${model}: ${letters.at(-1)}`);
  }

  const { runs } = JSON.parse(await readFile(RESULTS_FILE, "utf8"));
  const others = runs.filter((run: { model: string }) => run.model !== model);
  const results = {
    ranOn: new Date().toISOString().slice(0, 10),
    runs: [...others, { model, letters }],
  };
  await writeFile(RESULTS_FILE, `${JSON.stringify(results, null, 2)}\n`);
}

main();
