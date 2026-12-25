export const MODES = [
  { id: "single", name: "One message" },
  { id: "compare", name: "Compare" },
  { id: "batch", name: "Batch" },
  { id: "search", name: "Search" },
  { id: "agent", name: "Ask AI" },
] as const;

export type Mode = (typeof MODES)[number]["id"];

export function ModeTabs({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  return (
    <div
      role="tablist"
      aria-label="What to analyse"
      className="flex flex-wrap self-stretch rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900 sm:inline-flex sm:self-start"
    >
      {MODES.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={mode === id}
          onClick={() => onChange(id)}
          className={`flex-1 whitespace-nowrap rounded-lg px-1.5 py-1.5 text-[13px] font-medium transition sm:flex-none sm:px-4 sm:text-sm ${
            mode === id
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
              : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-50"
          }`}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
