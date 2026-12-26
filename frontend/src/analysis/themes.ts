import { fit, groupsAtEachLine, similarityTable } from "./clustering";
import { STOP_WORDS } from "./words";

/** Two groups merge while the average similarity between their messages is at least one of these. */
export const SIMILARITY_LINES = [0.55, 0.5, 0.45, 0.4, 0.35, 0.3];
/** How much better the groups at a stricter line have to fit before a batch is split that finely. */
const CLEARLY_BETTER = 0.05;
/** Smaller groups are left out, since two alike messages are not yet a theme. */
export const MIN_THEME_SIZE = 3;

const MIN_WORD_LENGTH = 3;

export interface Theme {
  /** Positions of the messages in the theme, the most typical one first. */
  members: number[];
}

/**
 * Groups messages by meaning. Messages about one subject are all fairly alike, and messages about
 * many are not, so no single line suits every batch. The broadest line is where it starts, and a
 * stricter one takes over only when its groups are clearly better set apart. Largest theme first.
 */
export function findThemes(embeddings: number[][]): Theme[] {
  const count = embeddings.length;
  const table = similarityTable(embeddings);
  const [broadest, ...stricter] = groupsAtEachLine(table, count, SIMILARITY_LINES)
    .map((groups) => groups.filter((group) => group.length >= MIN_THEME_SIZE))
    .map((groups) => ({ groups, fit: fit(groups, table, count) }))
    .reverse();

  const { groups } = stricter.reduce(
    (best, next) => (next.fit > best.fit + CLEARLY_BETTER ? next : best),
    broadest,
  );
  return groups
    .sort((a, b) => b.length - a.length)
    .map((group) => ({ members: mostTypicalFirst(group, table, count) }));
}

function mostTypicalFirst(group: number[], table: Float32Array, count: number): number[] {
  const closeness = new Map(
    group.map((member) => [
      member,
      group.reduce((sum, other) => sum + table[member * count + other], 0),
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
