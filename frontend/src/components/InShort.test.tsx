import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { InShort } from "./InShort";

test("copies the summary exactly as it reads on the page", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.assign(navigator, { clipboard: { writeText } });
  const scores = { positive: 0.9, neutral: 0.07, negative: 0.03 };

  render(<InShort scores={scores} sentencesDisagree={false} emotions={null} labels={null} />);
  fireEvent.click(screen.getByRole("button", { name: "Copy summary" }));

  expect(await screen.findByText("Summary copied")).toBeTruthy();
  expect(writeText).toHaveBeenCalledWith("Reads positive at 90.0%.");
  expect(screen.getByText("Reads positive at 90.0%.")).toBeTruthy();
});
