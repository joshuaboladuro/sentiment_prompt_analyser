import { similarity } from "./search";

/** Two groups merge while the average similarity between their messages is at least this. */
export const MIN_SIMILARITY = 0.3;
/** Smaller groups are left out, since two alike messages are not yet a theme. */
export const MIN_THEME_SIZE = 3;

const MIN_WORD_LENGTH = 3;
const STOP_WORDS = new Set(
  (
    "the and for but not you your yours with this that these those have has had was were are " +
    "its it's i'm i've can could would should will just very really all any been being from " +
    "they them their there here what when which who how why than then too also into out about " +
    "after before again still even every some more most much our ours she her his him did does " +
    "doing done got get one two"
  ).split(" "),
);

export interface Theme {
  /** Positions of the messages in the theme, the most typical one first. */
  members: number[];
}

/**
 * Groups messages by meaning with average linkage clustering: every message starts alone and
 * the two closest groups merge until no pair is close enough. Largest theme first.
 */
export function findThemes(embeddings: number[][]): Theme[] {
  const count = embeddings.length;
  const groups: (number[] | null)[] = embeddings.map((_, position) => [position]);
  const between = new Float32Array(count * count);
  for (let a = 0; a < count; a++) {
    for (let b = a + 1; b < count; b++) {
      between[a * count + b] = between[b * count + a] = similarity(embeddings[a], embeddings[b]);
    }
  }

  for (;;) {
    const pair = closestPair(groups, between);
    if (!pair || pair.similarity < MIN_SIMILARITY) break;
    merge(groups, between, pair.a, pair.b);
  }

  return groups
    .filter((group): group is number[] => group !== null && group.length >= MIN_THEME_SIZE)
    .sort((a, b) => b.length - a.length)
    .map((group) => ({ members: mostTypicalFirst(group, embeddings) }));
}

function closestPair(groups: (number[] | null)[], between: Float32Array) {
  const count = groups.length;
  let closest: { a: number; b: number; similarity: number } | null = null;
  for (let a = 0; a < count; a++) {
    if (!groups[a]) continue;
    for (let b = a + 1; b < count; b++) {
      if (!groups[b]) continue;
      const value = between[a * count + b];
      if (!closest || value > closest.similarity) closest = { a, b, similarity: value };
    }
  }
  return closest;
}

/** Folds group b into group a. The new average to any other group is the size weighted mean. */
function merge(groups: (number[] | null)[], between: Float32Array, a: number, b: number): void {
  const count = groups.length;
  const first = groups[a]!;
  const second = groups[b]!;
  const size = first.length + second.length;
  for (let other = 0; other < count; other++) {
    if (!groups[other] || other === a || other === b) continue;
    const average =
      (first.length * between[a * count + other] + second.length * between[b * count + other]) /
      size;
    between[a * count + other] = between[other * count + a] = average;
  }
  groups[a] = first.concat(second);
  groups[b] = null;
}

function mostTypicalFirst(group: number[], embeddings: number[][]): number[] {
  const closeness = new Map(
    group.map((member) => [
      member,
      group.reduce((sum, other) => sum + similarity(embeddings[member], embeddings[other]), 0),
    ]),
  );
  return [...group].sort((a, b) => closeness.get(b)! - closeness.get(a)!);
}

function wordsIn(message: string): Set<string> {
  const words = message.toLowerCase().match(/[a-z][a-z']*/g) ?? [];
  return new Set(words.filter((word) => word.length >= MIN_WORD_LENGTH && !STOP_WORDS.has(word)));
}

/**
 * The words that set a theme apart: those found in at least two of its messages, ranked by how
 * much more often they turn up inside the theme than in the rest of the messages.
 */
export function distinctiveWords(messages: string[], theme: Theme, count: number): string[] {
  const inside = new Set(theme.members);
  const insideCount = new Map<string, number>();
  const outsideCount = new Map<string, number>();
  messages.forEach((message, position) => {
    const tally = inside.has(position) ? insideCount : outsideCount;
    for (const word of wordsIn(message)) tally.set(word, (tally.get(word) ?? 0) + 1);
  });

  const outsideTotal = Math.max(messages.length - inside.size, 1);
  return [...insideCount]
    .filter(([, uses]) => uses >= 2)
    .map(([word, uses]) => ({
      word,
      lead: uses / inside.size - (outsideCount.get(word) ?? 0) / outsideTotal,
    }))
    .filter(({ lead }) => lead > 0)
    .sort((a, b) => b.lead - a.lead || a.word.localeCompare(b.word))
    .slice(0, count)
    .map(({ word }) => word);
}

const WORDS_IN_NAME = 3;

/** A short name made from the words that set the theme apart. */
export function themeName(messages: string[], theme: Theme): string {
  const words = distinctiveWords(messages, theme, WORDS_IN_NAME);
  return words.length > 0 ? words.join(", ") : "Similar messages";
}

/**
 * A name for every theme, in order. Themes that would share a name are numbered, so each one
 * can still be told apart in a list or a CSV column.
 */
export function themeNames(messages: string[], themes: Theme[]): string[] {
  const names = themes.map((theme) => themeName(messages, theme));
  const uses = new Map<string, number>();
  return names.map((name) => {
    if (names.indexOf(name) === names.lastIndexOf(name)) return name;
    const use = (uses.get(name) ?? 0) + 1;
    uses.set(name, use);
    return `${name} ${use}`;
  });
}

/** The name of the theme each message fell into, or null for a message outside every theme. */
export function themeOfEachMessage(messages: string[], themes: Theme[]): (string | null)[] {
  const ofEach: (string | null)[] = messages.map(() => null);
  const names = themeNames(messages, themes);
  themes.forEach((theme, position) => {
    for (const member of theme.members) ofEach[member] = names[position];
  });
  return ofEach;
}
