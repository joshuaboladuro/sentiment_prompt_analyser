import type { ReactNode } from "react";

interface Props {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}

/** One choice in a small group where only one can be on. */
export function Pill({ pressed, onClick, children }: Props) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-sm transition ${
        pressed ? "border-ink bg-ink text-page" : "border-line text-soft hover:border-muted"
      }`}
    >
      {children}
    </button>
  );
}
