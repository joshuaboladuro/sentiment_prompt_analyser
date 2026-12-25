import type { Emotion } from "@/analysis/emotions";
import { BUILT_IN_GROUPS, readGroups, type LabelGroup } from "@/analysis/labels";
import { search, type SearchIndex } from "@/analysis/search";
import { splitSentences } from "@/analysis/sentences";
import type { Scores } from "@/analysis/types";
import { measureWordImpact } from "@/analysis/wordImpact";
import { MAX_TEXT_LENGTH } from "./limits";
import {
  describeEmotions,
  describeHits,
  describeLabels,
  describeScores,
  describeSentences,
  describeWordImpact,
  fitResult,
} from "./toolResults";

const HITS_RETURNED = 5;

/** The browser models a tool can use, and the messages loaded in the Search tab. */
export interface Analysers {
  classify: (texts: string[]) => Promise<Scores[]>;
  readEmotions: (texts: string[]) => Promise<Emotion[][]>;
  shareLabels: (texts: string[], groups: LabelGroup[]) => Promise<number[][][]>;
  embed: (texts: string[]) => Promise<number[][]>;
  searchIndex: SearchIndex | null;
}

type Tool = (text: string, analysers: Analysers) => Promise<string>;

/** Each tool takes its one string input under this name. */
const INPUT_NAME: Record<string, string> = { search: "query" };

const TOOLS: Record<string, Tool> = {
  async classify(text, { classify }) {
    const [scores] = await classify([text]);
    return describeScores(scores);
  },
  async emotions(text, { readEmotions }) {
    const [emotions] = await readEmotions([text]);
    return describeEmotions(emotions);
  },
  async labels(text, { shareLabels }) {
    const [shares] = await shareLabels([text], BUILT_IN_GROUPS);
    return describeLabels(readGroups(BUILT_IN_GROUPS, shares));
  },
  async sentences(text, { classify }) {
    const sentences = splitSentences(text);
    const scores = await classify(sentences);
    return describeSentences(
      sentences.map((sentence, index) => ({ text: sentence, scores: scores[index] })),
    );
  },
  async word_impact(text, { classify }) {
    const [scores] = await classify([text]);
    return describeWordImpact(await measureWordImpact(text, scores, classify));
  },
  async search(query, { embed, searchIndex }) {
    if (!searchIndex) {
      return "No messages are loaded. The visitor can paste or upload some in the Search tab and press Read.";
    }
    const [vector] = await embed([query]);
    return describeHits(search(searchIndex, vector, HITS_RETURNED));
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

  const inputName = INPUT_NAME[name] ?? "text";
  const value = input[inputName];
  if (typeof value !== "string" || !value.trim()) return `This tool needs a ${inputName}.`;

  try {
    return fitResult(await tool(value.trim().slice(0, MAX_TEXT_LENGTH), analysers));
  } catch (error) {
    return `The tool could not run: ${error instanceof Error ? error.message : String(error)}`;
  }
}
