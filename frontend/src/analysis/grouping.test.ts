import { expect, test } from "vitest";
import { groupByMeaning } from "./grouping";

test("finds the themes and places every message on the map", () => {
  const embeddings = [
    [1, 0],
    [0.98, 0.2],
    [0.96, 0.28],
    [0, 1],
  ];

  const { themes, projection } = groupByMeaning(embeddings);

  expect(themes.map((theme) => [...theme.members].sort())).toEqual([[0, 1, 2]]);
  expect(projection.points).toHaveLength(4);
  expect(projection.kept).toBeCloseTo(1);
});
