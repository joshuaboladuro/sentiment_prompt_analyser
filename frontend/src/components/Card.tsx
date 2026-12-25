import type { ComponentProps } from "react";

const BASE =
  "rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900";

/** A text box fills its card with no border of its own, so the card shows the focus instead. */
const FOCUSED_TEXT_BOX =
  "has-[textarea:focus]:border-indigo-500 has-[textarea:focus]:ring-1 has-[textarea:focus]:ring-indigo-500";

export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return <section className={`${BASE} ${FOCUSED_TEXT_BOX} ${className}`} {...props} />;
}
