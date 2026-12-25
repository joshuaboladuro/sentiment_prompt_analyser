export const MODES = [
  { id: "single", name: "One message" },
  { id: "compare", name: "Compare" },
  { id: "batch", name: "Batch" },
  { id: "search", name: "Search" },
] as const;

export type Mode = (typeof MODES)[number]["id"];

export function ModeTabs({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  return (
    <div
      role="tablist"
      aria-label="What to analyse"
      className="inline-flex self-start rounded-xl border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900"
    >
      {MODES.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={mode === id}
          onClick={() => onChange(id)}
          className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition sm:px-4 ${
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
