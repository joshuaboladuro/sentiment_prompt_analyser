import backed from "@/evals/backed.json";
import claim from "@/evals/claim.json";
import emotions from "@/evals/emotions.json";
import grounding from "@/evals/grounding.json";
import intent from "@/evals/intent.json";
import meaning from "@/evals/meaning.json";
import retrieval from "@/evals/retrieval.json";
import rewrites from "@/evals/rewrites.json";
import themes from "@/evals/themes.json";
import tone from "@/evals/tone.json";
import toolUse from "@/evals/toolUse.json";
import calibration from "../../public/models/sentiment/calibration.json";
import language from "../../public/models/language/metrics.json";
import topics from "../../public/models/labels/metrics.json";
import sentiment from "../../public/models/sentiment/metrics.json";
import { BackedCheck } from "./BackedCheck";
import { ConfidenceCheck } from "./ConfidenceCheck";
import { EmotionCheck } from "./EmotionCheck";
import { GroundingCheck } from "./GroundingCheck";
import { IntentCheck } from "./IntentCheck";
import { LanguageCheck } from "./LanguageCheck";
import { MeaningCheck } from "./MeaningCheck";
import { RetrievalCheck } from "./RetrievalCheck";
import { RewriteCheck } from "./RewriteCheck";
import { SamePointCheck } from "./SamePointCheck";
import { SentimentCheck } from "./SentimentCheck";
import { percent } from "./ShareList";
import { ThemeCheck } from "./ThemeCheck";
import { ToneCheck } from "./ToneCheck";
import { ToolUseCheck } from "./ToolUseCheck";
import { TopicCheck } from "./TopicCheck";

// Kept apart from EvalsView, which is a client component, so the footer can count it on the server.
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
    name: "Not English",
    figure: percent(language.phrases.caught),
    meaning: "noticed",
    Detail: LanguageCheck,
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
    name: "No answer",
    figure: percent(grounding.runs[0].elsewhere.declined),
    meaning: "off topic noticed",
    Detail: GroundingCheck,
  },
  {
    name: "Made up text",
    figure: percent(backed.byWords.caught),
    meaning: "caught",
    Detail: BackedCheck,
  },
  {
    name: "Chat tools",
    figure: percent(toolUse.rightTool),
    meaning: "right tool",
    Detail: ToolUseCheck,
  },
  {
    name: "Rewrites",
    figure: percent(rewrites.keptPoint),
    meaning: "kept the point",
    Detail: RewriteCheck,
  },
];
