import { formatTenths, toTenths } from "@/analysis/percent";
import { LABELS, topLabel, type SentimentResult } from "@/analysis/types";
import { LABEL_STYLE } from "./labelStyle";

export function spokenScores({ scores }: SentimentResult): string {
  const tenths = toTenths(scores);
  const shares = LABELS.map((label) => `${LABEL_STYLE[label].name} ${formatTenths(tenths[label])}`);
  return `Overall ${LABEL_STYLE[topLabel(scores)].name}. ${shares.join(", ")}.`;
}

/**
 * Reads out one line when the scores change. Making the whole result a live region would read
 * every word, emotion and sentence again on each keystroke.
 */
export function ScoreAnnouncement({ result }: { result: SentimentResult | null }) {
  return (
    <p role="status" className="sr-only">
      {result && spokenScores(result)}
    </p>
  );
}
