import { splitWords, type Token } from "./words";

export interface DiffToken extends Token {
  /** True for a word that is not part of what the two versions share. */
  changed: boolean;
}

export interface WordDiff {
  before: DiffToken[];
  after: DiffToken[];
}

/**
 * Finds the longest run of words the two lists share in order, and returns
 * the positions of those words in each list.
 */
function sharedPositions(a: string[], b: string[]): [Set<number>, Set<number>] {
  // shared[i][j] is how many words a[i..] and b[j..] have in common, in order.
  const shared = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      shared[i][j] =
        a[i] === b[j] ? shared[i + 1][j + 1] + 1 : Math.max(shared[i + 1][j], shared[i][j + 1]);
    }
  }

  const inA = new Set<number>();
  const inB = new Set<number>();
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      inA.add(i++);
      inB.add(j++);
    } else if (shared[i + 1][j] >= shared[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  return [inA, inB];
}

function markChanged(tokens: Token[], kept: Set<number>): DiffToken[] {
  let wordIndex = 0;
  return tokens.map((token) => ({
    ...token,
    changed: token.isWord && !kept.has(wordIndex++),
  }));
}

function wordsOf(tokens: Token[]): string[] {
  return tokens.filter((token) => token.isWord).map((token) => token.text.toLowerCase());
}

/** Marks the words that were taken out of the first text and the words that were put into the second. */
export function diffWords(before: string, after: string): WordDiff {
  const beforeTokens = splitWords(before);
  const afterTokens = splitWords(after);
  const [keptBefore, keptAfter] = sharedPositions(wordsOf(beforeTokens), wordsOf(afterTokens));
  return {
    before: markChanged(beforeTokens, keptBefore),
    after: markChanged(afterTokens, keptAfter),
  };
}

export function countChanged(tokens: DiffToken[]): number {
  return tokens.filter((token) => token.changed).length;
}
