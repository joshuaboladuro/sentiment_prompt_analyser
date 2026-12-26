// Checks whether the library finds the passage that holds the answer, using the app's own
// splitting, embedding model and database. Run it with: npm run eval:retrieval
import { writeFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { env, pipeline } from "@huggingface/transformers";
import { rank } from "../src/analysis/search";
import { DEEPEST, firstRight, scoreRanks } from "../src/evals/retrieval";
import { splitIntoPassages } from "../src/library/passages";
import { createSchema, createStore, type Store } from "../src/library/store";
import { MAX_PASSAGES } from "../src/library/useLibrary";

const DATASET_REVISION = "eee5fdbf62f8613a7812b03419e6b29617b74fd1";
const DATASET_URL = `https://raw.githubusercontent.com/rajpurkar/SQuAD-explorer/${DATASET_REVISION}/dataset/dev-v2.0.json`;
const RESULTS_FILE = "src/evals/retrieval.json";

type Embed = (text: string) => Promise<number[]>;

interface Article {
  title: string;
  paragraphs: {
    context: string;
    qas: { question: string; is_impossible: boolean; answers: { text: string }[] }[];
  }[];
}

interface LabelledDocument {
  title: string;
  passages: string[];
  embeddings: number[][];
  questions: { text: string; embedding: number[]; right: Set<string> }[];
}

async function openEmbedder(): Promise<Embed> {
  env.allowRemoteModels = false;
  env.localModelPath = "public/models/";
  const extract = await pipeline("feature-extraction", "embeddings", { dtype: "q8" });
  return async (text) => {
    const embedding = await extract(text, { pooling: "mean", normalize: true });
    return (embedding.tolist() as number[][])[0];
  };
}

/** A passage is right when it comes from the question's own paragraph and holds one of its answers. */
async function label({ title, paragraphs }: Article, embed: Embed): Promise<LabelledDocument> {
  const document: LabelledDocument = { title, passages: [], embeddings: [], questions: [] };
  for (const { context, qas } of paragraphs) {
    const passages = splitIntoPassages(context);
    for (const passage of passages) {
      document.passages.push(passage);
      document.embeddings.push(await embed(passage));
    }
    for (const { question, answers } of qas.filter((qa) => !qa.is_impossible)) {
      const holdsAnswer = (passage: string) => answers.some(({ text }) => passage.includes(text));
      const text = question.trim();
      document.questions.push({
        text,
        embedding: await embed(text),
        right: new Set(passages.filter(holdsAnswer)),
      });
    }
  }
  return document;
}

/** Puts the documents in one library and asks every question about any of them. */
async function rankQuestions(store: Store, documents: LabelledDocument[]) {
  await store.clear();
  for (const { title, passages, embeddings } of documents) {
    await store.addPassages(title, passages, embeddings);
  }
  const index = {
    messages: documents.flatMap(({ passages }) => passages),
    embeddings: documents.flatMap(({ embeddings }) => embeddings),
  };

  const meaningOnly: (number | null)[] = [];
  const meaningAndWords: (number | null)[] = [];
  for (const { text, embedding, right } of documents.flatMap(({ questions }) => questions)) {
    const byMeaning = rank(index, embedding);
    const byBoth = await store.searchPassages(text, embedding, DEEPEST);
    meaningOnly.push(
      firstRight(
        byMeaning.map((hit) => hit.text),
        right,
      ),
    );
    meaningAndWords.push(
      firstRight(
        byBoth.map((hit) => hit.text),
        right,
      ),
    );
  }
  return { meaningOnly, meaningAndWords };
}

/** The documents that fit in one library, taken in the order the dataset lists them. */
function fillLibrary(documents: LabelledDocument[]): LabelledDocument[] {
  let total = 0;
  return documents.filter(({ passages }) => {
    if (total + passages.length > MAX_PASSAGES) return false;
    total += passages.length;
    return true;
  });
}

async function main() {
  const response = await fetch(DATASET_URL);
  if (!response.ok) throw new Error(`Could not download the questions: HTTP ${response.status}`);
  const { data } = (await response.json()) as { data: Article[] };

  const embed = await openEmbedder();
  const documents: LabelledDocument[] = [];
  for (const article of data) documents.push(await label(article, embed));

  const database = await PGlite.create({ extensions: { vector } });
  await createSchema(database);
  const store = createStore(database);

  const alone = [];
  for (const document of documents) alone.push(await rankQuestions(store, [document]));
  const together = fillLibrary(documents);
  const full = await rankQuestions(store, together);

  const passageCount = (list: LabelledDocument[]) =>
    list.reduce((sum, { passages }) => sum + passages.length, 0);
  const results = {
    ranOn: new Date().toISOString().slice(0, 10),
    oneDocument: {
      documents: documents.length,
      passages: Math.round(passageCount(documents) / documents.length),
      questions: alone.flatMap(({ meaningOnly }) => meaningOnly).length,
      meaningOnly: scoreRanks(alone.flatMap(({ meaningOnly }) => meaningOnly)),
      meaningAndWords: scoreRanks(alone.flatMap(({ meaningAndWords }) => meaningAndWords)),
    },
    fullLibrary: {
      documents: together.length,
      passages: passageCount(together),
      questions: full.meaningOnly.length,
      meaningOnly: scoreRanks(full.meaningOnly),
      meaningAndWords: scoreRanks(full.meaningAndWords),
    },
  };
  await writeFile(RESULTS_FILE, `${JSON.stringify(results, null, 2)}\n`);
  console.log(JSON.stringify(results, null, 2));
}

main();
