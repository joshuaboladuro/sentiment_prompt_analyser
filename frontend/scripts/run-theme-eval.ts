// Checks whether the themes in a batch match the topics people gave the messages, and whether
// choosing how finely to split each batch beats one fixed line. Run it with: npm run eval:themes
import { writeFile } from "node:fs/promises";
import { groupsAtEachLine, similarityTable } from "../src/analysis/clustering";
import { parseCsv } from "../src/analysis/csv";
import { findThemes, MIN_THEME_SIZE, type Theme } from "../src/analysis/themes";
import { scoreThemes, type GroupedBatch } from "../src/evals/themes";
import { openEmbedder, type Embed } from "./embedder";

const CLINC_REVISION = "828f8093932c8fe6ca7936c3d2e52903b1c523de";
const CLINC_URL = `https://raw.githubusercontent.com/clinc/oos-eval/${CLINC_REVISION}/data`;
const BANKING_REVISION = "57ec275d8078af65b7731c2a98be812d844a6d6b";
const BANKING_URL = `https://raw.githubusercontent.com/PolyAI-LDN/task-specific-datasets/${BANKING_REVISION}/banking_data/test.csv`;
const RESULTS_FILE = "src/evals/themes.json";

const BATCHES = 200;
const TOPICS_PER_BATCH = { fewest: 3, most: 12 };
const MESSAGES_PER_TOPIC = { fewest: 3, most: 20 };
/** The one line every batch used to be held to. */
const FORMER_LINE = 0.3;

async function download(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not download ${url}: HTTP ${response.status}`);
  return response.text();
}

/** A fixed sequence of random numbers from 0 to 1, so every run draws the same batches. */
function randomNumbers(seed: number): () => number {
  let state = seed;
  return () => (state = (state * 48271) % 2147483647) / 2147483647;
}

function draw<T>(items: T[], count: number, random: () => number): T[] {
  const left = [...items];
  return Array.from({ length: Math.min(count, left.length) }, () =>
    left.splice(Math.floor(random() * left.length), 1),
  ).flat();
}

const between = ({ fewest, most }: { fewest: number; most: number }, random: () => number) =>
  fewest + Math.floor(random() * (most - fewest + 1));

function oneLineThemes(embeddings: number[][]): Theme[] {
  const [groups] = groupsAtEachLine(similarityTable(embeddings), embeddings.length, [FORMER_LINE]);
  return groups.filter((group) => group.length >= MIN_THEME_SIZE).map((members) => ({ members }));
}

type Labelled = [text: string, topic: string][];
type EmbeddingsByTopic = Map<string, number[][]>;

async function embedByTopic(messages: Labelled, embed: Embed): Promise<EmbeddingsByTopic> {
  const byTopic: EmbeddingsByTopic = new Map();
  for (const [text, topic] of messages) {
    if (!byTopic.has(topic)) byTopic.set(topic, []);
    byTopic.get(topic)!.push(await embed(text));
  }
  return byTopic;
}

/** Groups the same batches both ways. The batches draw their topics from each pool in turn. */
function compareOn(pools: string[][], byTopic: EmbeddingsByTopic) {
  const random = randomNumbers(2026);
  const oneLine: GroupedBatch[] = [];
  const chosenLine: GroupedBatch[] = [];
  for (let batch = 0; batch < BATCHES; batch++) {
    const pool = pools[batch % pools.length];
    const messages = draw(pool, between(TOPICS_PER_BATCH, random), random).flatMap((topic) =>
      draw(byTopic.get(topic)!, between(MESSAGES_PER_TOPIC, random), random).map((embedding) => ({
        topic,
        embedding,
      })),
    );
    const topics = messages.map(({ topic }) => topic);
    const embeddings = messages.map(({ embedding }) => embedding);
    oneLine.push({ topics, themes: oneLineThemes(embeddings) });
    chosenLine.push({ topics, themes: findThemes(embeddings) });
  }
  return { oneLine: scoreThemes(oneLine), chosenLine: scoreThemes(chosenLine) };
}

async function readClinc() {
  const { test }: { test: Labelled } = JSON.parse(await download(`${CLINC_URL}/data_full.json`));
  const subjects: Record<string, string[]> = JSON.parse(
    await download(`${CLINC_URL}/domains.json`),
  );
  return { messages: test, subjects: Object.values(subjects) };
}

/** Every other topic, because the rest were used to decide when a batch is split more finely. */
async function readBanking(): Promise<Labelled> {
  const [, ...rows] = parseCsv(await download(BANKING_URL));
  const topics = [...new Set(rows.map(([, topic]) => topic))].sort();
  const kept = new Set(topics.filter((_, index) => index % 2 === 1));
  return rows.filter(([, topic]) => kept.has(topic)).map(([text, topic]) => [text.trim(), topic]);
}

async function main() {
  const embed = await openEmbedder();
  const clinc = await readClinc();
  const clincByTopic = await embedByTopic(clinc.messages, embed);
  const bankingByTopic = await embedByTopic(await readBanking(), embed);

  const results = {
    ranOn: new Date().toISOString().slice(0, 10),
    batches: BATCHES,
    anySubjects: compareOn([[...clincByTopic.keys()]], clincByTopic),
    oneSubject: compareOn(clinc.subjects, clincByTopic),
    oneBank: compareOn([[...bankingByTopic.keys()]], bankingByTopic),
  };
  await writeFile(RESULTS_FILE, `${JSON.stringify(results, null, 2)}\n`);
  console.log(JSON.stringify(results, null, 2));
}

main();
