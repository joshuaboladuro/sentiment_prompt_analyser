import type { Memory } from "@/library/store";
import { Card } from "./Card";

interface Props {
  memories: Memory[];
  onForget: (id: number) => void;
}

/** The answers the visitor kept, which later questions like them can draw on. */
export function MemoryList({ memories, onForget }: Props) {
  return (
    <Card aria-label="Memory">
      <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">Memory</h2>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        Answers you kept. A similar question later starts from them.
      </p>
      <ul className="mt-3 max-h-80 divide-y divide-zinc-100 overflow-y-auto text-sm dark:divide-zinc-800">
        {memories.map(({ id, question, answer }) => (
          <li key={id} className="flex items-start gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="break-words font-medium text-zinc-800 dark:text-zinc-100">{question}</p>
              <p className="mt-1 line-clamp-2 break-words text-zinc-600 dark:text-zinc-300">
                {answer}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onForget(id)}
              aria-label={`Forget ${question}`}
              className="rounded px-2 py-1 text-zinc-600 underline hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-50"
            >
              Forget
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
