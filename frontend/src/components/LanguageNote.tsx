import { Languages } from "lucide-react";
import { Notice } from "./Notice";

interface Props {
  /** How many of the messages are probably not in English. */
  foreign: number;
  total: number;
}

/** Says so when the scores are for a language the sentiment model never learned. */
export function LanguageNote({ foreign, total }: Props) {
  if (foreign === 0) return null;
  return (
    <Notice icon={Languages}>
      <span className="font-semibold">
        {total === 1
          ? "This may not be in English."
          : `${foreign} of ${total} messages may not be in English.`}
      </span>{" "}
      The model only learned English, so in most other languages its scores are close to a guess.
    </Notice>
  );
}
