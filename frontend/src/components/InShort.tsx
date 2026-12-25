import { inShort, type Measured } from "@/analysis/inShort";

/** The measurements below, said in a sentence or two for anyone who will not read the bars. */
export function InShort(measured: Measured) {
  return (
    <section aria-label="In short">
      <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        In short
      </h2>
      <p className="text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
        {inShort(measured).join(" ")}
      </p>
    </section>
  );
}
