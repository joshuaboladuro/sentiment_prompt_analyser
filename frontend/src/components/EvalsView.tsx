"use client";

import { useState } from "react";
import backed from "@/evals/backed.json";
import claim from "@/evals/claim.json";
import emotions from "@/evals/emotions.json";
import intent from "@/evals/intent.json";
import meaning from "@/evals/meaning.json";
import retrieval from "@/evals/retrieval.json";
import themes from "@/evals/themes.json";
import tone from "@/evals/tone.json";
import calibration from "../../public/models/sentiment/calibration.json";
import topics from "../../public/models/labels/metrics.json";
import sentiment from "../../public/models/sentiment/metrics.json";
import { BackedCheck } from "./BackedCheck";
import { ConfidenceCheck } from "./ConfidenceCheck";
import { EmotionCheck } from "./EmotionCheck";
import { IntentCheck } from "./IntentCheck";
import { MeaningCheck } from "./MeaningCheck";
import { RetrievalCheck } from "./RetrievalCheck";
import { SamePointCheck } from "./SamePointCheck";
import { SentimentCheck } from "./SentimentCheck";
import { percent } from "./ShareList";
import { ThemeCheck } from "./ThemeCheck";
import { ToneCheck } from "./ToneCheck";
import { TopicCheck } from "./TopicCheck";

const DETAIL_ID = "eval-detail";

export const EVALS = [
  {
    name: "Sentiment",
    figure: percent(sentiment.accuracy),
    meaning: "right label",
    Detail: SentimentCheck,
  },
  {
    name: "Percentages",
    figure: `${(calibration.gap_after * 100).toFixed(1)} pts`,
    meaning: "off, on average",
    Detail: ConfidenceCheck,
  },
  {
    name: "Emotions",
    figure: percent(emotions.all.agreed),
    meaning: "match people",
    Detail: EmotionCheck,
  },
  {
    name: "Intent",
    figure: percent(intent.right),
    meaning: "right intent",
    Detail: IntentCheck,
  },
  {
    name: "Tone",
    figure: percent(tone.right),
    meaning: "right tone",
    Detail: ToneCheck,
  },
  {
    name: "Topic",
    figure: percent(topics.accuracy),
    meaning: "right topic",
    Detail: TopicCheck,
  },
  {
    name: "Meaning",
    figure: meaning.correlation.toFixed(2),
    meaning: "in step with people",
    Detail: MeaningCheck,
  },
  {
    name: "Same point",
    figure: percent(claim.opposites.claim.caught),
    meaning: "opposites caught",
    Detail: SamePointCheck,
  },
  {
    name: "Themes",
    figure: percent(themes.anySubjects.chosenLine.togetherAndRight),
    meaning: "rightly together",
    Detail: ThemeCheck,
  },
  {
    name: "Library",
    figure: percent(retrieval.oneDocument.meaningAndWords.recall[2]),
    meaning: "right passage found",
    Detail: RetrievalCheck,
  },
  {
    name: "Made up text",
    figure: percent(backed.byWords.caught),
    meaning: "caught",
    Detail: BackedCheck,
  },
];

/** Every test of the app as one figure each, with the detail of the one that is picked. */
export function EvalsView() {
  const [picked, setPicked] = useState(EVALS[0]);

  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {EVALS.map((test) => (
          <button
            key={test.name}
            type="button"
            aria-pressed={test === picked}
            aria-controls={DETAIL_ID}
            onClick={() => setPicked(test)}
            className="rounded-xl border border-line px-3 py-3 text-left transition hover:border-muted aria-pressed:border-accent aria-pressed:bg-accent/10"
          >
            <span className="block text-xs text-soft">{test.name}</span>
            <span className="mt-1 block text-xl font-semibold tabular-nums text-ink">
              {test.figure}
            </span>
            <span className="block text-xs text-muted">{test.meaning}</span>
          </button>
        ))}
      </div>
      <div id={DETAIL_ID} className="mt-6 border-t border-line pt-6">
        <picked.Detail />
      </div>
    </>
  );
}
