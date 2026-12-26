import { expect, test } from "vitest";
import {
  clearestEmotion,
  scoreEmotions,
  strongestEmotions,
  type Emotion,
  type EmotionHead,
} from "./emotions";

const HEAD: EmotionHead = {
  labels: ["joy", "anger", "neutral"],
  thresholds: [0.2, 0.6, 0.3],
  biases: [0, -1, 0.5],
  weights: [
    [2, 0],
    [0, 2],
    [-1, -1],
  ],
};

test("scores each label on its own with a logistic", () => {
  const [joy, anger, neutral] = scoreEmotions([1, 1], HEAD);

  expect(joy.score).toBeCloseTo(1 / (1 + Math.exp(-2)));
  expect(anger.score).toBeCloseTo(1 / (1 + Math.exp(-1)));
  expect(neutral.score).toBeCloseTo(1 / (1 + Math.exp(1.5)));
});

test("marks a label as detected only when it reaches its own threshold", () => {
  const emotions = scoreEmotions([1, 0], HEAD);

  expect(emotions.map((emotion) => [emotion.label, emotion.detected])).toEqual([
    ["joy", true],
    ["anger", false],
    ["neutral", true],
  ]);
});

test("does not detect an emotion the model finds less likely than none", () => {
  const [joy, , neutral] = scoreEmotions([0, 0], HEAD);

  expect(joy.score).toBeGreaterThan(HEAD.thresholds[0]);
  expect(joy.score).toBeLessThan(neutral.score);
  expect(joy.detected).toBe(false);
});

test("ranks the strongest emotions and leaves out the no emotion label", () => {
  const emotions: Emotion[] = [
    { label: "joy", score: 0.1, detected: false },
    { label: "neutral", score: 0.9, detected: true },
    { label: "love", score: 0.7, detected: true },
    { label: "relief", score: 0.3, detected: false },
  ];

  expect(strongestEmotions(emotions, 2).map((emotion) => emotion.label)).toEqual([
    "love",
    "relief",
  ]);
});

test("picks the strongest detected emotion as the clearest", () => {
  const emotions: Emotion[] = [
    { label: "relief", score: 0.4, detected: false },
    { label: "neutral", score: 0.6, detected: true },
    { label: "annoyance", score: 0.3, detected: true },
    { label: "anger", score: 0.2, detected: true },
  ];

  expect(clearestEmotion(emotions)?.label).toBe("annoyance");
});

test("has no clearest emotion when none is detected", () => {
  expect(clearestEmotion([{ label: "relief", score: 0.4, detected: false }])).toBeNull();
});
