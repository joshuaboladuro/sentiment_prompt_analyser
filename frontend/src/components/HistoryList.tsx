import { Trash2 } from "lucide-react";
import { formatTenths, toTenths } from "@/analysis/percent";
import { topLabel, type SentimentResult } from "@/analysis/types";
import { ICON_BUTTON } from "./buttonStyle";
import { LABEL_STYLE } from "./labelStyle";
import { Section } from "./Section";

interface Props {
  history: SentimentResult[];
  onPick: (text: string) => void;
  onClear: () => void;
}

export function HistoryList({ history, onPick, onClear }: Props) {
  if (history.length === 0) return null;

  return (
    <Section
      title="Recent"
      info="Kept in this browser only."
      actions={
        <button type="button" onClick={onClear} title="Clear history" className={ICON_BUTTON}>
          <Trash2 size={16} aria-hidden />
          <span className="sr-only">Clear history</span>
        </button>
      }
    >
      <ul className="divide-y divide-line">
        {history.map((entry) => {
          const label = topLabel(entry.scores);
          return (
            <li key={entry.text}>
              <button
                type="button"
                onClick={() => onPick(entry.text)}
                className="flex w-full items-center gap-3 py-2 text-left text-sm"
              >
                <span className="min-w-0 flex-1 truncate text-soft">{entry.text}</span>
                <span
                  className={`shrink-0 text-xs font-semibold tabular-nums ${LABEL_STYLE[label].text}`}
                >
                  {LABEL_STYLE[label].name} {formatTenths(toTenths(entry.scores)[label])}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
