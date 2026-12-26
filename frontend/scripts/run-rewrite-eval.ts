// Asks the chat to make negative comments kinder and measures what it wrote with the app's own
// models. Run it with MODEL_API_URL set, and MODEL_API_KEY if the provider needs one:
// npm run eval:rewrites -- <model id> <name to show>
import { writeFile } from "node:fs/promises";
import { ANSWER_CHECK_ID } from "../src/agent/runAgent";
import type { Analysers } from "../src/agent/runTool";
import { FOLLOWS_FROM, sameClaim } from "../src/analysis/claim";
import { similarity } from "../src/analysis/search";
import { scoreRewrites, type Rewrite } from "../src/evals/rewrites";
import { openAnalysers } from "./analysers";
import { openChat, readModel } from "./chat";
import { downloadComments } from "./labelled";

const RESULTS_FILE = "src/evals/rewrites.json";
/** The first ones were read while the prompt was being written, so they are not in the test. */
const SEEN = 20;
const MESSAGES = 40;
/** Long enough to have a point to keep. */
const SHORTEST = 40;

/** Comments that people marked only as disappointed or annoyed and the app also reads as mostly negative. */
async function negativeComments({ classify }: Analysers): Promise<string[]> {
  const felt = await downloadComments();
  const comments = [...felt("disappointment"), ...felt("annoyance")];
  const long = comments.filter((text) => text.length >= SHORTEST);
  const scores = await classify(long);
  return long.filter((_, index) => scores[index].negative > 0.5).slice(SEEN, SEEN + MESSAGES);
}

async function measure(
  before: string,
  after: string,
  { classify, embed, shareLabels }: Analysers,
): Promise<Omit<Rewrite, "changed">> {
  const [scoresBefore, scoresAfter] = await classify([before, after]);
  const [vectorBefore, vectorAfter] = await embed([before, after]);
  return {
    before: scoresBefore,
    after: scoresAfter,
    closeness: similarity(vectorBefore, vectorAfter),
    sameClaim: await sameClaim(before, after, shareLabels),
  };
}

async function main() {
  const { model, name } = readModel();
  const analysers = await openAnalysers({ messages: [], documents: [], kept: [] });
  const ask = openChat(model, analysers);

  const attempts: (Rewrite | null)[] = [];
  for (const message of await negativeComments(analysers)) {
    const { steps, answer } = await ask(
      `Rewrite this so it sounds kinder but makes the same point: "${message}"`,
    );
    const last = steps.findLast(({ tool }) => tool === "compare");
    const after = last?.input.after;
    const attempt =
      last && typeof after === "string"
        ? {
            ...(await measure(message, after, analysers)),
            changed: last.id === ANSWER_CHECK_ID,
          }
        : null;
    attempts.push(attempt);
    console.log(JSON.stringify({ message, rewrite: after, answer, attempt }));
  }

  const results = {
    ranOn: new Date().toISOString().slice(0, 10),
    model: name,
    ...scoreRewrites(attempts, FOLLOWS_FROM),
  };
  await writeFile(RESULTS_FILE, `${JSON.stringify(results, null, 2)}\n`);
  console.log(JSON.stringify(results, null, 2));
}

main();
