import { useMemo, type ReactNode } from "react";
import { countEmotions, summarise, type BatchResult } from "@/analysis/batch";
import { looksForeign } from "@/analysis/language";
import type { Label } from "@/analysis/types";
import { BatchTable } from "./BatchTable";
import { Card } from "./Card";
import { EmojiNote } from "./EmojiNote";
import { LanguageNote } from "./LanguageNote";
import { Meter } from "./Meter";
import { ScoreLegend } from "./ScoreLegend";
import { ScoreRing } from "./ScoreRing";
import { Section } from "./Section";
import { usePointed } from "./usePointed";

const EMOTIONS_SHOWN = 5;

interface Props {
  results: BatchResult[];
  /** The ways to take the results away. */
  actions: ReactNode;
}

export function BatchResults({ results, actions }: Props) {
  const { total, counts, shares } = summarise(results);
  const [active, setActive] = usePointed<Label>();
  const emotions = countEmotions(results).slice(0, EMOTIONS_SHOWN);
  const foreign = useMemo(() => results.filter(({ text }) => looksForeign(text)).length, [results]);

  return (
    <Card aria-label="Batch results">
      <Section
        title="How they read"
        info="Each message counts once, under the label it scored highest for."
        actions={actions}
      >
        <div className="grid items-center gap-8 py-2 md:grid-cols-2 md:gap-12">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
            <ScoreRing scores={shares} active={active} onActive={setActive}>
              <span className="text-3xl font-semibold tabular-nums">
                {active ? counts[active] : total}
              </span>
              <span className="text-sm text-muted">
                {active ?? (total === 1 ? "message" : "messages")}
              </span>
            </ScoreRing>
            <ScoreLegend
              scores={shares}
              active={active}
              onActive={setActive}
              detail={(label) => `${counts[label]} of ${total}`}
            />
          </div>
          {emotions.length > 0 && (
            <div>
              <h3 className="mb-3 text-sm text-muted">Most common emotions</h3>
              <ul className="space-y-2.5">
                {emotions.map(([label, count]) => (
                  <li
                    key={label}
                    className="group grid grid-cols-[7.5rem_1fr_2rem] items-center gap-3 text-sm"
                  >
                    <span className="capitalize">{label}</span>
                    <Meter value={count / emotions[0][1]} />
                    <span className="text-right font-medium tabular-nums">{count}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <LanguageNote foreign={foreign} total={total} />
        <EmojiNote texts={results.map(({ text }) => text)} />
      </Section>

      <BatchTable results={results} counts={counts} />
    </Card>
  );
}
