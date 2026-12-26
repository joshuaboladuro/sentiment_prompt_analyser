// Puts a fixed list of requests to the chat and checks that it picks the right tool and quotes the
// figures it was given. The loop, prompt, tools and models are the app's own. Run it with
// MODEL_API_URL set, and MODEL_API_KEY if the provider needs one:
// npm run eval:tools -- <model id> <name to show>
import { writeFile } from "node:fs/promises";
import { EXAMPLE_REVIEWS, EXAMPLE_REVIEWS_BESIDE } from "../src/components/examples";
import requests from "../src/evals/toolRequests.json";
import { choseRight, scoreToolUse, type ToolRun } from "../src/evals/toolUse";
import { openAnalysers } from "./analysers";
import { openChat, readModel } from "./chat";

const RESULTS_FILE = "src/evals/toolUse.json";

const RETURNS_POLICY = `Customers have 30 days from delivery to send something back.
Shoes can be returned if they have only been tried on indoors. Worn shoes are not accepted.
We pay the return postage when an item is faulty or wrong. Otherwise the customer pays it.
Parcels that arrive damaged are replaced free of charge if we hear within seven days.
Gift cards cannot be returned or swapped for cash.`;

const LOADED = {
  messages: EXAMPLE_REVIEWS,
  beside: EXAMPLE_REVIEWS_BESIDE,
  documents: [{ name: "returns policy", text: RETURNS_POLICY }],
  kept: [
    { question: "What are our opening hours?", answer: "Nine to six, and ten to four on Sundays." },
    {
      question: "Who is on the holiday rota?",
      answer: "Priya covers Monday and Tom covers Friday.",
    },
    { question: "Where can customers park?", answer: "Behind the shop, free for two hours." },
    { question: "How should we greet customers?", answer: "Say hello, then let them look around." },
    { question: "What is the discount code?", answer: "SPRING, for ten percent off until May." },
  ],
};

async function main() {
  const { model, name } = readModel();
  const ask = openChat(model, await openAnalysers(LOADED));

  const runs: ToolRun[] = [];
  for (const { request, wants } of requests) {
    const run = { request, wants, ...(await ask(request)) };
    runs.push(run);
    console.log(choseRight(run) ? "right" : "wrong", JSON.stringify(run));
  }
  const results = {
    ranOn: new Date().toISOString().slice(0, 10),
    model: name,
    ...scoreToolUse(runs),
  };
  await writeFile(RESULTS_FILE, `${JSON.stringify(results, null, 2)}\n`);
  console.log(JSON.stringify(results, null, 2));
}

main();
