import type { SentimentResult } from "@/analysis/types";
import type { WordImpact } from "@/analysis/wordImpact";
import { SentenceBreakdown } from "./SentenceBreakdown";
import { WordImpactView } from "./WordImpactView";

interface Props {
  /** Null while the words are still being measured. */
  words: WordImpact[] | null;
  sentences: SentimentResult[];
}

/** The parts of a result that point back into the text itself: which words and which sentences. */
export function TextDetail({ words, sentences }: Props) {
  return (
    <div className="space-y-8">
      <WordImpactView words={words} />
      {sentences.length > 0 && <SentenceBreakdown sentences={sentences} />}
    </div>
  );
}
