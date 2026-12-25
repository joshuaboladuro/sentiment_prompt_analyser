import type { ComponentProps } from "react";

const BASE =
  "rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900";

export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return <section className={`${BASE} ${className}`} {...props} />;
}
