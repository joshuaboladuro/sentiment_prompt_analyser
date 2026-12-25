"use client";

import { formatTenths, toTenths } from "@/analysis/percent";
import { topLabel, type SentimentResult } from "@/analysis/types";
import { AnimatedFace } from "./AnimatedFace";
import { DistributionBar } from "./DistributionBar";
import { LABEL_STYLE } from "./labelStyle";
import { ScoreBars } from "./ScoreBars";

export function ResultCard({ result }: { result: SentimentResult }) {
  const label = topLabel(result.scores);
  const { name, color, text } = LABEL_STYLE[label];
  const tenths = toTenths(result.scores);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-5">
        <div className="shrink-0">
          <AnimatedFace key={label} label={label} color={color} />
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Overall
          </p>
          <p className={`text-3xl font-semibold tracking-tight ${text}`}>{name}</p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            <span className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {formatTenths(tenths[label])}
            </span>{" "}
            probability
          </p>
        </div>
      </div>
      <DistributionBar scores={result.scores} />
      <ScoreBars scores={result.scores} />
    </div>
  );
}
