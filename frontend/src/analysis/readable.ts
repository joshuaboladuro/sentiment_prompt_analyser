import { spaceEmoji } from "./emoji";

/** The bold, italic and script letters people paste into social posts. Unicode files them as maths symbols. */
const STYLED_LETTERS =
  /[\u{1D400}-\u{1D7FF}\u2102\u210A-\u2113\u2115\u2119-\u211D\u2124\u2128\u212C\u212D\u212F-\u2131\u2133\u2134]/gu;

/** Rewrites the characters that would make the tokenizers give up on a whole word. */
export function readable(text: string): string {
  return spaceEmoji(text.replace(STYLED_LETTERS, (letter) => letter.normalize("NFKC")));
}
