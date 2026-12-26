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

test("splits a batch about one subject more finely than a batch about many", () => {
  // Every pair here is at least 0.3 alike, so one fixed line of 0.3 would call it all one theme.
  const oneSubject = [at(0), at(4), at(8), at(60), at(64), at(68)];

  expect(findThemes(oneSubject).map(({ members }) => [...members].sort())).toEqual([
    [0, 1, 2],
    [3, 4, 5],
  ]);
});

test("keeps the one theme there is when a stricter line would lose it", () => {
  expect(findThemes([at(0), at(60), at(30), at(180)])).toHaveLength(1);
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
