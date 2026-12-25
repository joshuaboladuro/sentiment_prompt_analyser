import { expect, test } from "vitest";
import { distinctiveWords, findThemes, themeName, themeNames, themeOfEachMessage } from "./themes";

/** A unit vector at the given angle, so the similarity of two is the cosine of the gap. */
function at(degrees: number): number[] {
  const radians = (degrees * Math.PI) / 180;
  return [Math.cos(radians), Math.sin(radians)];
}

test("groups messages that point the same way and leaves the rest out", () => {
  const embeddings = [at(0), at(90), at(10), at(180), at(95), at(5), at(100), at(85)];

  expect(findThemes(embeddings).map((theme) => [...theme.members].sort())).toEqual([
    [1, 4, 6, 7],
    [0, 2, 5],
  ]);
});

test("puts the most typical message of a theme first", () => {
  const [theme] = findThemes([at(0), at(40), at(20)]);

  expect(theme.members[0]).toBe(2);
});

test("does not call a pair of alike messages a theme", () => {
  expect(findThemes([at(0), at(5), at(120)])).toEqual([]);
});

test("stops merging once groups are less alike than the threshold", () => {
  // 75 degrees apart is a similarity of 0.26, just under the 0.3 needed.
  const embeddings = [at(0), at(1), at(2), at(75), at(76), at(77)];

  expect(findThemes(embeddings)).toHaveLength(2);
});

/** Average linkage with nothing remembered between merges: every pair of groups is averaged afresh. */
function themesTheSlowWay(embeddings: number[][]): number[][] {
  const alike = (a: number, b: number) =>
    embeddings[a].reduce((sum, value, index) => sum + value * embeddings[b][index], 0);
  const average = (first: number[], second: number[]) =>
    first.reduce((sum, a) => sum + second.reduce((row, b) => row + alike(a, b), 0), 0) /
    (first.length * second.length);

  const groups = embeddings.map((_, position) => [position]);
  for (;;) {
    let closest = { a: -1, b: -1, similarity: 0.3 };
    groups.forEach((first, a) =>
      groups.slice(a + 1).forEach((second, offset) => {
        const similarity = average(first, second);
        if (similarity >= closest.similarity) closest = { a, b: a + 1 + offset, similarity };
      }),
    );
    if (closest.a === -1) break;
    groups[closest.a].push(...groups.splice(closest.b, 1)[0]);
  }
  return groups.filter((group) => group.length >= 3);
}

function sortedGroups(groups: number[][]): number[][] {
  return groups.map((group) => [...group].sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
}

test("finds the same themes as averaging every pair of groups afresh", () => {
  // Eighty angles from a fixed sequence, bunched loosely around five directions.
  let state = 7;
  const next = () => (state = (state * 48271) % 2147483647) / 2147483647;
  const embeddings = Array.from({ length: 80 }, (_, index) =>
    at((index % 5) * 72 + (next() - 0.5) * 60),
  );

  const themes = findThemes(embeddings).map((theme) => theme.members);

  expect(themes.length).toBeGreaterThan(1);
  expect(sortedGroups(themes)).toEqual(sortedGroups(themesTheSlowWay(embeddings)));
});

test("finds no themes in an empty batch", () => {
  expect(findThemes([])).toEqual([]);
});

const MESSAGES = [
  "The parcel arrived late again",
  "My parcel has still not arrived",
  "Late parcel, and the box was torn",
  "The app is great",
  "Great app, the parcel tracking is handy",
];

test("names a theme by the words it uses more than the other messages do", () => {
  expect(distinctiveWords(MESSAGES, { members: [0, 1, 2] }, 3)).toEqual([
    "arrived",
    "late",
    "parcel",
  ]);
});

test("ignores words used once and words the other messages use as much", () => {
  expect(distinctiveWords(MESSAGES, { members: [3, 4] }, 3)).toEqual(["app", "great"]);
  expect(distinctiveWords(["good good", "bad", "good"], { members: [0, 1] }, 3)).toEqual([]);
});

test("names a theme by its distinctive words, or plainly when it has none", () => {
  const messages = ["Parcel late", "Late parcel again", "My parcel was late", "Lovely colour"];

  expect(themeName(messages, { members: [0, 1, 2] })).toBe("late, parcel");
  expect(themeName(["Fine", "Good", "Okay"], { members: [0, 1, 2] })).toBe("Similar messages");
});

test("gives each message the name of its theme and leaves the rest without one", () => {
  const messages = ["Parcel late", "Lovely colour", "Late parcel again", "My parcel was late"];

  expect(themeOfEachMessage(messages, [{ members: [0, 2, 3] }])).toEqual([
    "late, parcel",
    null,
    "late, parcel",
    "late, parcel",
  ]);
});

test("numbers themes that would otherwise share a name", () => {
  const messages = ["Fine", "Good", "Okay", "Parcel late", "Late parcel", "Hm", "Right", "Sure"];
  const themes = [{ members: [0, 1, 2] }, { members: [3, 4] }, { members: [5, 6, 7] }];

  expect(themeNames(messages, themes)).toEqual([
    "Similar messages 1",
    "late, parcel",
    "Similar messages 2",
  ]);
  expect(themeOfEachMessage(messages, themes)[7]).toBe("Similar messages 2");
});
