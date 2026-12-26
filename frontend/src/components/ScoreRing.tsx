import type { ReactNode } from "react";
import { toTenths } from "@/analysis/percent";
import { LABELS, type Scores } from "@/analysis/types";
import { LABEL_STYLE } from "./labelStyle";

const RADIUS = 70;
const TENTHS_IN_WHOLE = 1000;

interface Props {
  /** Null draws an empty ring. */
  scores: Scores | null;
  /** What sits in the middle. */
  children?: ReactNode;
}

/** The three shares as one ring, so the balance between them reads at a glance. */
export function ScoreRing({ scores, children }: Props) {
  const tenths = scores && toTenths(scores);
  let drawn = 0;

  return (
    <div className="relative size-40 shrink-0">
      <svg viewBox="0 0 160 160" className="-rotate-90" aria-hidden>
        <circle cx="80" cy="80" r={RADIUS} fill="none" strokeWidth="13" className="stroke-track" />
        {tenths &&
          LABELS.map((label) => {
            const start = drawn;
            drawn += tenths[label];
            return (
              <circle
                key={label}
                cx="80"
                cy="80"
                r={RADIUS}
                fill="none"
                stroke={LABEL_STYLE[label].color}
                strokeWidth="13"
                pathLength={TENTHS_IN_WHOLE}
                strokeDasharray={`${tenths[label]} ${TENTHS_IN_WHOLE}`}
                strokeDashoffset={-start}
                className="transition-[stroke-dasharray,stroke-dashoffset] duration-500 ease-out"
              />
            );
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}
