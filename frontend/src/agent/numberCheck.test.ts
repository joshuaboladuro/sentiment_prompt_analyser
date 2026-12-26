import { expect, test } from "vitest";
import { unmeasuredFigures } from "./numberCheck";

const STEP = '"Delivery was a week late." positive 1.6%, neutral 25.1%, negative 73.3%';

test("accepts figures quoted from a step, rounded or as a fraction of one", () => {
  expect(unmeasuredFigures("It is 73.3% negative, so 73%, or 0.73.", [STEP])).toEqual([]);
});

test("finds a score that no step measured", () => {
  expect(unmeasuredFigures("The group has a score of –0.5.", [STEP])).toEqual(["0.5"]);
});

test("finds a percentage that no step measured, once", () => {
  expect(unmeasuredFigures("About 40% agree. That 40% is high.", [STEP])).toEqual(["40%"]);
});

test("lets the model count and number a list", () => {
  expect(unmeasuredFigures("1. Two things.\n2. All 12 messages.", [STEP])).toEqual([]);
});

test("accepts a figure the visitor wrote themselves", () => {
  expect(unmeasuredFigures("You asked about 15% off.", ['Explain: "15% off today"'])).toEqual([]);
});
