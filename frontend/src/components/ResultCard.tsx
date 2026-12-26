"use client";

import { topLabel, type Label, type SentimentResult } from "@/analysis/types";
import { AnimatedFace } from "./AnimatedFace";
import { LABEL_STYLE } from "./labelStyle";
import { ScoreLegend } from "./ScoreLegend";
import { ScoreRing } from "./ScoreRing";
import { usePointed } from "./usePointed";

/** Resting on a share picks it out on the ring and shows how that reading would look on the face. */
export function ResultCard({ result }: { result: SentimentResult }) {
  const [active, setActive] = usePointed<Label>();
  const label = active ?? topLabel(result.scores);

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
      <ScoreRing scores={result.scores} active={active} onActive={setActive}>
        <AnimatedFace label={label} color={LABEL_STYLE[label].color} />
      </ScoreRing>
      <ScoreLegend scores={result.scores} active={active} onActive={setActive} />
    </div>
  );
}
