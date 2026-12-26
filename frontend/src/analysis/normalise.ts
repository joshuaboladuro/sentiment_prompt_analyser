import { readable } from "./readable";

/**
 * Masks user names and links the way the TweetEval training data does, so the
 * model sees text in the same shape it was trained on.
 */
export function normalise(text: string): string {
  return readable(text.replace(/@\w+/g, "@user").replace(/https?:\/\/\S+/g, "http"));
}
