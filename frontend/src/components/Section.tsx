"use client";

import { Info } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

interface Props {
  title: ReactNode;
  /** How to read what is shown. It stays out of the way until someone asks for it. */
  info?: ReactNode;
  /** Buttons that sit at the end of the heading. */
  actions?: ReactNode;
  children?: ReactNode;
}

/** A heading with its content, and an explanation one tap away instead of always on the page. */
export function Section({ title, info, actions, children }: Props) {
  const [open, setOpen] = useState(false);
  const infoId = useId();

  return (
    <div>
      <div className="mb-3 flex min-h-7 flex-wrap items-center gap-x-1 gap-y-2">
        <div className="flex items-center gap-1">
          <h2 className="text-sm font-medium text-ink">{title}</h2>
          {info && (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={infoId}
              onClick={() => setOpen(!open)}
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted transition hover:text-ink aria-expanded:text-accent"
            >
              <Info size={15} aria-hidden />
              <span className="sr-only">What this means</span>
            </button>
          )}
        </div>
        {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
      </div>
      {info && (
        <div
          id={infoId}
          hidden={!open}
          className="mb-4 rounded-lg bg-sunken px-3 py-2.5 text-sm leading-relaxed text-soft"
        >
          {info}
        </div>
      )}
      {children}
    </div>
  );
}
