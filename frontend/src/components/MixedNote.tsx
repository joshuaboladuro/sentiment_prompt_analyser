import { Split } from "lucide-react";
import type { MixedReading } from "@/analysis/mixed";
import { Notice } from "./Notice";

function reads(count: number): string {
  return count === 1 ? "reads" : "read";
}

/** Says so when one overall label would hide a disagreement between the sentences. */
export function MixedNote({ mixed }: { mixed: MixedReading }) {
  return (
    <Notice icon={Split}>
      <span className="font-semibold">Mixed message.</span> {mixed.positive} of {mixed.total}{" "}
      sentences {reads(mixed.positive)} positive and {mixed.negative} {reads(mixed.negative)}{" "}
      negative.
    </Notice>
  );
}
