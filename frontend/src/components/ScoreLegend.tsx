import { formatTenths, toTenths } from "@/analysis/percent";
import { LABELS, topLabel, type Label, type Scores } from "@/analysis/types";
import { LABEL_STYLE } from "./labelStyle";

interface Props {
  scores: Scores;
  /** A second figure beside each share, such as how many messages it stands for. */
  detail?: (label: Label) => string;
}

/** All three shares to one decimal place, with the largest standing out. */
export function ScoreLegend({ scores, detail }: Props) {
  const tenths = toTenths(scores);
  const top = topLabel(scores);

  return (
    <dl className="w-full space-y-1.5">
      {LABELS.map((label) => (
        <div
          key={label}
          className={`flex items-center gap-2.5 ${label === top ? "font-semibold text-ink" : "text-soft"}`}
        >
          <span
            aria-hidden
            className="size-2.5 rounded-full"
            style={{ background: LABEL_STYLE[label].color }}
          />
          <dt className="mr-auto">{LABEL_STYLE[label].name}</dt>
          {detail && (
            <dd className="text-sm font-normal tabular-nums text-muted">{detail(label)}</dd>
          )}
          <dd className="w-16 text-right text-lg tabular-nums">{formatTenths(tenths[label])}</dd>
        </div>
      ))}
    </dl>
  );
}
