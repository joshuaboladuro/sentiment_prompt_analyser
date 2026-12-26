/** Weights from training/train_language_check.py, which does the same sum in Python. */
export interface EnglishModel {
  bias: number;
  weights: Record<string, number>;
  /** Below this score a message is taken to be in another language. */
  threshold: number;
}

const MASKED = /[@#]\w+|https?:\/\/\S+/g;
const WORD = /\p{L}+(?:'\p{L}+)*/gu;
const LETTER = /\p{L}/gu;
const LATIN_LETTER = /\p{Script=Latin}/gu;
const LONGEST_GROUP = 3;
/** Names and slang make a word or two impossible to call, so nothing is said about them. */
const FEWEST_WORDS = 4;

const count = (text: string, pattern: RegExp) => text.match(pattern)?.length ?? 0;

function wordsIn(text: string): string[] {
  return text.replace(MASKED, " ").toLowerCase().replaceAll("’", "'").match(WORD) ?? [];
}

/** Every run of one to three letters, with a space for each end of a word, and the words. */
function letterGroups(words: string[]): Set<string> {
  const groups = new Set<string>();
  for (const word of words) {
    const padded = ` ${word} `;
    groups.add(padded);
    for (let size = 1; size <= LONGEST_GROUP; size++) {
      for (let start = 0; start + size <= padded.length; start++) {
        groups.add(padded.slice(start, start + size));
      }
    }
  }
  return groups;
}

/** Whether a message is probably not in English. It gives the benefit of the doubt. */
export function looksForeign(text: string, { bias, weights, threshold }: EnglishModel): boolean {
  const letters = count(text, LETTER);
  if (letters - count(text, LATIN_LETTER) > letters / 2) return true;

  const words = wordsIn(text);
  if (words.length < FEWEST_WORDS) return false;
  const known = [...letterGroups(words)].filter((group) => Object.hasOwn(weights, group));
  const total = known.reduce((sum, group) => sum + weights[group], 0);
  return bias + total / Math.sqrt(Math.max(1, known.length)) < threshold;
}
