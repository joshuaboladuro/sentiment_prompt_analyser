import type { MixedReading } from "@/analysis/mixed";

function reads(count: number): string {
  return count === 1 ? "reads" : "read";
}

export function MixedNote({ mixed }: { mixed: MixedReading }) {
  return (
    <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
      <span className="font-semibold">Mixed message.</span> {mixed.positive} of {mixed.total}{" "}
      sentences {reads(mixed.positive)} positive and {mixed.negative} {reads(mixed.negative)}{" "}
      negative. The overall score blends them, so check it sentence by sentence.
    </p>
  );
}
