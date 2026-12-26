// @vitest-environment node
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { beforeAll, beforeEach, expect, test } from "vitest";
import { createSchema, createStore, type Store } from "./store";

/** A unit vector along one of the 384 axes, leaning towards the next by the given amount. */
function direction(axis: number, lean = 0): number[] {
  const values = new Array(384).fill(0);
  values[axis] = Math.sqrt(1 - lean * lean);
  values[axis + 1] = lean;
  return values;
}

let store: Store;

beforeAll(async () => {
  const database = await PGlite.create({ extensions: { vector } });
  await createSchema(database);
  store = createStore(database);
}, 60_000);

beforeEach(() => store.clear());

test("finds the passages closest in meaning when no words are shared", async () => {
  await store.addPassages(
    "Reviews",
    ["Late again", "Great shoes", "Slow courier"],
    [direction(0), direction(5), direction(0, 0.6)],
  );

  const hits = await store.searchPassages("delays", direction(0), 2);

  expect(hits.map((hit) => hit.text)).toEqual(["Late again", "Slow courier"]);
  expect(hits[0].similarity).toBeCloseTo(1);
  expect(hits[1].similarity).toBeCloseTo(0.8);
  expect(hits[0].embedding).toHaveLength(384);
});

test("puts a passage that shares the question's words above ones only a little closer in meaning", async () => {
  await store.addPassages(
    "Orders",
    ["A parcel was sent back", "Order 4482 arrived broken", "The parcel came late"],
    [direction(0, 0.1), direction(0, 0.3), direction(0, 0.2)],
  );

  const hits = await store.searchPassages("What happened to order 4482?", direction(0), 3);

  expect(hits.map((hit) => hit.text)).toEqual([
    "Order 4482 arrived broken",
    "A parcel was sent back",
    "The parcel came late",
  ]);
});

test("still searches by meaning when the question has no words worth matching", async () => {
  await store.addPassages("Reviews", ["Late again"], [direction(0)]);

  expect(await store.searchPassages("Why is it so?", direction(0), 5)).toHaveLength(1);
});

test("adds word search to a library saved before it had one", async () => {
  const older = await PGlite.create({ extensions: { vector } });
  await older.exec(`
    CREATE EXTENSION vector;
    CREATE TABLE passages (
      id serial PRIMARY KEY, source text NOT NULL, text text NOT NULL,
      embedding vector(384) NOT NULL
    );
  `);
  await older.query("INSERT INTO passages (source, text, embedding) VALUES ('Old', 'Late', $1)", [
    JSON.stringify(direction(0)),
  ]);

  await createSchema(older);

  const [hit] = await createStore(older).searchPassages("late", direction(5), 1);
  expect(hit.source).toBe("Old");
}, 60_000);

test("lists sources with their size and removes one", async () => {
  await store.addPassages("Reviews", ["One", "Two"], [direction(0), direction(1)]);
  await store.addPassages("Notes", ["Three"], [direction(2)]);

  expect(await store.sources()).toEqual([
    { name: "Reviews", passages: 2 },
    { name: "Notes", passages: 1 },
  ]);
  await store.removeSource("Reviews");
  expect(await store.sources()).toEqual([{ name: "Notes", passages: 1 }]);
});

test("stores text with quotes and commas as it was written", async () => {
  const awkward = `He said "never, ever {again}" and it's true\\`;
  await store.addPassages("Reviews", [awkward], [direction(0)]);

  const [hit] = await store.searchPassages("true", direction(0), 1);

  expect(hit.text).toBe(awkward);
});

test("recalls only questions close enough, and can forget one", async () => {
  await store.remember("Why are parcels late?", "The courier.", direction(0));
  await store.remember("What do people like?", "The shoes.", direction(9));

  const recalled = await store.recall(direction(0, 0.3), 0.5, 5);

  expect(recalled.map((memory) => memory.answer)).toEqual(["The courier."]);
  await store.forget(recalled[0].id);
  expect((await store.memories()).map((memory) => memory.answer)).toEqual(["The shoes."]);
});

test("adds up how each model has done", async () => {
  const entry = { milliseconds: 1000, dollars: 0.001, sentences: 4, backed: 3 };
  const won = await store.addRaceEntry({ ...entry, model: "a" });
  await store.addRaceEntry({ ...entry, model: "a", milliseconds: 3000, backed: 1 });
  await store.addRaceEntry({ ...entry, model: "b", sentences: 0, backed: 0 });
  await store.markWinner(won);

  const [first, second] = await store.standings();

  expect(first).toMatchObject({ model: "a", races: 2, wins: 1, milliseconds: 2000 });
  expect(first.backedShare).toBeCloseTo(0.5);
  expect(second).toMatchObject({ model: "b", wins: 0, backedShare: null });
});
