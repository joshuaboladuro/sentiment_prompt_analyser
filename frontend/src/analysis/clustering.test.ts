import { expect, test } from "vitest";
import { fit, groupsAtEachLine, similarityTable } from "./clustering";

/** A unit vector at the given angle, so the similarity of two is the cosine of the gap. */
function at(degrees: number): number[] {
  const radians = (degrees * Math.PI) / 180;
  return [Math.cos(radians), Math.sin(radians)];
}

/** Average linkage with nothing remembered between merges: every pair of groups is averaged afresh. */
function groupsTheSlowWay(embeddings: number[][], line: number): number[][] {
  const alike = (a: number, b: number) =>
    embeddings[a].reduce((sum, value, index) => sum + value * embeddings[b][index], 0);
  const average = (first: number[], second: number[]) =>
    first.reduce((sum, a) => sum + second.reduce((row, b) => row + alike(a, b), 0), 0) /
    (first.length * second.length);

  const groups = embeddings.map((_, position) => [position]);
  for (;;) {
    let closest = { a: -1, b: -1, similarity: line };
    groups.forEach((first, a) =>
      groups.slice(a + 1).forEach((second, offset) => {
        const similarity = average(first, second);
        if (similarity >= closest.similarity) closest = { a, b: a + 1 + offset, similarity };
      }),
    );
    if (closest.a === -1) break;
    groups[closest.a].push(...groups.splice(closest.b, 1)[0]);
  }
  return groups;
}

function sortedGroups(groups: number[][]): number[][] {
  return groups.map((group) => [...group].sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
}

test("finds the same groups as averaging every pair afresh, at every line in one pass", () => {
  // Eighty angles from a fixed sequence, bunched loosely around five directions.
  let state = 7;
  const next = () => (state = (state * 48271) % 2147483647) / 2147483647;
  const embeddings = Array.from({ length: 80 }, (_, index) =>
    at((index % 5) * 72 + (next() - 0.5) * 60),
  );

  const lines = [0.9, 0.6, 0.3];
  const found = groupsAtEachLine(similarityTable(embeddings), embeddings.length, lines);

  expect(found.map(sortedGroups)).toEqual(
    lines.map((line) => sortedGroups(groupsTheSlowWay(embeddings, line))),
  );
  expect(found[0].length).toBeGreaterThan(found[2].length);
});

test("tight groups far apart fit better than the same messages lumped together or split wrongly", () => {
  const embeddings = [at(0), at(5), at(10), at(90), at(95), at(100)];
  const table = similarityTable(embeddings);
  const fitOf = (groups: number[][]) => fit(groups, table, embeddings.length);

  expect(
    fitOf([
      [0, 1, 2],
      [3, 4, 5],
    ]),
  ).toBeGreaterThan(0.9);
  expect(
    fitOf([
      [0, 1, 3],
      [2, 4, 5],
    ]),
  ).toBeLessThan(0.3);
  expect(fitOf([[0, 1, 2, 3, 4, 5]])).toBe(0);
});

test("leaving messages out makes the fit worse", () => {
  const fitOf = (embeddings: number[][]) =>
    fit(
      [
        [0, 1],
        [2, 3],
      ],
      similarityTable(embeddings),
      embeddings.length,
    );
  const grouped = [at(0), at(5), at(90), at(95)];

  expect(fitOf([...grouped, at(180), at(200)])).toBeLessThan(fitOf(grouped));
});
