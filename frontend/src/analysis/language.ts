import model from "../../public/models/language/model.json";
import { normalise } from "./normalise";

const LONGEST_GROUP = 3;
/** Below this a name, a greeting or slang looks as foreign as a real sentence. */
const MIN_WORDS = 4;

const WEIGHTS = Int8Array.from(atob(model.weights), (byte) => byte.charCodeAt(0));

/** Lower case words, without user names, links or the words of a hashtag. */
function wordsOf(text: string): string[] {
  const kept = normalise(text)
    .split(/\s+/)
    .filter((part) => part !== "http" && !/^[@#]/.test(part));
  return (
    kept
      .join(" ")
      .normalize("NFC")
      .toLowerCase()
      .match(/\p{L}+/gu) ?? []
  );
}

function isMostlyLatin(words: string[]): boolean {
  const letters = words.join("");
  return (letters.match(/\p{Script=Latin}/gu)?.length ?? 0) * 2 >= Array.from(letters).length;
}

/** FNV-1a, matching training/train_language_model.py, which learned a weight for each bucket. */
function weightOf(group: string): number {
  let code = 2166136261;
  for (const letter of group) {
    code = Math.imul(code ^ letter.codePointAt(0)!, 16777619) >>> 0;
  }
  return WEIGHTS[code % WEIGHTS.length];
}

/** Above zero leans towards English. More text counts as more evidence either way. */
function leaning(words: string[]): number {
  const letters = Array.from(` ${words.join(" ")} `);
  const groups = words.map((word) => ` ${word} `);
  for (let length = 1; length <= LONGEST_GROUP; length++) {
    for (let start = 0; start + length <= letters.length; start++) {
      groups.push(letters.slice(start, start + length).join(""));
    }
  }
  const total = groups.reduce((sum, group) => sum + weightOf(group), 0);
  return (total * model.scale) / Math.sqrt(groups.length) + model.bias;
}

/** Whether a message is probably in another language, which the sentiment model never learned. */
export function looksForeign(text: string): boolean {
  const words = wordsOf(text);
  if (!isMostlyLatin(words)) return true;
  return words.length >= MIN_WORDS && leaning(words) < model.threshold;
}
