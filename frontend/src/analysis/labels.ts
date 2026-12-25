import { shareTenths } from "./percent";

/** A set of labels a text is matched against, and the sentence each label is tried in. */
export interface LabelGroup {
  name: string;
  /** The claim the model weighs for each label, with {} where the label goes. */
  template: string;
  labels: string[];
}

export const INTENT: LabelGroup = {
  name: "Intent",
  template: "This example is a {}.",
  labels: [
    "complaint about a problem",
    "question",
    "request",
    "praise",
    "suggestion",
    "thank you",
    "announcement",
  ],
};

export const TOPIC: LabelGroup = {
  name: "Topic",
  template: "This example is about {}.",
  labels: [
    "billing or payment",
    "delivery or shipping",
    "a faulty product",
    "customer service",
    "software or an app",
    "price or discounts",
    "meetings or schedules",
  ],
};

export const TONE: LabelGroup = {
  name: "Tone",
  template: "The tone of this example is {}.",
  labels: ["angry", "polite", "urgent", "friendly", "excited", "matter of fact"],
};

export const BUILT_IN_GROUPS = [INTENT, TOPIC, TONE];

export const MAX_OWN_LABELS = 8;
const MAX_LABEL_LENGTH = 40;

/** Splits what the visitor typed into labels, dropping blanks and repeats. */
export function parseOwnLabels(input: string): string[] {
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const part of input.split(",")) {
    const label = part.trim().slice(0, MAX_LABEL_LENGTH);
    if (!label || seen.has(label.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    labels.push(label);
  }
  return labels.slice(0, MAX_OWN_LABELS);
}

/** A group needs at least two labels, because the scores are shared out between them. */
export function ownLabelGroup(labels: string[]): LabelGroup | null {
  if (labels.length < 2) return null;
  return { name: "Your labels", template: TOPIC.template, labels };
}

/** What the zero shot pipeline answers with: labels and scores, best first. */
export interface RankedLabels {
  labels: string[];
  scores: number[];
}

/** Puts the pipeline's scores back in the order the labels were asked in. */
export function inAskedOrder(asked: string[], ranked: RankedLabels): number[] {
  return asked.map((label) => ranked.scores[ranked.labels.indexOf(label)]);
}

export interface LabelShare {
  label: string;
  /** Tenths of a percent. The shares of one group total 1000. */
  tenths: number;
}

/** Pairs each label with its share of 100.0%, largest first. */
export function rankShares(labels: string[], shares: number[]): LabelShare[] {
  const tenths = shareTenths(shares);
  return labels
    .map((label, index) => ({ label, tenths: tenths[index] }))
    .sort((a, b) => b.tenths - a.tenths);
}

/** One group's labels with their shares, ready to show. */
export interface GroupReading {
  name: string;
  ranked: LabelShare[];
}

/** Pairs the model's shares for one text with the groups they were asked about. */
export function readGroups(groups: LabelGroup[], shares: number[][]): GroupReading[] {
  return groups.map((group, index) => ({
    name: group.name,
    ranked: rankShares(group.labels, shares[index]),
  }));
}
