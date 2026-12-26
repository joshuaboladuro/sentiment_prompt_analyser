import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import results from "@/evals/emotions.json";
import { EmotionCheck } from "./EmotionCheck";

test("shows the overall agreement and the emotions at both ends", () => {
  render(<EmotionCheck />);

  expect(screen.getByText(/people had picked the same one/).textContent).toContain(
    `${(results.all.agreed * 100).toFixed(1)}% of those`,
  );
  const often = results.byEmotion.filter(({ named }) => named >= 50);
  expect(screen.getByText(often[0].label)).toBeTruthy();
  expect(screen.getByText(often[often.length - 1].label)).toBeTruthy();
});

test("leaves out an emotion that was hardly ever named", () => {
  render(<EmotionCheck />);

  expect(screen.queryByText("grief")).toBeNull();
});
