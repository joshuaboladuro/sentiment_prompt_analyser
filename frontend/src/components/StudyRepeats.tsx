import repeats from "@/study/repeats.json";
import { QUESTIONS } from "@/study/study";
import { Card } from "./Card";
import { Section } from "./Section";

const lowest = Math.min(...repeats.right);
const highest = Math.max(...repeats.right);
const MARKS = Array.from({ length: highest - lowest + 1 }, (_, index) => lowest + index);
const runsAt = (mark: number) => repeats.right.filter((right) => right === mark).length;

/** Shows how far one model's score moves when nothing but chance has changed. */
export function StudyRepeats() {
  return (
    <Card aria-label="How much is chance">
      <Section
        title={`The same model, asked ${repeats.right.length} times`}
        info={
          <>
            {repeats.name}, shrunk to 4 bits and run on an ordinary processor, answered all{" "}
            {QUESTIONS.length} questions {repeats.right.length} times over at a temperature of{" "}
            {repeats.temperature}, which leaves it plenty of room to vary. It is not the hosted copy
            in the table, so only the spread matters here. Another model may move more or less.
          </>
        }
      >
        <p className="text-sm text-soft">
          The score of {repeats.name} ran from {lowest} to {highest}, and {repeats.changed} of the{" "}
          {QUESTIONS.length} questions got a different answer at least once. A few marks between two
          models in the table can be luck.
        </p>
        <ol className="mt-5 flex items-end gap-1" aria-label="Runs that ended on each score">
          {MARKS.map((mark) => (
            <li key={mark} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
              {Array.from({ length: runsAt(mark) }, (_, run) => (
                <span key={run} aria-hidden className="size-4 rounded-full bg-accent" />
              ))}
              <span className="w-full border-t border-line pt-1.5 text-center text-xs tabular-nums text-muted">
                {mark}
                <span className="sr-only">: {runsAt(mark)} runs</span>
              </span>
            </li>
          ))}
        </ol>
      </Section>
    </Card>
  );
}
