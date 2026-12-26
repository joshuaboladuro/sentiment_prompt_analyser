import {
  FlaskConical,
  GitCompareArrows,
  GraduationCap,
  LayoutList,
  MessageSquareText,
  Search,
  Sparkles,
} from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";

/** Short names, so all seven fit on one row of a phone. */
export const MODES = [
  { id: "single", name: "Message", icon: MessageSquareText },
  { id: "compare", name: "Compare", icon: GitCompareArrows },
  { id: "batch", name: "Batch", icon: LayoutList },
  { id: "search", name: "Search", icon: Search },
  { id: "agent", name: "Chat", icon: Sparkles },
  { id: "lab", name: "Model lab", icon: FlaskConical },
  { id: "study", name: "Study", icon: GraduationCap },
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
      className="max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:grid max-md:grid-cols-7 max-md:border-t max-md:bg-surface max-md:pb-[env(safe-area-inset-bottom)] md:ml-3 md:flex md:h-full md:items-stretch md:gap-1"
    >
      {MODES.map(({ id, name, icon: Icon }) => (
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
          className={`group flex items-center whitespace-nowrap font-medium transition max-md:flex-col max-md:gap-1 max-md:py-2 max-md:text-[10.5px] md:gap-2 md:border-b-2 md:px-3 md:text-sm ${
            mode === id ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
          }`}
        >
          <Icon
            size={17}
            strokeWidth={mode === id ? 2.4 : 1.8}
            aria-hidden
            className="transition duration-300 group-hover:-translate-y-0.5 group-hover:-rotate-12 group-hover:scale-125 motion-reduce:transform-none md:max-xl:hidden"
          />
          {name}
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
