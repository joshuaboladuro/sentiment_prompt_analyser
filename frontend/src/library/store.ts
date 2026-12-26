/** The part of PGlite the store uses, so tests can hand over an in memory database. */
export interface Database {
  exec(sql: string): Promise<unknown>;
  query<Row>(sql: string, values?: unknown[]): Promise<{ rows: Row[] }>;
}

export interface Source {
  name: string;
  passages: number;
}

export interface Passage {
  source: string;
  text: string;
  embedding: number[];
}

export interface PassageHit extends Passage {
  similarity: number;
}

export interface Memory {
  id: number;
  question: string;
  answer: string;
}

export interface MemoryHit extends Memory {
  similarity: number;
}

export interface RaceEntry {
  model: string;
  milliseconds: number;
  dollars: number;
  sentences: number;
  backed: number;
}

export interface Standing {
  model: string;
  races: number;
  wins: number;
  milliseconds: number;
  dollars: number;
  /** Share of all the model's sentences that were backed, or null when it wrote none. */
  backedShare: number | null;
}

const SCHEMA = `
  CREATE EXTENSION IF NOT EXISTS vector;
  CREATE TABLE IF NOT EXISTS passages (
    id serial PRIMARY KEY,
    source text NOT NULL,
    text text NOT NULL,
    embedding vector(384) NOT NULL
  );
  ALTER TABLE passages ADD COLUMN IF NOT EXISTS
    words tsvector GENERATED ALWAYS AS (to_tsvector('english', text)) STORED;
  CREATE INDEX IF NOT EXISTS passages_by_meaning
    ON passages USING hnsw (embedding vector_cosine_ops);
  CREATE INDEX IF NOT EXISTS passages_by_words ON passages USING gin (words);
  CREATE TABLE IF NOT EXISTS memories (
    id serial PRIMARY KEY,
    question text NOT NULL,
    answer text NOT NULL,
    embedding vector(384) NOT NULL
  );
  CREATE INDEX IF NOT EXISTS memories_by_meaning
    ON memories USING hnsw (embedding vector_cosine_ops);
  CREATE TABLE IF NOT EXISTS race_entries (
    id serial PRIMARY KEY,
    model text NOT NULL,
    milliseconds real NOT NULL,
    dollars double precision NOT NULL,
    sentences integer NOT NULL,
    backed integer NOT NULL,
    won boolean NOT NULL DEFAULT false
  );
`;

/** How many passages each way of searching puts forward. */
const CANDIDATES = 40;
/** From the paper that introduced reciprocal rank fusion. It stops a single first place deciding the order. */
const FUSION_OFFSET = 60;

/**
 * Ranks the passages by meaning and by shared words, then adds the two rankings up. Meaning finds
 * a passage that is worded differently, words find the exact name or number that meaning blurs.
 */
const SEARCH = `
  WITH question AS (
    SELECT replace(plainto_tsquery('english', $1)::text, '&', '|')::tsquery AS words
  ),
  by_meaning AS (
    SELECT id, row_number() OVER () AS place
    FROM (SELECT id FROM passages ORDER BY embedding <=> $2 LIMIT ${CANDIDATES}) AS closest
  ),
  by_words AS (
    SELECT id, row_number() OVER () AS place
    FROM (
      SELECT id FROM passages, question WHERE passages.words @@ question.words
      ORDER BY ts_rank(passages.words, question.words) DESC, id LIMIT ${CANDIDATES}
    ) AS closest
  ),
  fused AS (
    SELECT id, sum(1.0 / (${FUSION_OFFSET} + place)) AS score
    FROM (SELECT * FROM by_meaning UNION ALL SELECT * FROM by_words) AS placed
    GROUP BY id
  )
  SELECT source, text, embedding::text AS embedding, 1 - (embedding <=> $2) AS similarity
  FROM passages JOIN fused USING (id)
  ORDER BY score DESC, similarity DESC LIMIT $3
`;

/** pgvector reads and writes a vector as text that is also valid JSON. */
const toVector = (embedding: number[]) => JSON.stringify(embedding);

export function createSchema(database: Database): Promise<unknown> {
  return database.exec(SCHEMA);
}

/** Everything the lab keeps: the visitor's passages, remembered answers and past races. */
export function createStore(database: Database) {
  return {
    async addPassages(source: string, texts: string[], embeddings: number[][]): Promise<void> {
      await database.query(
        `INSERT INTO passages (source, text, embedding)
         SELECT $1, line.text, line.embedding::vector
         FROM unnest($2::text[], $3::text[]) AS line(text, embedding)`,
        [source, texts, embeddings.map(toVector)],
      );
    },

    async sources(): Promise<Source[]> {
      const { rows } = await database.query<Source>(
        `SELECT source AS name, count(*)::int AS passages
         FROM passages GROUP BY source ORDER BY min(id)`,
      );
      return rows;
    },

    async removeSource(name: string): Promise<void> {
      await database.query("DELETE FROM passages WHERE source = $1", [name]);
    },

    /** The passages that fit a question best, by its meaning and its words, best first. */
    async searchPassages(
      question: string,
      embedding: number[],
      limit: number,
    ): Promise<PassageHit[]> {
      const { rows } = await database.query<Omit<PassageHit, "embedding"> & { embedding: string }>(
        SEARCH,
        [question, toVector(embedding), limit],
      );
      return rows.map((row) => ({ ...row, embedding: JSON.parse(row.embedding) }));
    },

    async remember(question: string, answer: string, embedding: number[]): Promise<void> {
      await database.query(
        "INSERT INTO memories (question, answer, embedding) VALUES ($1, $2, $3)",
        [question, answer, toVector(embedding)],
      );
    },

    async memories(): Promise<Memory[]> {
      const { rows } = await database.query<Memory>(
        "SELECT id, question, answer FROM memories ORDER BY id DESC",
      );
      return rows;
    },

    /** Remembered answers whose question means nearly the same, closest first. */
    async recall(question: number[], minimum: number, limit: number): Promise<MemoryHit[]> {
      const { rows } = await database.query<MemoryHit>(
        `SELECT id, question, answer, 1 - (embedding <=> $1) AS similarity
         FROM memories ORDER BY embedding <=> $1 LIMIT $2`,
        [toVector(question), limit],
      );
      return rows.filter((row) => row.similarity >= minimum);
    },

    async forget(id: number): Promise<void> {
      await database.query("DELETE FROM memories WHERE id = $1", [id]);
    },

    /** Saves one model's run and returns its id, so it can be marked as the winner later. */
    async addRaceEntry(entry: RaceEntry): Promise<number> {
      const { rows } = await database.query<{ id: number }>(
        `INSERT INTO race_entries (model, milliseconds, dollars, sentences, backed)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [entry.model, entry.milliseconds, entry.dollars, entry.sentences, entry.backed],
      );
      return rows[0].id;
    },

    async markWinner(id: number): Promise<void> {
      await database.query("UPDATE race_entries SET won = true WHERE id = $1", [id]);
    },

    async standings(): Promise<Standing[]> {
      const { rows } = await database.query<Standing>(
        `SELECT model,
                count(*)::int AS races,
                count(*) FILTER (WHERE won)::int AS wins,
                avg(milliseconds)::float8 AS milliseconds,
                avg(dollars)::float8 AS dollars,
                sum(backed)::float8 / nullif(sum(sentences), 0) AS "backedShare"
         FROM race_entries GROUP BY model ORDER BY wins DESC, races DESC, model`,
      );
      return rows;
    },

    async clear(): Promise<void> {
      await database.exec("TRUNCATE passages, memories, race_entries");
    },
  };
}

export type Store = ReturnType<typeof createStore>;
