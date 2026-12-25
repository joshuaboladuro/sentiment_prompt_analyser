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
