import type { ModelStatus } from "@/analysis/client";
import { strongestEmotions, type Emotion } from "@/analysis/emotions";
import { formatTenths } from "@/analysis/percent";
import { Meter } from "./Meter";
import { Section } from "./Section";
import { waitingMessage } from "./waitingMessage";

const SHOWN = 4;
const MODEL_CARD_URL =
  "https://huggingface.co/SamLowe/all-MiniLM-L6-v2-go_emotions-classifier-onnx";

const INFO = (
  <>
    Each of the 28 emotions is scored on its own, so these do not add up to 100%. Faded rows are
    below the level the model counts as present. Macro F1 is 0.397 on the GoEmotions test set, from
    the{" "}
    <a href={MODEL_CARD_URL} target="_blank" rel="noreferrer" className="underline">
      model card
    </a>
    , so read these as a guide.
  </>
);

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
    <Section title="Emotions" info={INFO}>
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
