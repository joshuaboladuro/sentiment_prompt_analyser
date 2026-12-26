import { findModel } from "@/agent/models";
import { citedPassages } from "@/library/citations";
import type { Evidence, Lane } from "@/library/race";
import type { Race } from "@/library/useRace";
import { AnswerText } from "./AnswerText";
import { QUIET_BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { formatDollars, formatSeconds } from "./raceFormat";
import { RESTING_DETAIL } from "./restingDetail";
import { Section } from "./Section";

export const modelName = (id: string) => findModel(id)?.name ?? id;

interface Props {
  race: Race;
  onKeep: (model: string) => void;
}

export function RaceView({ race, onKeep }: Props) {
  const { question, evidence, lanes, winner } = race;
  const columns =
    lanes.length === 1 ? "" : lanes.length === 2 ? "md:grid-cols-2" : "lg:grid-cols-3";
  return (
    <section aria-label="Answers" aria-live="polite" className="space-y-4">
      <h2 className="break-words text-xl font-semibold text-ink">{question}</h2>
      <div className={`grid grid-cols-1 gap-4 ${columns}`}>
        {lanes.map(({ model, lane }) => (
          <Card
            key={model}
            aria-label={modelName(model)}
            className={`flex flex-col gap-4 ${winner === model ? "border-accent" : ""}`}
          >
            <h3 className="font-semibold text-ink">{modelName(model)}</h3>
            <LaneBody lane={lane} passagesGiven={evidence?.passages.length ?? 0} />
            {lane.state === "answered" && (
              <div className="mt-auto">
                {winner === model ? (
                  <p className="text-sm font-medium text-accent">Kept as the best answer</p>
                ) : (
                  winner === null && (
                    <button type="button" onClick={() => onKeep(model)} className={QUIET_BUTTON}>
                      Best answer, keep it
                    </button>
                  )
                )}
              </div>
            )}
          </Card>
        ))}
      </div>
      {evidence && <EvidenceList evidence={evidence} lanes={lanes} />}
    </section>
  );
}

function LaneBody({ lane, passagesGiven }: { lane: Lane; passagesGiven: number }) {
  if (lane.state === "running") {
    return <p className="text-sm text-muted">Reading and writing...</p>;
  }
  if (lane.state === "stopped") {
    const { reason } = lane;
    return (
      <p className="text-sm text-soft">
        {reason.status === "resting" && RESTING_DETAIL[reason.reason]}
        {reason.status === "invalid" && reason.message}
      </p>
    );
  }
  const { answer, milliseconds, dollars, support } = lane;
  const madeUp = citedPassages(answer).filter((number) => number < 1 || number > passagesGiven);
  return (
    <>
      <AnswerText text={answer || "This model sent back an empty answer."} />
      <dl className="grid grid-cols-3 gap-2 text-sm">
        <Figure name="Time" value={formatSeconds(milliseconds)} />
        <Figure name="Cost of 1,000" value={formatDollars(dollars)} />
        <Figure
          name="Backed"
          value={support.sentences > 0 ? `${support.backed} of ${support.sentences}` : "No claims"}
        />
      </dl>
      {support.unbacked.length > 0 && (
        <details className="text-sm text-soft">
          <summary className="cursor-pointer">Few words in common with the passages</summary>
          <ul className="mt-2 space-y-2 border-l-2 border-amber-400 pl-3">
            {support.unbacked.map((sentence, index) => (
              <li key={index} className="break-words">
                {sentence}
              </li>
            ))}
          </ul>
        </details>
      )}
      {madeUp.length > 0 && (
        <p className="text-sm text-amber-800 dark:text-amber-300">
          Points to {madeUp.map((number) => `[${number}]`).join(", ")}, which it was never given.
        </p>
      )}
    </>
  );
}

function Figure({ name, value }: { name: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{name}</dt>
      <dd className="font-medium tabular-nums text-ink">{value}</dd>
    </div>
  );
}

/** The names of the models whose answers point to a passage. */
function citedBy(passage: number, lanes: Race["lanes"]): string[] {
  return lanes
    .filter(({ lane }) => lane.state === "answered" && citedPassages(lane.answer).includes(passage))
    .map(({ model }) => modelName(model));
}

interface EvidenceListProps {
  evidence: Evidence;
  lanes: Race["lanes"];
}

function EvidenceList({ evidence: { passages, memories }, lanes }: EvidenceListProps) {
  return (
    <Card aria-label="What the models were given">
      <Section
        title="What the models were given"
        info="Backed counts the sentences in an answer that take at least half of their words, and every number, from these passages. It points to where a model may have brought in something of its own. It misses some and flags some that are fine, so read it as a hint. A sentence that only says the passages leave the question open is not counted. The figures are at the foot of the page."
      >
        <ol className="space-y-3 text-sm">
          {passages.map(({ text, source, similarity }, index) => {
            const models = citedBy(index + 1, lanes);
            return (
              <li key={index} className="flex gap-3">
                <span className="tabular-nums text-muted">[{index + 1}]</span>
                <div className="min-w-0">
                  <p className="break-words text-ink">{text}</p>
                  <p className="mt-0.5 text-xs tabular-nums text-muted">
                    {similarity.toFixed(3)} similarity, from {source}
                    {models.length > 0 && `, cited by ${models.join(", ")}`}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
        {memories.length > 0 && (
          <>
            <h4 className="mt-5 text-sm font-medium text-ink">Remembered from before</h4>
            <ul className="mt-2 space-y-2 text-sm">
              {memories.map(({ id, question, similarity }) => (
                <li key={id} className="break-words text-soft">
                  {question}{" "}
                  <span className="text-xs tabular-nums text-muted">
                    {similarity.toFixed(3)} similarity
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>
    </Card>
  );
}
