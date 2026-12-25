import type { ModelStatus } from "@/analysis/client";
import { strongestEmotions, type Emotion } from "@/analysis/emotions";
import { formatTenths } from "@/analysis/percent";
import { megabytes } from "./ModelProgress";

const SHOWN = 4;
const MODEL_CARD_URL =
  "https://huggingface.co/SamLowe/all-MiniLM-L6-v2-go_emotions-classifier-onnx";

const HEADING = "mb-3 text-xs font-medium uppercase tracking-wide text-zinc-400";

function waitingMessage(status: ModelStatus): string {
  if (status.phase === "error") return "The emotion model could not load. The scores above are not affected.";
  if (status.phase === "ready") return "Reading emotions...";
  if (status.totalBytes === 0) return "Downloading the emotion model...";
  return `Downloading the emotion model, ${megabytes(status.loadedBytes)} of ${megabytes(status.totalBytes)} MB`;
}

function EmotionRow({ emotion }: { emotion: Emotion }) {
  const tenths = Math.round(emotion.score * 1000);
  const tone = emotion.detected
    ? { text: "text-zinc-800 dark:text-zinc-100", bar: "bg-indigo-500" }
    : { text: "text-zinc-400 dark:text-zinc-500", bar: "bg-zinc-300 dark:bg-zinc-600" };

  return (
    <li className={tone.text}>
      <div className="mb-1 flex items-baseline justify-between text-sm">
        <span className="capitalize">{emotion.label}</span>
        <span className="font-semibold tabular-nums">{formatTenths(tenths)}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${tone.bar}`}
          style={{ width: `${tenths / 10}%` }}
        />
      </div>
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
      <div>
        <h2 className={HEADING}>Emotions</h2>
        <p className="text-sm text-zinc-400">{waitingMessage(status)}</p>
      </div>
    );
  }

  const strongest = strongestEmotions(emotions, SHOWN);
  const anyDetected = strongest.some((emotion) => emotion.detected);

  return (
    <div>
      <h2 className={HEADING}>Emotions</h2>
      {!anyDetected && (
        <p className="mb-3 text-sm text-zinc-600 dark:text-zinc-300">
          No clear emotion in this text. These are the closest.
        </p>
      )}
      <ul className="space-y-3">
        {strongest.map((emotion) => (
          <EmotionRow key={emotion.label} emotion={emotion} />
        ))}
      </ul>
      <p className="mt-3 text-xs text-zinc-400">
        Each of the 28 emotions is scored on its own, so these do not add up to 100%. Faded rows
        are below the level the model counts as present. Macro F1 is 0.397 on the GoEmotions test
        set, from the{" "}
        <a
          href={MODEL_CARD_URL}
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-zinc-600 dark:hover:text-zinc-300"
        >
          model card
        </a>
        , so read these as a guide.
      </p>
    </div>
  );
}
