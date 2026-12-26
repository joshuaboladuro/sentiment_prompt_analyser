/** Common words that say little about what a text is about. */
export const STOP_WORDS = new Set(
  (
    "the and for but not you your yours with this that these those have has had was were are " +
    "its it's i'm i've can could would should will just very really all any been being from " +
    "they them their there here what when which who how why than then too also into out about " +
    "after before again still even every some more most much our ours she her his him did does " +
    "doing done got get one two"
  ).split(" "),
);

export interface Token {
  text: string;
  /** False for spaces and punctuation, which are kept so the text can be put back together. */
  isWord: boolean;
}

export function splitWords(text: string): Token[] {
  const segmenter = new Intl.Segmenter("en", { granularity: "word" });
  return Array.from(segmenter.segment(text), ({ segment, isWordLike }) => ({
    text: segment,
    isWord: Boolean(isWordLike),
  }));
}

export function withoutToken(tokens: Token[], index: number): string {
  return tokens
    .filter((_, position) => position !== index)
    .map((token) => token.text)
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}
