import { expect, test, vi } from "vitest";
import { atLeast, buildIndex, rank, similarity, type SearchIndex } from "./search";

const INDEX: SearchIndex = {
  messages: ["late parcel", "great phone", "slow courier"],
  embeddings: [
    [1, 0],
    [0, 1],
    [0.8, 0.6],
  ],
};

test("embeds every message in order and reports progress after each chunk", async () => {
  const messages = Array.from({ length: 60 }, (_, index) => `message ${index}`);
  const embed = vi.fn(async (texts: string[]) => texts.map((text) => [text.length]));
  const progress: number[] = [];

  const index = await buildIndex(messages, embed, (done) => progress.push(done));

  expect(index.messages).toEqual(messages);
  expect(index.embeddings).toEqual(messages.map((message) => [message.length]));
  expect(progress).toEqual([25, 50, 60]);
});

test("measures similarity as the dot product of unit vectors", () => {
  expect(similarity([1, 0], [0.8, 0.6])).toBeCloseTo(0.8);
  expect(similarity([1, 0], [0, 1])).toBe(0);
});

test("ranks every message, closest first", () => {
  expect(rank(INDEX, [1, 0])).toEqual([
    { text: "late parcel", similarity: 1 },
    { text: "slow courier", similarity: 0.8 },
    { text: "great phone", similarity: 0 },
  ]);
});

test("keeps the hits at or above a similarity", () => {
  const hits = rank(INDEX, [1, 0]);

  expect(atLeast(hits, 0.8).map((hit) => hit.text)).toEqual(["late parcel", "slow courier"]);
  expect(atLeast(hits, 1.1)).toEqual([]);
});
