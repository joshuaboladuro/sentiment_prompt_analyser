import type { ReactNode } from "react";

interface Props {
  title: string;
  /** What the test found, in a sentence or two. */
  finding: ReactNode;
  /** Where the test came from and how far to trust it. */
  note: ReactNode;
  /** The chart. */
  children: ReactNode;
}

/** One test of the app: what it found on the left and the chart on the right. */
export function EvalDetail({ title, finding, note, children }: Props) {
  return (
    <section className="grid gap-x-10 gap-y-5 lg:grid-cols-2">
      <div>
        <h2 className="font-semibold text-ink">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-soft">{finding}</p>
        <p className="mt-3 text-xs leading-relaxed text-muted">{note}</p>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}
