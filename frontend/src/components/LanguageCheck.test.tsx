import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { LanguageCheck } from "./LanguageCheck";

test("sets English beside the languages the model never learned", () => {
  render(<LanguageCheck />);

  const languages = screen.getAllByRole("term").map((term) => term.textContent);
  expect(languages).toHaveLength(8);
  expect(languages[0]).toBe("english");
});
