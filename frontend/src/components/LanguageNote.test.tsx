import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { LanguageNote } from "./LanguageNote";

test("warns about a single message", () => {
  render(<LanguageNote foreign={1} total={1} />);

  expect(screen.getByText("This may not be in English.")).toBeTruthy();
});

test("counts them in a batch", () => {
  render(<LanguageNote foreign={3} total={30} />);

  expect(screen.getByText("3 of 30 messages may not be in English.")).toBeTruthy();
});

test("stays out of the way when everything is in English", () => {
  const { container } = render(<LanguageNote foreign={0} total={30} />);

  expect(container.innerHTML).toBe("");
});
