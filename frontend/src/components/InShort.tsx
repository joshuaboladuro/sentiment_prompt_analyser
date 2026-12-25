import { inShort, type Measured } from "@/analysis/inShort";
import { CopyButton } from "./CopyButton";

/** The measurements below, said in a sentence or two for anyone who will not read the bars. */
export function InShort(measured: Measured) {
  const summary = inShort(measured).join(" ");
  return (
    <section aria-label="In short">
      <div className="mb-2 flex items-center justify-between gap-4">
        <h2 className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          In short
        </h2>
        <CopyButton value={() => summary} label="Copy summary" copiedLabel="Summary copied" />
      </div>
      <p className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">{summary}</p>
    </section>
  );
}
