import { spaceEmoji } from "./emoji";

/**
 * Masks user names and links the way the TweetEval training data does, so the
 * model sees text in the same shape it was trained on.
 */
export function normalise(text: string): string {
  return spaceEmoji(text.replace(/@\w+/g, "@user").replace(/https?:\/\/\S+/g, "http"));
}
