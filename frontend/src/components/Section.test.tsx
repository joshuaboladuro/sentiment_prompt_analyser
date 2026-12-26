import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { Section } from "./Section";

test("keeps the explanation out of the way until it is asked for", () => {
  render(<Section title="Emotions" info="Each one is scored on its own." />);
  const button = screen.getByRole("button", { name: "What this means" });
  const info = screen.getByText("Each one is scored on its own.");
  expect(info.hidden).toBe(true);

  fireEvent.click(button);

  expect(info.hidden).toBe(false);
  expect(button.getAttribute("aria-expanded")).toBe("true");
});

test("has no button when there is nothing to explain", () => {
  render(<Section title="Sentence by sentence" />);

  expect(screen.queryByRole("button")).toBeNull();
});
