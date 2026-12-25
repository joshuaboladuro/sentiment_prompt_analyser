import { toTenths } from "@/analysis/percent";
import { LABELS, type Scores } from "@/analysis/types";
import { LABEL_STYLE } from "./labelStyle";

/** One bar split three ways, so the balance between the classes reads at a glance. */
export function DistributionBar({ scores, thin = false }: { scores: Scores; thin?: boolean }) {
  const tenths = toTenths(scores);
  const height = thin ? "h-1.5" : "h-3";

  return (
    <div className={`flex ${height} w-full overflow-hidden rounded-full`} aria-hidden>
      {LABELS.map((label) => (
        <div
          key={label}
          className="h-full transition-[width] duration-500 ease-out"
          style={{ width: `${tenths[label] / 10}%`, background: LABEL_STYLE[label].color }}
        />
      ))}
    </div>
  );
}
