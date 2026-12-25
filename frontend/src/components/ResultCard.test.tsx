import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { ResultCard } from "./ResultCard";

test("shows the label, confidence and analysed text", () => {
  render(<ResultCard text="Great work" label="positive" score={0.9} />);

  expect(screen.getByText("Positive")).toBeTruthy();
  expect(screen.getByText("90%")).toBeTruthy();
  expect(screen.getByText(/Great work/)).toBeTruthy();
});
