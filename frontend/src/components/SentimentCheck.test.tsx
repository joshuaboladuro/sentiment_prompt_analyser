import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import metrics from "../../public/models/sentiment/metrics.json";
import { SentimentCheck } from "./SentimentCheck";

const rows = Object.values(metrics.confusion).map((row) => Object.values(row));

test("counts every test tweet once, and agrees with the accuracy beside it", () => {
  const { negative, neutral, positive } = metrics.confusion;
  const right = negative.negative + neutral.neutral + positive.positive;

  expect(rows.flat().reduce((sum, tweets) => sum + tweets, 0)).toBe(metrics.examples);
  expect(right / metrics.examples).toBeCloseTo(metrics.accuracy, 4);
});

test("shares out each label people gave between the three the model can say", () => {
  render(<SentimentCheck />);

  const [, ...body] = screen.getAllByRole("row");
  expect(body.map((row) => row.textContent)).toEqual([
    "Positive69.9%26.9%3.2%",
    "Neutral14.6%63.8%21.6%",
    "Negative2.9%23.0%74.1%",
  ]);
});
