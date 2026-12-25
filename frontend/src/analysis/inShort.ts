import { strongestEmotions, type Emotion } from "./emotions";
import { BUILT_IN_GROUPS, type GroupReading } from "./labels";
import { formatTenths, toTenths } from "./percent";
import { LABELS, type Scores } from "./types";

/** A lead of ten points over the runner up is called clear. Anything less is named as a close call. */
const CLEAR_LEAD_TENTHS = 100;
const EMOTIONS_NAMED = 2;

export function sentimentLine(scores: Scores, sentencesDisagree: boolean): string {
  const tenths = toTenths(scores);
  const [top, second] = [...LABELS].sort((a, b) => tenths[b] - tenths[a]);
  const reading =
    tenths[top] - tenths[second] >= CLEAR_LEAD_TENTHS
      ? `Reads ${top} at ${formatTenths(tenths[top])}.`
      : `Leans ${top} at ${formatTenths(tenths[top])}, with ${second} close behind at ${formatTenths(tenths[second])}.`;
  return sentencesDisagree ? `${reading} Its sentences pull in opposite directions.` : reading;
}

export function emotionLine(emotions: Emotion[]): string {
  const clear = strongestEmotions(emotions, emotions.length)
    .filter((emotion) => emotion.detected)
    .slice(0, EMOTIONS_NAMED)
    .map(({ label, score }) => `${label} at ${formatTenths(Math.round(score * 1000))}`);
  if (clear.length === 0) return "No clear emotion.";
  return clear.length === 1
    ? `The clearest emotion is ${clear[0]}.`
    : `The clearest emotions are ${clear.join(" and ")}.`;
}

function bestFit({ name, ranked }: GroupReading): string {
  const [top, second] = ranked;
  const group = name.toLowerCase();
  return top.tenths - second.tenths >= CLEAR_LEAD_TENTHS
    ? `${group} ${top.label}`
    : `${group} between ${top.label} and ${second.label}`;
}

/** Covers intent, topic and tone only, so labels the visitor typed never read as a finding. */
export function labelLine(readings: GroupReading[]): string {
  const builtIn = readings.filter(({ name }) =>
    BUILT_IN_GROUPS.some((group) => group.name === name),
  );
  return `Best fit of the labels offered: ${builtIn.map(bestFit).join(", ")}.`;
}

export interface Measured {
  scores: Scores;
  sentencesDisagree: boolean;
  /** Null until the emotions have been read. */
  emotions: Emotion[] | null;
  /** Null until intent, topic and tone have been asked for and read. */
  labels: GroupReading[] | null;
}

/**
 * One line per thing measured, in plain words. Every figure is one already on the page,
 * so the summary can never say more than the models did.
 */
export function inShort({ scores, sentencesDisagree, emotions, labels }: Measured): string[] {
  return [
    sentimentLine(scores, sentencesDisagree),
    ...(emotions ? [emotionLine(emotions)] : []),
    ...(labels ? [labelLine(labels)] : []),
  ];
}
