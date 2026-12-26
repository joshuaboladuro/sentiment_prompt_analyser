import type { ReactNode } from "react";
import { toTenths } from "@/analysis/percent";
import { LABELS, type Label, type Scores } from "@/analysis/types";
import { LABEL_STYLE } from "./labelStyle";

const RADIUS = 70;
const TENTHS_IN_WHOLE = 1000;

interface Props {
  /** Null draws an empty ring. */
  scores: Scores | null;
  /** The share to pick out, with the others stepping back. */
  active?: Label | null;
  onActive?: (label: Label | null) => void;
  /** What sits in the middle. */
  children?: ReactNode;
}

/** The three shares as one ring, so the balance between them reads at a glance. */
export function ScoreRing({ scores, active = null, onActive, children }: Props) {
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
                strokeWidth={active === label ? 18 : 13}
                opacity={active && active !== label ? 0.3 : 1}
                onPointerEnter={() => onActive?.(label)}
                onPointerLeave={() => onActive?.(null)}
                pathLength={TENTHS_IN_WHOLE}
                strokeDasharray={`${tenths[label]} ${TENTHS_IN_WHOLE}`}
                strokeDashoffset={-start}
                className="transition-[stroke-dasharray,stroke-dashoffset,stroke-width,opacity] duration-500 ease-out"
              />
            );
          })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center *:pointer-events-auto">
        {children}
      </div>
    </div>
  );
}
