import { formatTenths, toTenths } from "@/analysis/percent";
import { LABELS, type Scores } from "@/analysis/types";
import { DistributionBar } from "./DistributionBar";
import { LABEL_STYLE } from "./labelStyle";

/** How a set of messages splits between the labels, as a thin bar and its three percentages. */
export function LabelSplit({ shares }: { shares: Scores }) {
  const tenths = toTenths(shares);

  return (
    <>
      <DistributionBar scores={shares} thin />
      <p className="mt-2 flex flex-wrap gap-x-3 text-xs tabular-nums">
        {LABELS.map((label) => (
          <span key={label} className={LABEL_STYLE[label].text}>
            {LABEL_STYLE[label].name} {formatTenths(tenths[label])}
          </span>
        ))}
      </p>
    </>
  );
}
