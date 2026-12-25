import { formatTenths, toTenths } from "@/analysis/percent";
import type { SearchHit } from "@/analysis/search";
import { topLabel, type Scores } from "@/analysis/types";
import { LABEL_STYLE } from "./labelStyle";

interface Props {
  hits: SearchHit[];
  /** How many messages were searched. */
  total: number;
  /** Sentiment for the hits scored so far, by message text. */
  scores: ReadonlyMap<string, Scores>;
}

export function SearchHits({ hits, total, scores }: Props) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        Closest {hits.length} of {total}
      </p>
      <ol className="mt-1 divide-y divide-zinc-100 dark:divide-zinc-800">
        {hits.map((hit, position) => (
          <li key={position} className="py-3 text-sm">
            <p className="text-zinc-800 dark:text-zinc-200">{hit.text}</p>
            <div className="mt-2 flex items-center gap-3 text-xs">
              <SimilarityBar similarity={hit.similarity} />
              <span className="font-semibold tabular-nums text-indigo-600 dark:text-indigo-300">
                {hit.similarity.toFixed(3)}
              </span>
              <Sentiment scores={scores.get(hit.text)} />
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
        The number is cosine similarity between sentence embeddings. 1.000 means the same meaning
        and values near 0 mean unrelated. The label beside it is the sentiment of that message.
      </p>
    </div>
  );
}

function SimilarityBar({ similarity }: { similarity: number }) {
  // Cosine similarity can dip below zero for unrelated text, which has no width to draw.
  const width = Math.min(Math.max(similarity, 0), 1) * 100;
  return (
    <span
      aria-hidden
      className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
    >
      <span className="block h-full rounded-full bg-indigo-500" style={{ width: `${width}%` }} />
    </span>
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
