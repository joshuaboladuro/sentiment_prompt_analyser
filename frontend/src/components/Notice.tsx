import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** A short warning beside a figure that would mislead on its own. */
export function Notice({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <p className="flex items-start gap-2.5 rounded-lg bg-amber-500/10 px-3 py-2.5 text-sm text-ink">
      <Icon size={16} aria-hidden className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-400" />
      <span>{children}</span>
    </p>
  );
}
