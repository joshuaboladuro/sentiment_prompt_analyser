import { inShort, type Measured } from "@/analysis/inShort";
import { CopyButton } from "./CopyButton";

/** The measurements said in a sentence or two, for anyone who will not read the figures. */
export function InShort(measured: Measured) {
  const summary = inShort(measured).join(" ");
  return (
    <section aria-label="In short" className="flex items-start gap-2">
      <p className="flex-1 leading-relaxed text-soft">{summary}</p>
      <CopyButton
        value={() => summary}
        label="Copy summary"
        copiedLabel="Summary copied"
        iconOnly
      />
    </section>
  );
}
