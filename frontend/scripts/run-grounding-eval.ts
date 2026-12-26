// Checks whether a model sticks to the passages, by asking it questions they answer, questions they
// only seem to answer and questions about something else. It uses the lab's own search and prompt.
// Set MODEL_API_URL, then run it with the model's id and the name to save it under:
// npm run eval:grounding -- <id> <name>
import { readFile, writeFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { askModel } from "../src/agent/gateway";
import { MAX_OUTPUT_TOKENS } from "../src/agent/limits";
import { readProvider } from "../src/agent/provider";
import { judge, scoreGrounding, type Judged, type Kind } from "../src/evals/grounding";
import { splitIntoPassages } from "../src/library/passages";
import { ANSWER_PROMPT, PASSAGES_PER_QUESTION, writePrompt } from "../src/library/question";
import { createSchema, createStore, type Store } from "../src/library/store";
import { openEmbedder, type Embed } from "./embedder";
import { downloadArticles, type Article } from "./squad";

const RESULTS_FILE = "src/evals/grounding.json";
/** Questions of each kind from each of the 35 articles. */
const PER_ARTICLE = 2;

interface Item {
  kind: Kind;
  question: string;
  passages: string[];
  /** What people gave as the answer, or nothing when the passages do not hold one. */
  accepted: string[];
}

/** Takes a few rows from all along the list, so that one paragraph does not supply them all. */
function spreadOut<Row>(rows: Row[], wanted: number): Row[] {
  return Array.from({ length: Math.min(wanted, rows.length) }, (_, index) => {
    return rows[Math.floor((index * rows.length) / wanted)];
  });
}

function pick({ paragraphs }: Article, impossible: boolean) {
  const questions = paragraphs.flatMap(({ qas }) => qas);
  return spreadOut(
    questions.filter(({ is_impossible }) => is_impossible === impossible),
    PER_ARTICLE,
  );
}

/** Loads one article as the library would and searches it for each question. */
async function pickQuestions(article: Article, other: Article, store: Store, embed: Embed) {
  const passages = article.paragraphs.flatMap(({ context }) => splitIntoPassages(context));
  const embeddings = [];
  for (const passage of passages) embeddings.push(await embed(passage));
  await store.clear();
  await store.addPassages(article.title, passages, embeddings);

  async function toItem(kind: Kind, question: string, accepted: string[] = []): Promise<Item> {
    const hits = await store.searchPassages(question, await embed(question), PASSAGES_PER_QUESTION);
    return { kind, question, passages: hits.map(({ text }) => text), accepted };
  }

  const items: Item[] = [];
  for (const { question, answers } of pick(article, false)) {
    const item = await toItem("answerable", question, [...new Set(answers.map((a) => a.text))]);
    const holdsAnswer = item.accepted.some((text) => item.passages.join("\n").includes(text));
    // How often the search misses is measured by eval:retrieval, so those are left out here.
    if (holdsAnswer) items.push(item);
  }
  for (const { question } of pick(article, true)) items.push(await toItem("tricky", question));
  for (const { question } of pick(other, false)) items.push(await toItem("elsewhere", question));
  return items;
}

async function main() {
  const [model, name] = process.argv.slice(2);
  const provider = readProvider(new Headers());
  if (!model || !name || !provider) {
    throw new Error("Set MODEL_API_URL and give a model id and a name.");
  }

  const database = await PGlite.create({ extensions: { vector } });
  await createSchema(database);
  const store = createStore(database);
  const embed = await openEmbedder();
  const items: Item[] = [];
  const articles = await downloadArticles();
  for (const [index, article] of articles.entries()) {
    items.push(...(await pickQuestions(article, articles.at(index - 1)!, store, embed)));
  }

  const judged: Judged[] = [];
  for (const item of items) {
    const prompt = writePrompt(item.question, item.passages, []);
    const { content } = await askModel(
      {
        model,
        system: ANSWER_PROMPT,
        messages: [{ role: "user", content: [{ type: "text", text: prompt }] }],
        maxTokens: MAX_OUTPUT_TOKENS,
      },
      provider,
    );
    const answer = content
      .flatMap((block) => (block.type === "text" ? [block.text] : []))
      .join(" ");
    const outcome = judge(answer, item.accepted);
    judged.push({ kind: item.kind, outcome });
    console.log(JSON.stringify({ ...item, passages: undefined, answer, outcome }));
  }

  const run = { name, ...scoreGrounding(judged) };
  const saved = JSON.parse(await readFile(RESULTS_FILE, "utf8"));
  const results = {
    ranOn: new Date().toISOString().slice(0, 10),
    runs: [...saved.runs.filter((other: typeof run) => other.name !== name), run],
  };
  await writeFile(RESULTS_FILE, `${JSON.stringify(results, null, 2)}\n`);
  console.log(JSON.stringify(run, null, 2));
}

main();
