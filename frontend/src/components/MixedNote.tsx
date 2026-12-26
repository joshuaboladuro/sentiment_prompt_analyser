import { Split } from "lucide-react";
import type { MixedReading } from "@/analysis/mixed";

function reads(count: number): string {
  return count === 1 ? "reads" : "read";
}

/** Says so when one overall label would hide a disagreement between the sentences. */
export function MixedNote({ mixed }: { mixed: MixedReading }) {
  return (
    <p className="flex items-start gap-2.5 rounded-lg bg-amber-500/10 px-3 py-2.5 text-sm text-ink">
      <Split size={16} aria-hidden className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-400" />
      <span>
        <span className="font-semibold">Mixed message.</span> {mixed.positive} of {mixed.total}{" "}
        sentences {reads(mixed.positive)} positive and {mixed.negative} {reads(mixed.negative)}{" "}
        negative.
      </span>
    </p>
  );
}
