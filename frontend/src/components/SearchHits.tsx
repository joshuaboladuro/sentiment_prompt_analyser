import { formatTenths, toTenths } from "@/analysis/percent";
import type { SearchHit } from "@/analysis/search";
import { topLabel, type Scores } from "@/analysis/types";
import { LABEL_STYLE } from "./labelStyle";
import { Meter } from "./Meter";
import { Section } from "./Section";

interface Props {
  hits: SearchHit[];
  /** How many messages were searched. */
  total: number;
  /** Sentiment for the hits scored so far, by message text. */
  scores: ReadonlyMap<string, Scores>;
}

export function SearchHits({ hits, total, scores }: Props) {
  return (
    <Section
      title={`Closest ${hits.length} of ${total}`}
      info="The number is cosine similarity between sentence embeddings. 1.000 means the same meaning and values near 0 mean unrelated. The label beside it is the sentiment of that message."
    >
      <ol className="mt-1 divide-y divide-line">
        {hits.map((hit, position) => (
          <li key={position} className="py-3 text-sm">
            <p className="text-ink">{hit.text}</p>
            <div className="mt-2 flex items-center gap-3 text-xs">
              <Meter value={hit.similarity} className="flex-1" />
              <span className="font-semibold tabular-nums text-accent">
                {hit.similarity.toFixed(3)}
              </span>
              <Sentiment scores={scores.get(hit.text)} />
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

/** Keeps its width while the score is on its way, so the bars do not jump when it lands. */
function Sentiment({ scores }: { scores: Scores | undefined }) {
  if (!scores) return <span className="w-28" />;

  const label = topLabel(scores);
  return (
    <span className={`w-28 text-right font-medium tabular-nums ${LABEL_STYLE[label].text}`}>
      {LABEL_STYLE[label].name} {formatTenths(toTenths(scores)[label])}
    </span>
  );
}
