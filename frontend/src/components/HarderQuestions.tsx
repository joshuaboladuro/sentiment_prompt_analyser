import {
  HARDER_QUESTIONS,
  HARDER_SKILLS,
  NEVER_RIGHT,
  ORDERS,
  SMALL_MODEL_SCORES,
  type SmallModelScore,
} from "@/study/harder";
import { Card } from "./Card";
import { Meter } from "./Meter";
import { Section } from "./Section";
import { percent } from "./ShareList";

const best = SMALL_MODEL_SCORES[0];
const takenLiterally = NEVER_RIGHT.find(({ skill }) => skill === "Sarcasm")!;

const INFO = (
  <>
    {HARDER_QUESTIONS.length} new questions, written for this project after the set above turned out
    too easy. Each was asked {ORDERS.length} times with the options in a different order, so a model
    cannot do well by liking one letter. Guessing would score about 33.3%. The models are open
    weight, shrunk to about 4 bits and run on an ordinary processor. The larger models in the table
    above have not been asked these yet, and a gap of a few points between two models can be luck.
  </>
);

/** Shows how models small enough for a laptop do on a set written to be harder. */
export function HarderQuestions() {
  return (
    <Card aria-label="Harder questions">
      <Section title="Harder questions, for models that fit on a laptop" info={INFO}>
        <p className="text-sm text-soft">
          {best.model.name} did best, with {percent(best.right)} of its answers right.{" "}
          {NEVER_RIGHT.length} of the {HARDER_QUESTIONS.length} beat every model every time,
          including this one, which they all took as praise.
        </p>
        <blockquote className="mt-3 text-ink">{takenLiterally.text}</blockquote>
        <div
          tabIndex={0}
          role="region"
          aria-label="Harder questions table"
          className="mt-4 overflow-x-auto"
        >
          <table className="w-full text-sm text-ink">
            <thead className="text-xs text-muted">
              <tr className="align-bottom">
                <th className="py-2 pr-3 text-left font-medium">Model</th>
                <th className="min-w-28 px-2 py-2 text-left font-medium">Answers right</th>
                <th className="px-2 py-2 text-right font-medium">Right every time</th>
                {HARDER_SKILLS.map((skill) => (
                  <th key={skill} className="min-w-[4.25rem] px-1 py-2 text-center font-medium">
                    {skill}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SMALL_MODEL_SCORES.map((score) => (
                <ModelRow key={score.model.id} {...score} />
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </Card>
  );
}

function ModelRow({ model, right, rightEveryTime, bySkill }: SmallModelScore) {
  return (
    <tr className="border-t border-line transition-colors hover:bg-sunken">
      <th className="whitespace-nowrap py-2 pr-3 text-left font-medium">
        {model.name}
        <span className="block text-xs font-normal text-muted">
          {model.maker}, {model.gigabytes} GB
        </span>
      </th>
      <td className="px-2 py-2">
        <span className="mb-1.5 block font-semibold tabular-nums">{percent(right)}</span>
        <Meter value={right} />
      </td>
      <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums">
        {rightEveryTime} of {HARDER_QUESTIONS.length}
      </td>
      {bySkill.map((share, index) => (
        <td key={HARDER_SKILLS[index]} className="p-0.5">
          <span
            className={`block rounded py-2 text-center text-xs tabular-nums ${shadeFor(share)}`}
          >
            {percent(share)}
          </span>
        </td>
      ))}
    </tr>
  );
}

/** The weaker the skill, the darker its cell, in the same shades as the study's own table. */
function shadeFor(share: number): string {
  if (share >= 0.95) return "text-muted";
  if (share >= 0.8) return "bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100";
  if (share >= 0.65) return "bg-amber-200 text-amber-950 dark:bg-amber-900 dark:text-amber-50";
  if (share >= 0.5) return "bg-orange-300 text-orange-950 dark:bg-orange-800 dark:text-orange-50";
  return "bg-orange-400 text-orange-950 dark:bg-orange-700 dark:text-white";
}
