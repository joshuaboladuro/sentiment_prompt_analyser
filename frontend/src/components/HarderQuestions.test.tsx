import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import { SMALL_MODEL_SCORES } from "@/study/harder";
import { HarderQuestions } from "./HarderQuestions";

test("lists every model, best first, with its share to one decimal place", () => {
  render(<HarderQuestions />);

  const rows = within(screen.getByRole("table")).getAllByRole("row").slice(1);

  expect(rows).toHaveLength(SMALL_MODEL_SCORES.length);
  SMALL_MODEL_SCORES.forEach(({ model, right }, index) => {
    expect(rows[index].textContent).toContain(model.name);
    expect(rows[index].textContent).toContain(`${(right * 100).toFixed(1)}%`);
  });
});
