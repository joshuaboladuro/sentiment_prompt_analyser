import type { Emotion } from "@/analysis/emotions";
import { analyseInChunks, summarise } from "@/analysis/batch";
import { NOTHING_BESIDE } from "@/analysis/beside";
import { sameClaim } from "@/analysis/claim";
import { BUILT_IN_GROUPS, readGroups, type LabelGroup } from "@/analysis/labels";
import { atLeast, DEFAULT_MINIMUM, rank, similarity, type SearchIndex } from "@/analysis/search";
import { splitSentences } from "@/analysis/sentences";
import type { Grouping } from "@/analysis/grouping";
import { distinctiveWords } from "@/analysis/themes";
import type { Scores } from "@/analysis/types";
import { measureWordImpact } from "@/analysis/wordImpact";
import type { Store } from "@/library/store";
import { describeTotals } from "./describeTotals";
import { MAX_TEXT_LENGTH } from "./limits";
import {
  describeComparison,
  describeEmotions,
  describeHits,
  describeMatches,
  describeMemories,
  describePassages,
  describeLabels,
  describeResult,
  describeSentences,
  describeThemes,
  describeWordImpact,
  fitResult,
} from "./toolResults";

const HITS_RETURNED = 5;
const THEMES_RETURNED = 5;
const WORDS_PER_THEME = 3;
const PASSAGES_RETURNED = 4;
const MEMORIES_RETURNED = 3;
const MEMORY_MINIMUM = 0.3;
const NO_MESSAGES =
  "No messages are loaded. The visitor can paste or upload some in the Search tab and press Read.";

/** The browser models a tool can use, and the messages loaded in the Search tab. */
export interface Analysers {
  classify: (texts: string[]) => Promise<Scores[]>;
  readEmotions: (texts: string[]) => Promise<Emotion[][]>;
  shareLabels: (texts: string[], groups: LabelGroup[]) => Promise<number[][][]>;
  embed: (texts: string[]) => Promise<number[][]>;
  groupByMeaning: (embeddings: number[][]) => Promise<Grouping>;
  searchIndex: SearchIndex | null;
  /** Opens the vector database, which is only downloaded once something needs it. */
  openLibrary: () => Promise<Store>;
}

type Tool = (inputs: string[], analysers: Analysers) => Promise<string>;

/** The strings each tool is called with, in order. A tool not listed here takes one text. */
const INPUT_NAMES: Record<string, string[]> = {
  compare: ["before", "after"],
  search: ["query"],
  library: ["query"],
  recall: ["query"],
  themes: [],
  totals: [],
};

export function inputNames(tool: string): string[] {
  return Object.hasOwn(INPUT_NAMES, tool) ? INPUT_NAMES[tool] : ["text"];
}

const TOOLS: Record<string, Tool> = {
  async classify([text], { classify }) {
    const [scores] = await classify([text]);
    return describeResult({ text, scores });
  },
  async compare([before, after], { classify, embed, shareLabels }) {
    const [scoresBefore, scoresAfter] = await classify([before, after]);
    const [vectorBefore, vectorAfter] = await embed([before, after]);
    return describeComparison(
      { text: before, scores: scoresBefore },
      { text: after, scores: scoresAfter },
      {
        closeness: similarity(vectorBefore, vectorAfter),
        samePoint: await sameClaim(before, after, shareLabels),
      },
    );
  },
  async emotions([text], { readEmotions }) {
    const [emotions] = await readEmotions([text]);
    return describeEmotions(emotions);
  },
  async labels([text], { shareLabels }) {
    const [shares] = await shareLabels([text], BUILT_IN_GROUPS);
    return describeLabels(readGroups(BUILT_IN_GROUPS, shares));
  },
  async sentences([text], { classify }) {
    const sentences = splitSentences(text);
    const scores = await classify(sentences);
    return describeSentences(
      sentences.map((sentence, index) => ({ text: sentence, scores: scores[index] })),
    );
  },
  async word_impact([text], { classify }) {
    const [scores] = await classify([text]);
    return describeWordImpact(await measureWordImpact(text, scores, classify));
  },
  async search([query], { classify, embed, searchIndex }) {
    if (!searchIndex) return NO_MESSAGES;
    const [vector] = await embed([query]);
    const ranked = rank(searchIndex, vector);
    const matches = atLeast(ranked, DEFAULT_MINIMUM);
    const scores = await classify(matches.map((match) => match.text));
    const split = summarise(matches.map(({ text }, index) => ({ text, scores: scores[index] })));
    return [
      describeMatches(split, ranked.length, DEFAULT_MINIMUM),
      describeHits(ranked.slice(0, HITS_RETURNED)),
    ].join("\n");
  },
  async totals(_noInput, { classify, readEmotions, searchIndex }) {
    if (!searchIndex) return NO_MESSAGES;
    const { messages, beside = NOTHING_BESIDE } = searchIndex;
    const results = await analyseInChunks(messages, { classify, readEmotions }, () => {});
    return describeTotals(results, beside);
  },
  async themes(_noInput, { classify, groupByMeaning, searchIndex }) {
    if (!searchIndex) return NO_MESSAGES;
    const { messages, embeddings } = searchIndex;
    const { themes } = await groupByMeaning(embeddings);
    const summaries = [];
    for (const theme of themes.slice(0, THEMES_RETURNED)) {
      const members = theme.members.map((position) => messages[position]);
      const scores = await classify(members);
      summaries.push({
        words: distinctiveWords(messages, theme, WORDS_PER_THEME),
        size: members.length,
        typical: members[0],
        shares: summarise(scores.map((score, index) => ({ text: members[index], scores: score })))
          .shares,
      });
    }
    return describeThemes(summaries, messages.length);
  },
  async library([query], { embed, openLibrary }) {
    const [vector] = await embed([query]);
    const library = await openLibrary();
    return describePassages(await library.searchPassages(query, vector, PASSAGES_RETURNED));
  },
  async recall([query], { embed, openLibrary }) {
    const [vector] = await embed([query]);
    const library = await openLibrary();
    return describeMemories(await library.recall(vector, MEMORY_MINIMUM, MEMORIES_RETURNED));
  },
};

/**
 * Runs one tool the model asked for and describes the outcome. Problems are
 * returned as text as well, so the model can explain them instead of the run stopping.
 */
export async function runTool(
  name: string,
  input: Record<string, unknown>,
  analysers: Analysers,
): Promise<string> {
  const tool = Object.hasOwn(TOOLS, name) ? TOOLS[name] : undefined;
  if (!tool) return `There is no tool called ${name}.`;

  const names = inputNames(name);
  const inputs = names.map((inputName) => input[inputName]);
  if (!inputs.every((value): value is string => typeof value === "string" && value.trim() !== "")) {
    return `This tool needs: ${names.join(", ")}.`;
  }

  try {
    return fitResult(
      await tool(
        inputs.map((value) => value.trim().slice(0, MAX_TEXT_LENGTH)),
        analysers,
      ),
    );
  } catch (error) {
    return `The tool could not run: ${error instanceof Error ? error.message : String(error)}`;
  }
}
