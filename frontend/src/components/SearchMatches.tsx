import { summarise } from "@/analysis/batch";
import { formatTenths, toTenths } from "@/analysis/percent";
import type { SearchHit } from "@/analysis/search";
import { LABELS, type Scores } from "@/analysis/types";
import { DistributionBar } from "./DistributionBar";
import { LABEL_STYLE } from "./labelStyle";

interface Props {
  /** The messages at or above the minimum similarity. */
  matches: SearchHit[];
  /** How many messages were searched. */
  total: number;
  minimum: number;
  onMinimum: (minimum: number) => void;
  /** Sentiment for the messages scored so far, by message text. */
  scores: ReadonlyMap<string, Scores>;
}

/** Counts the messages close enough to the query and shows how those ones read. */
export function SearchMatches({ matches, total, minimum, onMinimum, scores }: Props) {
  return (
    <section aria-label="Matches" className="rounded-lg bg-sunken p-4">
      <h2 className="sr-only">Matches</h2>
      <p className="text-sm text-ink">
        <span className="text-2xl font-semibold tabular-nums">{matches.length}</span> of {total}{" "}
        {total === 1 ? "message" : "messages"} at {minimum.toFixed(2)} or closer
      </p>
      <Split matches={matches} scores={scores} />
      <label className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-soft">
        <span
          className="max-sm:w-full"
          title="Lower counts looser matches, higher keeps only the closest."
        >
          Count as a match from
        </span>
        <input
          type="range"
          min={0.1}
          max={0.6}
          step={0.05}
          value={minimum}
          onChange={(event) => onMinimum(Number(event.target.value))}
          className="flex-1 accent-accent"
        />
        <span className="w-8 text-right font-semibold tabular-nums">{minimum.toFixed(2)}</span>
      </label>
    </section>
  );
}

function Split({ matches, scores }: Pick<Props, "matches" | "scores">) {
  if (matches.length === 0) {
    return (
      <p className="mt-2 text-sm text-soft">
        Nothing is that close. Lower the line or describe it another way.
      </p>
    );
  }

  const scored = matches.flatMap(({ text }) => {
    const answer = scores.get(text);
    return answer ? [{ text, scores: answer }] : [];
  });
  if (scored.length < matches.length) {
    return <p className="mt-2 text-sm text-soft">Scoring the matches...</p>;
  }

  const summary = summarise(scored);
  const shares = toTenths(summary.shares);
  return (
    <>
      <dl className="mt-3 grid grid-cols-3 gap-4">
        {LABELS.map((label) => (
          <div key={label}>
            <dt className="text-xs text-soft">{LABEL_STYLE[label].name}</dt>
            <dd className={`text-lg font-semibold tabular-nums ${LABEL_STYLE[label].text}`}>
              {formatTenths(shares[label])}
            </dd>
            <dd className="text-xs tabular-nums text-muted">
              {summary.counts[label]} of {summary.total}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-3">
        <DistributionBar scores={summary.shares} thin />
      </div>
    </>
  );
}
