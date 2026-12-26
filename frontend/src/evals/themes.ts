import type { Theme } from "@/analysis/themes";
import { rounded } from "./rounded";

export interface GroupedBatch {
  /** The topic people gave each message. */
  topics: string[];
  themes: Theme[];
}

const pairsAmong = (count: number) => (count * (count - 1)) / 2;

/** How many pairs of these messages share a topic. */
function sharedPairs(topics: string[]): number {
  const counts = new Map<string, number>();
  for (const topic of topics) counts.set(topic, (counts.get(topic) ?? 0) + 1);
  return [...counts.values()].reduce((sum, count) => sum + pairsAmong(count), 0);
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * Looks at messages two at a time, since themes have no names to match against topics. Batches
 * count the same whatever their size.
 */
export function scoreThemes(batches: GroupedBatch[]) {
  const scores = batches.map(({ topics, themes }) => {
    const topicsByTheme = themes.map(({ members }) => members.map((member) => topics[member]));
    const together = topicsByTheme.reduce((sum, theme) => sum + pairsAmong(theme.length), 0);
    const rightlyTogether = topicsByTheme.reduce((sum, theme) => sum + sharedPairs(theme), 0);
    return {
      togetherAndRight: together === 0 ? 0 : rightlyTogether / together,
      found: rightlyTogether / sharedPairs(topics),
      grouped: topicsByTheme.flat().length / topics.length,
      themes: themes.length,
      topics: new Set(topics).size,
    };
  });
  const average = (name: keyof (typeof scores)[number]) =>
    rounded(mean(scores.map((score) => score[name])));

  return {
    /** Of two messages in one theme, how often people gave both the same topic. */
    togetherAndRight: average("togetherAndRight"),
    /** Of two messages on one topic, how often they ended up in one theme. */
    found: average("found"),
    grouped: average("grouped"),
    themes: average("themes"),
    topics: average("topics"),
  };
}
