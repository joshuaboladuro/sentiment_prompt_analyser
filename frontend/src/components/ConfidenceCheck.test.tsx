import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import calibration from "../../public/models/sentiment/calibration.json";
import { ConfidenceCheck } from "./ConfidenceCheck";

test("lists every confidence band with how often it was right, surest first", () => {
  render(<ConfidenceCheck />);

  const rows = screen.getAllByRole("listitem").map((row) => row.textContent);
  expect(rows).toEqual([
    "90% or more91.6%",
    "80 to 90%79.5%",
    "70 to 80%68.0%",
    "60 to 70%60.1%",
    "50 to 60%53.2%",
    "Under 50%45.6%",
  ]);
});

test("says what each bar compares for a screen reader", () => {
  render(<ConfidenceCheck />);

  expect(screen.getByLabelText("Right 91.6% of the time, claimed 92.4%")).toBeTruthy();
});

test("covers every test tweet once", () => {
  const counted = calibration.bands_after.reduce((sum, band) => sum + band.examples, 0);

  expect(counted).toBe(calibration.examples);
});
