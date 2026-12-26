interface Props {
  /** From 0 to 1. Anything outside is drawn at the nearest end. */
  value: number;
  /** Draws the bar in a quieter shade. */
  faded?: boolean;
  className?: string;
}

/** A thin bar beside a figure. The figure carries the meaning, so the bar is hidden from screen readers. */
export function Meter({ value, faded = false, className = "" }: Props) {
  const width = Math.min(Math.max(value, 0), 1) * 100;
  return (
    <span
      aria-hidden
      className={`block h-1.5 overflow-hidden rounded-full bg-track transition-transform duration-200 group-hover:scale-y-175 ${className}`}
    >
      <span
        className={`block h-full rounded-full transition-[width] duration-500 ${faded ? "bg-faint" : "bg-accent"}`}
        style={{ width: `${width}%` }}
      />
    </span>
  );
}
