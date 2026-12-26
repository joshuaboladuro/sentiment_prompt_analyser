"use client";

import { topLabel, type SentimentResult } from "@/analysis/types";
import { AnimatedFace } from "./AnimatedFace";
import { LABEL_STYLE } from "./labelStyle";
import { ScoreLegend } from "./ScoreLegend";
import { ScoreRing } from "./ScoreRing";

export function ResultCard({ result }: { result: SentimentResult }) {
  const label = topLabel(result.scores);

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
      <ScoreRing scores={result.scores}>
        <AnimatedFace key={label} label={label} color={LABEL_STYLE[label].color} />
      </ScoreRing>
      <ScoreLegend scores={result.scores} />
    </div>
  );
}
