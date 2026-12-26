// Puts every study question to every model and writes src/study/results.json.
// Run it with MODEL_API_URL and MODEL_API_KEY set: npm run study
import { readFile, writeFile } from "node:fs/promises";
import { runModel } from "./studyClient.mjs";

const FOLDER = new URL("../src/study/", import.meta.url);

const read = async (name) => JSON.parse(await readFile(new URL(name, FOLDER), "utf8"));
const [questions, models] = await Promise.all([read("questions.json"), read("models.json")]);

const runs = [];
for (const { id, name } of models) {
  runs.push(await runModel(id, questions));
  console.log(`${name} answered ${questions.length} questions`);
}
const results = { ranOn: new Date().toISOString().slice(0, 10), runs };
await writeFile(new URL("results.json", FOLDER), `${JSON.stringify(results, null, 2)}\n`);
