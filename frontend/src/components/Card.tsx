import type { ComponentProps } from "react";

const BASE =
  "rounded-xl border border-line bg-surface p-5 transition-[border-color,box-shadow] duration-300 hover:border-faint hover:shadow-lg hover:shadow-black/5 sm:p-6";

/** A text box fills its card with no border of its own, so the card shows the focus instead. */
const FOCUSED_TEXT_BOX = "has-[textarea:focus]:border-accent";

export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return <section className={`${BASE} ${FOCUSED_TEXT_BOX} ${className}`} {...props} />;
}
