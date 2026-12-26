import repeats from "@/study/repeats.json";

export const LOWEST = Math.min(...repeats.right);
export const HIGHEST = Math.max(...repeats.right);
const MARKS = Array.from({ length: HIGHEST - LOWEST + 1 }, (_, index) => LOWEST + index);
const runsAt = (mark: number) => repeats.right.filter((right) => right === mark).length;

/** One dot for each run of the study, stacked over the mark it ended on. */
export function RepeatSpread({ className = "" }: { className?: string }) {
  return (
    <ol className={`flex items-end gap-1 ${className}`} aria-label="Runs that ended on each score">
      {MARKS.map((mark) => (
        <li key={mark} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
          {Array.from({ length: runsAt(mark) }, (_, run) => (
            <span key={run} aria-hidden className="size-4 rounded-full bg-accent" />
          ))}
          <span className="w-full border-t border-line pt-1.5 text-center text-xs tabular-nums text-muted">
            {mark}
            <span className="sr-only">: {runsAt(mark)} runs</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
