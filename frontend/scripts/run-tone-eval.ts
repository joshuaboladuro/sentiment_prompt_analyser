// Checks the tone the app picks against public comments that people had already sorted by emotion,
// with every tone on offer. Run it with: npm run eval:tone
import { TONE } from "../src/analysis/labels";
import { downloadComments, scoreGroup } from "./labelled";

async function main() {
  const felt = await downloadComments();
  const sets = [
    { name: "angry", accepted: ["angry"], texts: felt("anger") },
    { name: "excited", accepted: ["excited"], texts: felt("excitement") },
    { name: "factual", accepted: ["factual"], texts: felt("neutral") },
  ];
  await scoreGroup(TONE, sets, "src/evals/tone.json");
}

main();
