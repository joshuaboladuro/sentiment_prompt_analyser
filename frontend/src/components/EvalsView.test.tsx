import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import { SMALL_MODEL_SCORES } from "@/study/harder";
import metrics from "../../public/models/sentiment/metrics.json";
import { EVAL_GROUPS } from "./evalList";
import { EvalsView } from "./EvalsView";

test("opens on the sentiment test, with its figures from the file the scoring script writes", () => {
  render(<EvalsView />);

  expect(screen.getByRole("button", { expanded: true }).textContent).toContain(
    `${(metrics.accuracy * 100).toFixed(1)}%`,
  );
  expect(screen.getByRole("heading", { name: "Does it read the right sentiment?" })).toBeTruthy();
  expect(screen.getByText(/It learned from English tweets/)).toBeTruthy();
});

test.each(EVAL_GROUPS)("shows one detail at a time under $name", ({ name, tests }) => {
  render(<EvalsView />);
  const group = within(screen.getByRole("region", { name }));

  const details = tests.map((item) => {
    const figure = group.getByRole("button", { name: new RegExp(`^${item.name}`) });
    if (figure.getAttribute("aria-expanded") === "false") fireEvent.click(figure);
    const [, detail, ...others] = group.getAllByRole("heading", { level: 2 });
    expect(others).toHaveLength(0);
    return detail.textContent;
  });
  expect(new Set(details).size).toBe(tests.length);
});

test("closes a detail when its figure is picked again, and leaves other groups alone", () => {
  render(<EvalsView />);
  const harder = screen.getByRole("button", { name: /^Harder questions/ });

  fireEvent.click(harder);
  for (const { model } of SMALL_MODEL_SCORES) expect(screen.getByText(model.name)).toBeTruthy();
  expect(screen.getAllByRole("button", { expanded: true })).toHaveLength(2);

  fireEvent.click(harder);
  expect(screen.queryByText(SMALL_MODEL_SCORES[0].model.name)).toBeNull();
});
