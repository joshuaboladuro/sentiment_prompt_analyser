import type { KeyboardEvent, ReactNode } from "react";

/** The short names keep all seven tabs on one row of a phone. */
export const MODES = [
  { id: "single", name: "One message", short: "Message" },
  { id: "compare", name: "Compare", short: "Compare" },
  { id: "batch", name: "Batch", short: "Batch" },
  { id: "search", name: "Search", short: "Search" },
  { id: "agent", name: "Chat", short: "Chat" },
  { id: "lab", name: "Model lab", short: "Lab" },
  { id: "study", name: "Study", short: "Study" },
] as const;

export type Mode = (typeof MODES)[number]["id"];

const tabId = (mode: Mode) => `tab-${mode}`;
const panelId = (mode: Mode) => `panel-${mode}`;

/** The mode an arrow, Home or End key moves to, or null for any other key. */
export function modeForKey(key: string, current: Mode): Mode | null {
  const index = MODES.findIndex(({ id }) => id === current);
  const last = MODES.length - 1;
  const target = {
    ArrowRight: index === last ? 0 : index + 1,
    ArrowLeft: index === 0 ? last : index - 1,
    Home: 0,
    End: last,
  }[key];
  return target === undefined ? null : MODES[target].id;
}

export function ModeTabs({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  const moveWithKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = modeForKey(event.key, mode);
    if (!next) return;
    event.preventDefault();
    onChange(next);
    document.getElementById(tabId(next))?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="What to analyse"
      onKeyDown={moveWithKeys}
      className="flex flex-wrap self-stretch rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900 sm:inline-flex sm:self-start"
    >
      {MODES.map(({ id, name, short }) => (
        <button
          key={id}
          type="button"
          role="tab"
          id={tabId(id)}
          aria-label={name}
          aria-selected={mode === id}
          aria-controls={panelId(id)}
          tabIndex={mode === id ? 0 : -1}
          onClick={() => onChange(id)}
          className={`flex-1 whitespace-nowrap rounded-lg px-1 py-1.5 text-xs font-medium transition sm:flex-none sm:px-4 sm:text-sm ${
            mode === id
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
              : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-50"
          }`}
        >
          <span className="sm:hidden">{short}</span>
          <span className="max-sm:hidden">{name}</span>
        </button>
      ))}
    </div>
  );
}

interface PanelProps {
  mode: Mode;
  active: Mode;
  children: ReactNode;
}

/** Stays mounted while hidden so switching tabs keeps what was typed in each. */
export function ModePanel({ mode, active, children }: PanelProps) {
  return (
    <div role="tabpanel" id={panelId(mode)} aria-labelledby={tabId(mode)} hidden={mode !== active}>
      {children}
    </div>
  );
}
