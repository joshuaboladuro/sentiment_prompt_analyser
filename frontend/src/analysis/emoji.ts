const EMOJI =
  /[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B50\u2B55][\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B50\u2B55\uFE0F\u200D]*/gu;

/**
 * Puts spaces around emoji. The tokenizers have no entry for most of them, and an unknown
 * character takes the whole word it touches with it, so "awful😡" would lose "awful".
 */
export function spaceEmoji(text: string): string {
  return text.replace(EMOJI, " $& ");
}

export function hasEmoji(text: string): boolean {
  return text.search(EMOJI) !== -1;
}

export function hasWords(text: string): boolean {
  return /\p{L}/u.test(text);
}
