import { X } from "lucide-react";
import type { Memory } from "@/library/store";
import { ICON_BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { Section } from "./Section";

interface Props {
  memories: Memory[];
  onForget: (id: number) => void;
}

/** The answers the visitor kept, which later questions like them can draw on. */
export function MemoryList({ memories, onForget }: Props) {
  return (
    <Card aria-label="Memory">
      <Section title="Memory" info="Answers you kept. A similar question later starts from them.">
        <ul className="max-h-80 divide-y divide-line overflow-y-auto text-sm">
          {memories.map(({ id, question, answer }) => (
            <li key={id} className="flex items-start gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="break-words font-medium text-ink">{question}</p>
                <p className="mt-1 line-clamp-2 break-words text-soft">{answer}</p>
              </div>
              <button
                type="button"
                onClick={() => onForget(id)}
                aria-label={`Forget ${question}`}
                title="Forget"
                className={ICON_BUTTON}
              >
                <X size={16} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </Section>
    </Card>
  );
}
