import repeats from "@/study/repeats.json";
import { QUESTIONS } from "@/study/study";
import { Card } from "./Card";
import { HIGHEST, LOWEST, RepeatSpread } from "./RepeatSpread";
import { Section } from "./Section";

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
          The score of {repeats.name} ran from {LOWEST} to {HIGHEST}, and {repeats.changed} of the{" "}
          {QUESTIONS.length} questions got a different answer at least once. A few marks between two
          models in the table can be luck.
        </p>
        <RepeatSpread className="mt-5" />
      </Section>
    </Card>
  );
}
