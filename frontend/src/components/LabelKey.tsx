import { LABELS } from "@/analysis/types";
import { LABEL_STYLE } from "./labelStyle";

/** Says which colour stands for which label, for charts that colour their marks by sentiment. */
export function LabelKey({ className = "" }: { className?: string }) {
  return (
    <p className={`flex flex-wrap gap-x-4 text-xs text-zinc-600 dark:text-zinc-300 ${className}`}>
      {LABELS.map((label) => (
        <span key={label} className="flex items-center gap-1.5">
          <span
            aria-hidden
            className="h-2 w-2 rounded-full"
            style={{ background: LABEL_STYLE[label].color }}
          />
          {LABEL_STYLE[label].name}
        </span>
      ))}
    </p>
  );
}
