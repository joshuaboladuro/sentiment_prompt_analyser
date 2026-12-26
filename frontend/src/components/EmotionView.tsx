import type { ModelStatus } from "@/analysis/client";
import { clearestEmotion, strongestEmotions, type Emotion } from "@/analysis/emotions";
import { formatTenths } from "@/analysis/percent";
import { ENOUGH_NAMED } from "@/evals/emotions";
import evaluation from "@/evals/emotions.json";
import { Meter } from "./Meter";
import { Section } from "./Section";
import { percent } from "./ShareList";
import { waitingMessage } from "./waitingMessage";

const SHOWN = 4;

const agreedFor = new Map(
  evaluation.byEmotion
    .filter(({ named }) => named >= ENOUGH_NAMED)
    .map(({ label, agreed }) => [label, agreed]),
);

/** Says how to read the scores and, when an emotion is named, how often people agreed with that one. */
function describe(clearest: Emotion | null): string {
  const agreed = clearest && agreedFor.get(clearest.label);
  return [
    "Each of the 28 emotions is scored on its own, so these do not add up to 100%. Faded rows are too weak to count, or less likely than no emotion at all.",
    `When this named an emotion for ${evaluation.all.named.toLocaleString("en-GB")} public comments, people had picked the same one ${percent(evaluation.all.agreed)} of the time.`,
    ...(agreed ? [`For ${clearest.label} it was ${percent(agreed)}.`] : []),
    "Read these as a guide.",
  ].join(" ");
}

function EmotionRow({ emotion }: { emotion: Emotion }) {
  return (
    <li
      className={`group grid grid-cols-[7.5rem_1fr_3.5rem] items-center gap-3 text-sm ${
        emotion.detected ? "text-ink" : "text-muted"
      }`}
    >
      <span className="capitalize">{emotion.label}</span>
      <Meter value={emotion.score} faded={!emotion.detected} />
      <span className="text-right font-medium tabular-nums">
        {formatTenths(Math.round(emotion.score * 1000))}
      </span>
    </li>
  );
}

interface Props {
  /** Null while the emotions for the current text are not known yet. */
  emotions: Emotion[] | null;
  status: ModelStatus;
}

export function EmotionView({ emotions, status }: Props) {
  if (!emotions) {
    return (
      <Section title="Emotions">
        <p className="text-sm text-muted">
          {waitingMessage(status, "emotion", "Reading emotions...")}
        </p>
      </Section>
    );
  }

  const strongest = strongestEmotions(emotions, SHOWN);
  return (
    <Section title="Emotions" info={describe(clearestEmotion(emotions))}>
      {!strongest.some((emotion) => emotion.detected) && (
        <p className="mb-3 text-sm text-soft">
          No clear emotion in this text. These are the closest.
        </p>
      )}
      <ul className="space-y-2.5">
        {strongest.map((emotion) => (
          <EmotionRow key={emotion.label} emotion={emotion} />
        ))}
      </ul>
    </Section>
  );
}
