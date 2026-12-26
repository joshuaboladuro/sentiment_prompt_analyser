// Asks one model the study questions over and over, to see how far a score moves by chance.
// Set MODEL_API_URL, then run it with the model's id and the name to save it under:
// npm run eval:repeats -- <id> <name> <temperature the server uses>
import { writeFile } from "node:fs/promises";
import { scoreRepeats } from "../src/study/repeats";
import { QUESTIONS } from "../src/study/study";
import { runModel } from "./studyClient.mjs";

const RESULTS_FILE = "src/study/repeats.json";
const TIMES = 10;

async function main() {
  const [model, name, temperature] = process.argv.slice(2);
  if (!model || !name || !temperature) {
    throw new Error("Give a model id, a name and the temperature the server uses.");
  }

  const letters: string[] = [];
  for (let run = 1; run <= TIMES; run++) {
    letters.push((await runModel(model, QUESTIONS)).letters);
    console.log(`Run ${run}: ${letters.at(-1)}`);
  }

  const answers = QUESTIONS.map(({ answer }) => answer);
  const results = {
    ranOn: new Date().toISOString().slice(0, 10),
    name,
    temperature: Number(temperature),
    letters,
    ...scoreRepeats(letters, answers),
  };
  await writeFile(RESULTS_FILE, `${JSON.stringify(results, null, 2)}\n`);
  console.log(JSON.stringify(results, null, 2));
}

main();
